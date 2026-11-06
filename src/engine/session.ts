import { cellLabel } from './labels.ts'
import type { BoardSnap, InputMode, MoveDirection, Puzzle, SessionAction, SessionState } from './types.ts'

export interface SessionOptions {
  now: number
  mistakeLimit?: number | null
}

export function digitChoices(puzzle: Puzzle): number[] {
  return Array.from({ length: puzzle.digits }, (_, index) => index + 1)
}

export function createSession(puzzle: Puzzle, options: SessionOptions): SessionState {
  const limit = options.mistakeLimit ?? null
  if (limit != null && (!Number.isInteger(limit) || limit < 1)) {
    throw new Error('mistakeLimit must be a positive integer or omitted')
  }
  return {
    puzzle,
    values: puzzle.givens.slice(),
    pencils: puzzle.cells.map(() => []),
    mistakes: 0,
    mistakeLimit: limit,
    mode: 'digit',
    selected: null,
    status: 'playing',
    paused: false,
    accumulatedMs: 0,
    runAnchorMs: options.now,
    past: [],
    future: [],
  }
}

export function elapsedMs(state: SessionState, now: number): number {
  if (state.runAnchorMs == null) return state.accumulatedMs
  return state.accumulatedMs + Math.max(0, now - state.runAnchorMs)
}

export function applySession(state: SessionState, action: SessionAction, now: number): SessionState {
  switch (action.type) {
    case 'pause':
      return pause(state, now)
    case 'resume':
      return resume(state, now)
    case 'mode':
      return state.mode === action.mode ? state : { ...state, mode: action.mode }
    case 'undo':
      return undo(state, now)
    case 'redo':
      return redo(state, now)
    default:
      break
  }
  if (state.status !== 'playing' || state.paused) return state
  switch (action.type) {
    case 'select':
      return select(state, action.index)
    case 'move':
      return move(state, action.direction)
    case 'input':
      return remember(
        state,
        state.mode === 'pencil' ? togglePencil(state, action.digit) : placeDigit(state, action.digit, now),
      )
    case 'digit':
      return remember(state, placeDigit(state, action.digit, now))
    case 'pencil':
      return remember(state, togglePencil(state, action.digit))
    case 'delete':
      return remember(state, erase(state))
    default:
      return state
  }
}

export function describeSelection(state: SessionState): string | null {
  if (state.selected == null) return null
  return cellLabel(state.puzzle, state.selected)
}

function pause(state: SessionState, now: number): SessionState {
  if (state.status !== 'playing' || state.paused) return state
  return {
    ...state,
    paused: true,
    accumulatedMs: elapsedMs(state, now),
    runAnchorMs: null,
  }
}

function resume(state: SessionState, now: number): SessionState {
  if (state.status !== 'playing' || !state.paused) return state
  return { ...state, paused: false, runAnchorMs: now }
}

function select(state: SessionState, index: number): SessionState {
  if (!state.puzzle.cells[index]) return state
  if (state.selected === index) return state
  return { ...state, selected: index }
}

function move(state: SessionState, direction: MoveDirection): SessionState {
  if (state.selected == null) return select(state, 0)
  const current = state.puzzle.cells[state.selected]
  if (!current) return state
  const delta = {
    up: [-1, 0],
    down: [1, 0],
    left: [0, -1],
    right: [0, 1],
  }[direction]
  let row = current.row + (delta[0] ?? 0)
  let col = current.col + (delta[1] ?? 0)
  while (row >= 0 && col >= 0 && row < state.puzzle.rows && col < state.puzzle.cols) {
    const next = state.puzzle.indexAt[row]?.[col]
    if (next != null) return select(state, next)
    row += delta[0] ?? 0
    col += delta[1] ?? 0
  }
  return state
}

function placeDigit(state: SessionState, digit: number, now: number): SessionState {
  const index = editable(state, digit)
  if (index == null || state.values[index] === digit) return state
  const values = state.values.slice()
  values[index] = digit
  const pencils = state.pencils.slice()
  pencils[index] = []
  let mistakes = state.mistakes
  if (digit !== state.puzzle.solution[index]) mistakes++
  return finishEntry(state, values, pencils, mistakes, now)
}

function togglePencil(state: SessionState, digit: number): SessionState {
  const index = editable(state, digit)
  if (index == null || state.values[index] != null) return state
  const pencils = state.pencils.slice()
  const marks = pencils[index] ?? []
  const next = marks.includes(digit) ? marks.filter((mark) => mark !== digit) : [...marks, digit]
  next.sort((a, b) => a - b)
  pencils[index] = next
  return { ...state, pencils }
}

function erase(state: SessionState): SessionState {
  const index = state.selected
  if (index == null || state.puzzle.givens[index] != null) return state
  if (state.values[index] != null) {
    const values = state.values.slice()
    values[index] = null
    return { ...state, values }
  }
  if ((state.pencils[index] ?? []).length === 0) return state
  const pencils = state.pencils.slice()
  pencils[index] = []
  return { ...state, pencils }
}

function editable(state: SessionState, digit: number): number | null {
  const index = state.selected
  if (index == null) return null
  if (!Number.isInteger(digit) || digit < 1 || digit > state.puzzle.digits) return null
  if (state.puzzle.givens[index] != null) return null
  return index
}

function finishEntry(
  state: SessionState,
  values: (number | null)[],
  pencils: number[][],
  mistakes: number,
  now: number,
): SessionState {
  const next: SessionState = { ...state, values, pencils, mistakes }
  const failed = state.mistakeLimit != null && mistakes >= state.mistakeLimit
  const solved = values.every((value, index) => value === state.puzzle.solution[index])
  if (!failed && !solved) return next
  return {
    ...next,
    status: failed ? 'lost' : 'won',
    paused: false,
    accumulatedMs: elapsedMs(state, now),
    runAnchorMs: null,
  }
}

export function isGiven(state: SessionState, index: number): boolean {
  return state.puzzle.givens[index] != null
}

const HISTORY_LIMIT = 200

function remember(before: SessionState, after: SessionState): SessionState {
  if (after === before || !boardChanged(before, after)) return after
  const past = [...before.past, snap(before)]
  return { ...after, past: past.slice(-HISTORY_LIMIT), future: [] }
}

function undo(state: SessionState, now: number): SessionState {
  const entry = state.past[state.past.length - 1]
  if (!entry) return state
  return settle(
    {
      ...state,
      values: entry.values.slice(),
      pencils: entry.pencils.map((marks) => marks.slice()),
      selected: entry.selected,
      past: state.past.slice(0, -1),
      future: [snap(state), ...state.future],
    },
    now,
  )
}

function redo(state: SessionState, now: number): SessionState {
  const entry = state.future[0]
  if (!entry) return state
  return settle(
    {
      ...state,
      values: entry.values.slice(),
      pencils: entry.pencils.map((marks) => marks.slice()),
      selected: entry.selected,
      past: [...state.past, snap(state)],
      future: state.future.slice(1),
    },
    now,
  )
}

function settle(state: SessionState, now: number): SessionState {
  const failed = state.mistakeLimit != null && state.mistakes >= state.mistakeLimit
  const solved = state.values.every((value, index) => value === state.puzzle.solution[index])
  if (failed) {
    if (state.status === 'lost') return state
    return freeze(state, 'lost', now)
  }
  if (solved) {
    if (state.status === 'won') return state
    return freeze(state, 'won', now)
  }
  if (state.status === 'playing') return state
  return { ...state, status: 'playing', paused: false, runAnchorMs: now }
}

function freeze(state: SessionState, status: 'won' | 'lost', now: number): SessionState {
  return {
    ...state,
    status,
    paused: false,
    accumulatedMs: elapsedMs(state, now),
    runAnchorMs: null,
  }
}

function snap(state: SessionState): BoardSnap {
  return {
    values: state.values.slice(),
    pencils: state.pencils.map((marks) => marks.slice()),
    selected: state.selected,
  }
}

function boardChanged(before: SessionState, after: SessionState): boolean {
  if (before.values.length !== after.values.length) return true
  for (let index = 0; index < before.values.length; index++) {
    if (before.values[index] !== after.values[index]) return true
    const left = before.pencils[index] ?? []
    const right = after.pencils[index] ?? []
    if (left.length !== right.length) return true
    for (let mark = 0; mark < left.length; mark++) if (left[mark] !== right[mark]) return true
  }
  return false
}
