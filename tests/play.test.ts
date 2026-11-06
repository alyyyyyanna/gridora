import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sealPuzzle } from '../src/engine/assemble.ts'
import { rectangleGeometry, samuraiGeometry } from '../src/engine/geometry.ts'
import { nextHint } from '../src/engine/hint.ts'
import { digitStock, selectionMarks } from '../src/engine/marks.ts'
import { loadSession, saveSession } from '../src/engine/save.ts'
import { applySession, createSession, elapsedMs } from '../src/engine/session.ts'
import { dailyRequest, dailySeed, parsePuzzleCode, puzzleCode } from '../src/engine/share.ts'
import { generatePuzzle } from '../src/generate.ts'
import type { Puzzle } from '../src/engine/types.ts'

const SOLUTION = [
  1, 2, 3, 4, 5, 6, 4, 5, 6, 1, 2, 3, 2, 3, 1, 5, 6, 4, 5, 6, 4, 2, 3, 1, 3, 1, 2, 6, 4, 5, 6, 4, 5, 3, 1, 2,
]

function grid(patch: Partial<Puzzle> = {}): Puzzle {
  const geometry = rectangleGeometry(6, 2, 3)
  return sealPuzzle({
    variant: 'classic',
    variantKey: 'classic-6',
    difficulty: 'easy',
    seed: 7,
    digits: 6,
    rows: 6,
    cols: 6,
    boxRows: 2,
    boxCols: 3,
    frames: geometry.frames,
    cells: geometry.cells,
    indexAt: geometry.indexAt,
    givens: SOLUTION.map((value, index) => (index === 1 ? null : value)),
    solution: SOLUTION.slice(),
    houses: geometry.houses,
    cages: [],
    arrows: [],
    thermos: [],
    ...patch,
  })
}

test('selection marks peers, matching digits, conflicts, and remaining numbers', () => {
  const puzzle = grid()
  let state = createSession(puzzle, { now: 0 })
  state = applySession(state, { type: 'select', index: 0 }, 0)
  const marks = selectionMarks(state)
  assert.equal(marks.index, 0)
  assert.ok(marks.houses.some((house) => house.id === 'r0'))
  assert.ok(marks.houses.some((house) => house.id === 'c0'))
  assert.ok(marks.peers.includes(1))
  assert.ok(!marks.peers.includes(0))
  assert.ok(marks.sameDigit.includes(0))
  assert.equal(marks.conflicts.length, 0)

  const duplicated = state.values.slice()
  duplicated[1] = 1
  const bad = selectionMarks({ ...state, values: duplicated })
  assert.ok(bad.conflicts.includes(0) && bad.conflicts.includes(1))
  assert.ok(bad.sameDigit.includes(1))

  const stock = digitStock(puzzle, state.values)
  const ones = stock.find((item) => item.digit === 1)
  assert.equal(ones?.total, 6)
  assert.equal(ones?.placed, 6)
  assert.equal(ones?.remaining, 0)
  const twos = stock.find((item) => item.digit === 2)
  assert.equal(twos?.placed, 5)
  assert.equal(twos?.remaining, 1)
})

test('samurai selection reaches both grids that share a cell', () => {
  const geometry = samuraiGeometry()
  const puzzle = sealPuzzle({
    variant: 'samurai',
    variantKey: 'samurai',
    difficulty: 'easy',
    seed: 1,
    digits: 9,
    rows: geometry.rows,
    cols: geometry.cols,
    boxRows: 3,
    boxCols: 3,
    frames: geometry.frames,
    cells: geometry.cells,
    indexAt: geometry.indexAt,
    givens: Array<number | null>(geometry.cells.length).fill(null),
    solution: Array<number>(geometry.cells.length).fill(1),
    houses: geometry.houses,
    cages: [],
    arrows: [],
    thermos: [],
  })
  const shared = geometry.indexAt[6]?.[6]
  const left = geometry.indexAt[6]?.[0]
  const right = geometry.indexAt[6]?.[12]
  let state = createSession(puzzle, { now: 0 })
  state = applySession(state, { type: 'select', index: shared as number }, 0)
  const marks = selectionMarks(state)
  assert.ok(marks.peers.includes(left as number))
  assert.ok(marks.peers.includes(right as number))
  assert.ok(marks.houses.some((house) => house.id.startsWith('top-left:')))
  assert.ok(marks.houses.some((house) => house.id.startsWith('center:')))
})

test('undo and redo restore the board and leave the mistake count alone', () => {
  const puzzle = grid()
  let state = createSession(puzzle, { now: 0 })
  state = applySession(state, { type: 'select', index: 1 }, 10)
  state = applySession(state, { type: 'mode', mode: 'pencil' }, 10)
  state = applySession(state, { type: 'input', digit: 5 }, 10)
  state = applySession(state, { type: 'mode', mode: 'digit' }, 20)
  state = applySession(state, { type: 'digit', digit: 4 }, 30)
  assert.equal(state.mistakes, 1)
  assert.equal(state.values[1], 4)
  state = applySession(state, { type: 'undo' }, 40)
  assert.equal(state.values[1], null)
  assert.deepEqual(state.pencils[1], [5])
  assert.equal(state.mistakes, 1)
  state = applySession(state, { type: 'redo' }, 50)
  assert.equal(state.values[1], 4)
  assert.equal(state.mistakes, 1)
  state = applySession(state, { type: 'delete' }, 60)
  state = applySession(state, { type: 'digit', digit: 2 }, 70)
  assert.equal(state.status, 'won')
  state = applySession(state, { type: 'undo' }, 90)
  assert.equal(state.status, 'playing')
  assert.equal(state.values[1], null)
  assert.equal(elapsedMs(state, 100), 80)
})

test('a saved session reloads the board, timer, pencil marks, and undo stack', () => {
  const puzzle = grid()
  let state = createSession(puzzle, { now: 1_000 })
  state = applySession(state, { type: 'select', index: 1 }, 1_100)
  state = applySession(state, { type: 'pencil', digit: 2 }, 1_100)
  state = applySession(state, { type: 'digit', digit: 4 }, 1_500)
  state = applySession(state, { type: 'pause' }, 1_800)
  const raw = saveSession(state, 2_000)
  const loaded = loadSession(raw, 5_000)
  assert.equal(loaded.values[1], 4)
  assert.equal(loaded.mistakes, 1)
  assert.equal(loaded.paused, true)
  assert.equal(elapsedMs(loaded, 9_000), 800)
  assert.equal(loaded.past.length, 2)
  const undone = applySession(loaded, { type: 'undo' }, 9_000)
  assert.equal(undone.values[1], null)
  assert.deepEqual(undone.pencils[1], [2])
  assert.equal(undone.mistakes, 1)
  assert.throws(() => loadSession('{', 0))
  assert.throws(() => loadSession(JSON.stringify({ version: 1 }), 0))
})

test('hints name the forcing technique, the cell, and the digit', () => {
  const puzzle = grid()
  const naked = nextHint(puzzle, puzzle.givens)
  assert.equal(naked?.technique, 'naked-single')
  assert.equal(naked?.cell, 1)
  assert.equal(naked?.digit, 2)

  const values = Array<number | null>(36).fill(null)
  values[6] = 3
  values[15] = 3
  values[28] = 3
  const hidden = nextHint(grid({ givens: Array<number | null>(36).fill(null) }), values)
  assert.equal(hidden?.technique, 'hidden-single')
  assert.equal(hidden?.cell, 5)
  assert.equal(hidden?.digit, 3)
  assert.ok((hidden?.cells.length ?? 0) > 1)

  const clash = values.slice()
  clash[0] = 3
  const broken = nextHint(grid({ givens: Array<number | null>(36).fill(null) }), clash)
  assert.equal(broken?.technique, 'contradiction')
  assert.ok(broken?.cells.includes(0))

  const cageValues = Array<number | null>(36).fill(null)
  cageValues[0] = 1
  const caged = nextHint(
    grid({
      givens: Array<number | null>(36).fill(null),
      cages: [{ id: 'cage-0', cells: [0, 1], sum: 3 }],
    }),
    cageValues,
  )
  assert.equal(caged?.technique, 'cage')
  assert.equal(caged?.cell, 1)
  assert.equal(caged?.digit, 2)

  const arrowValues = Array<number | null>(36).fill(null)
  arrowValues[0] = 1
  arrowValues[1] = 2
  const arrow = nextHint(
    grid({
      givens: Array<number | null>(36).fill(null),
      arrows: [{ id: 'arrow-0', bulb: 2, shaft: [1, 0] }],
    }),
    arrowValues,
  )
  assert.equal(arrow?.technique, 'arrow')
  assert.equal(arrow?.cell, 2)
  assert.equal(arrow?.digit, 3)

  const thermoValues = Array<number | null>(36).fill(null)
  thermoValues[0] = 4
  thermoValues[2] = 6
  const thermo = nextHint(
    grid({
      givens: Array<number | null>(36).fill(null),
      thermos: [{ id: 'thermo-0', cells: [0, 1, 2] }],
    }),
    thermoValues,
  )
  assert.equal(thermo?.technique, 'thermo')
  assert.equal(thermo?.cell, 1)
  assert.equal(thermo?.digit, 5)
})

test('a puzzle code and a UTC day each rebuild one puzzle', () => {
  const puzzle = generatePuzzle({ variant: 'classic', size: 6, difficulty: 'easy', seed: 1 })
  const code = puzzleCode(puzzle)
  assert.equal(code, 'gridora:classic:6:easy:1')
  const rebuilt = generatePuzzle(parsePuzzleCode(code))
  assert.deepEqual(rebuilt, puzzle)
  assert.throws(() => parsePuzzleCode('nope'))

  const day = new Date('2026-11-06T15:00:00Z')
  const next = new Date('2026-11-07T00:30:00Z')
  const easy = dailyRequest('classic', 6, 'easy', day)
  const again = dailyRequest('classic', 6, 'easy', new Date('2026-11-06T23:00:00Z'))
  const harder = dailyRequest('classic', 6, 'hard', day)
  assert.equal(easy.seed, again.seed)
  assert.equal(easy.seed, dailySeed('classic-6', 'easy', day))
  assert.notEqual(easy.seed, dailySeed('classic-6', 'easy', next))
  assert.notEqual(easy.seed, harder.seed)
  const daily = generatePuzzle(easy)
  assert.equal(daily.seed, easy.seed)
  assert.equal(daily.difficulty, 'easy')
})
