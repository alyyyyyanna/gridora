import { elapsedMs } from './session.ts'
import type { BoardSnap, InputMode, Puzzle, SessionState, SessionStatus } from './types.ts'

interface SavedSession {
  version: 1
  elapsedMs: number
  running: boolean
  paused: boolean
  status: SessionStatus
  mode: InputMode
  selected: number | null
  mistakes: number
  mistakeLimit: number | null
  values: (number | null)[]
  pencils: number[][]
  past: BoardSnap[]
  future: BoardSnap[]
  puzzle: Puzzle
}

export function saveSession(state: SessionState, now: number): string {
  const payload: SavedSession = {
    version: 1,
    elapsedMs: elapsedMs(state, now),
    running: state.status === 'playing' && !state.paused,
    paused: state.paused,
    status: state.status,
    mode: state.mode,
    selected: state.selected,
    mistakes: state.mistakes,
    mistakeLimit: state.mistakeLimit,
    values: state.values,
    pencils: state.pencils,
    past: state.past,
    future: state.future,
    puzzle: state.puzzle,
  }
  return JSON.stringify(payload)
}

export function loadSession(raw: string, now: number): SessionState {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Saved session is not valid JSON')
  }
  const saved = readSaved(parsed)
  const running = saved.running && saved.status === 'playing' && !saved.paused
  return {
    puzzle: saved.puzzle,
    values: saved.values.map((value) => value),
    pencils: saved.pencils.map((marks) => marks.slice()),
    mistakes: saved.mistakes,
    mistakeLimit: saved.mistakeLimit,
    mode: saved.mode,
    selected: saved.selected,
    status: saved.status,
    paused: saved.status === 'playing' ? saved.paused : false,
    accumulatedMs: saved.elapsedMs,
    runAnchorMs: running ? now : null,
    past: saved.past.map(copySnap),
    future: saved.future.map(copySnap),
  }
}

function copySnap(snap: BoardSnap): BoardSnap {
  return {
    values: snap.values.slice(),
    pencils: snap.pencils.map((marks) => marks.slice()),
    selected: snap.selected,
  }
}

function readSaved(value: unknown): SavedSession {
  if (!isRecord(value) || value.version !== 1) throw new Error('Saved session version is not supported')
  const puzzle = value.puzzle
  if (!isPuzzle(puzzle)) throw new Error('Saved session is missing its puzzle')
  const count = puzzle.cells.length
  const values = readValues(value.values, count, puzzle.digits, puzzle.givens)
  const pencils = readPencils(value.pencils, count, puzzle.digits)
  const past = readSnaps(value.past, count, puzzle.digits, puzzle.givens)
  const future = readSnaps(value.future, count, puzzle.digits, puzzle.givens)
  const status = value.status
  if (status !== 'playing' && status !== 'won' && status !== 'lost') throw new Error('Saved session status is invalid')
  const mode = value.mode
  if (mode !== 'digit' && mode !== 'pencil') throw new Error('Saved session mode is invalid')
  if (typeof value.elapsedMs !== 'number' || value.elapsedMs < 0) throw new Error('Saved session timer is invalid')
  if (typeof value.mistakes !== 'number' || value.mistakes < 0 || !Number.isInteger(value.mistakes)) {
    throw new Error('Saved session mistake count is invalid')
  }
  const mistakeLimit = value.mistakeLimit
  if (mistakeLimit != null && (typeof mistakeLimit !== 'number' || mistakeLimit < 1)) {
    throw new Error('Saved session mistake limit is invalid')
  }
  const selected = value.selected
  if (selected != null && (typeof selected !== 'number' || selected < 0 || selected >= count)) {
    throw new Error('Saved session selection is invalid')
  }
  return {
    version: 1,
    elapsedMs: value.elapsedMs,
    running: value.running === true,
    paused: value.paused === true,
    status,
    mode,
    selected: selected ?? null,
    mistakes: value.mistakes,
    mistakeLimit: mistakeLimit ?? null,
    values,
    pencils,
    past,
    future,
    puzzle,
  }
}

function readValues(
  value: unknown,
  count: number,
  digits: number,
  givens: readonly (number | null)[],
): (number | null)[] {
  if (!Array.isArray(value) || value.length !== count) throw new Error('Saved session board has the wrong size')
  return value.map((digit, index) => {
    const cell = readDigit(digit, digits, true)
    const given = givens[index]
    if (given != null && cell !== given) throw new Error('Saved session changed a given digit')
    return cell
  })
}

function readPencils(value: unknown, count: number, digits: number): number[][] {
  if (!Array.isArray(value) || value.length !== count) throw new Error('Saved session pencil marks have the wrong size')
  return value.map((marks) => {
    if (!Array.isArray(marks)) throw new Error('Saved session pencil marks are invalid')
    const next = marks.map((digit) => {
      const parsed = readDigit(digit, digits, false)
      if (parsed == null) throw new Error('Saved session pencil marks are invalid')
      return parsed
    })
    return [...new Set(next)].sort((left, right) => left - right)
  })
}

function readSnaps(
  value: unknown,
  count: number,
  digits: number,
  givens: readonly (number | null)[],
): BoardSnap[] {
  if (!Array.isArray(value)) throw new Error('Saved session history is invalid')
  return value.map((snap) => {
    if (!isRecord(snap)) throw new Error('Saved session history is invalid')
    const selected = snap.selected
    if (selected != null && (typeof selected !== 'number' || selected < 0 || selected >= count)) {
      throw new Error('Saved session history is invalid')
    }
    return {
      values: readValues(snap.values, count, digits, givens),
      pencils: readPencils(snap.pencils, count, digits),
      selected: selected ?? null,
    }
  })
}

function readDigit(value: unknown, digits: number, allowEmpty: boolean): number | null {
  if (value == null && allowEmpty) return null
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > digits) {
    throw new Error('Saved session contains a digit outside the puzzle')
  }
  return value
}

function isPuzzle(value: unknown): value is Puzzle {
  if (!isRecord(value)) return false
  return (
    Array.isArray(value.cells) &&
    Array.isArray(value.givens) &&
    Array.isArray(value.solution) &&
    Array.isArray(value.houses) &&
    Array.isArray(value.cages) &&
    Array.isArray(value.arrows) &&
    Array.isArray(value.thermos) &&
    value.cells.length > 0 &&
    value.cells.length === value.givens.length &&
    value.cells.length === value.solution.length &&
    typeof value.digits === 'number' &&
    typeof value.seed === 'number' &&
    typeof value.variant === 'string'
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
