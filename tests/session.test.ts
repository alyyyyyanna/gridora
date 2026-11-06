import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sealPuzzle } from '../src/engine/assemble.ts'
import { rectangleGeometry, samuraiGeometry } from '../src/engine/geometry.ts'
import { cellLabel } from '../src/engine/labels.ts'
import { applySession, createSession, elapsedMs } from '../src/engine/session.ts'
import { conflictCells } from '../src/engine/validate.ts'
import type { Puzzle } from '../src/engine/types.ts'

const SOLUTION = [
  1, 2, 3, 4, 5, 6, 4, 5, 6, 1, 2, 3, 2, 3, 1, 5, 6, 4, 5, 6, 4, 2, 3, 1, 3, 1, 2, 6, 4, 5, 6, 4, 5, 3, 1, 2,
]

function playable(): Puzzle {
  const geometry = rectangleGeometry(6, 2, 3)
  const givens = SOLUTION.map((value, index) => (index === 1 || index === 8 || index === 20 ? null : value))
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
    givens,
    solution: SOLUTION.slice(),
    houses: geometry.houses,
    cages: [],
    arrows: [],
    thermos: [],
  })
}

test('digits, pencil marks, delete, mistakes, and the timer', () => {
  const puzzle = playable()
  let state = createSession(puzzle, { now: 1_000, mistakeLimit: 3 })
  assert.equal(elapsedMs(state, 1_400), 400)
  state = applySession(state, { type: 'select', index: 1 }, 1_400)
  state = applySession(state, { type: 'mode', mode: 'pencil' }, 1_500)
  state = applySession(state, { type: 'input', digit: 2 }, 1_500)
  state = applySession(state, { type: 'input', digit: 5 }, 1_500)
  assert.deepEqual(state.pencils[1], [2, 5])
  assert.equal(state.mistakes, 0)
  state = applySession(state, { type: 'pencil', digit: 2 }, 1_600)
  assert.deepEqual(state.pencils[1], [5])

  state = applySession(state, { type: 'mode', mode: 'digit' }, 1_700)
  state = applySession(state, { type: 'input', digit: 4 }, 1_800)
  assert.equal(state.values[1], 4)
  assert.deepEqual(state.pencils[1], [])
  assert.equal(state.mistakes, 1)
  assert.equal(state.status, 'playing')

  state = applySession(state, { type: 'delete' }, 1_900)
  assert.equal(state.values[1], null)
  assert.equal(state.mistakes, 1)
  state = applySession(state, { type: 'digit', digit: 2 }, 2_000)
  assert.equal(state.values[1], 2)
  assert.equal(state.mistakes, 1)

  state = applySession(state, { type: 'select', index: 0 }, 2_100)
  const untouched = applySession(state, { type: 'delete' }, 2_100)
  assert.equal(untouched, state)

  state = applySession(state, { type: 'pause' }, 2_500)
  assert.equal(elapsedMs(state, 9_000), 1_500)
  state = applySession(state, { type: 'digit', digit: 1 }, 9_000)
  assert.equal(state.values[0], SOLUTION[0])
  state = applySession(state, { type: 'resume' }, 9_000)
  assert.equal(elapsedMs(state, 9_250), 1_750)
})

test('finishing the grid stops the timer, and the mistake cap ends the run', () => {
  const puzzle = playable()
  let state = createSession(puzzle, { now: 0 })
  state = applySession(state, { type: 'select', index: 1 }, 10)
  state = applySession(state, { type: 'digit', digit: 2 }, 20)
  state = applySession(state, { type: 'select', index: 8 }, 30)
  state = applySession(state, { type: 'digit', digit: 6 }, 40)
  state = applySession(state, { type: 'select', index: 20 }, 50)
  state = applySession(state, { type: 'digit', digit: 4 }, 80)
  assert.equal(state.status, 'won')
  assert.equal(elapsedMs(state, 500), 80)
  const after = applySession(state, { type: 'delete' }, 900)
  assert.equal(after, state)

  let failed = createSession(puzzle, { now: 0, mistakeLimit: 1 })
  failed = applySession(failed, { type: 'select', index: 1 }, 5)
  failed = applySession(failed, { type: 'digit', digit: 3 }, 15)
  assert.equal(failed.status, 'lost')
  assert.equal(failed.mistakes, 1)
  assert.equal(elapsedMs(failed, 400), 15)
})

test('duplicate entries are marked, and samurai movement skips holes', () => {
  const puzzle = playable()
  const values = puzzle.givens.slice()
  values[1] = 1
  const conflicts = conflictCells(puzzle, values)
  assert.ok(conflicts.includes(0))
  assert.ok(conflicts.includes(1))

  const geometry = samuraiGeometry()
  const labelIndex = geometry.indexAt[6]?.[6]
  assert.equal(typeof labelIndex, 'number')
  const shell = sealPuzzle({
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
  assert.equal(
    cellLabel(shell, labelIndex as number),
    'Top-left grid, row 7, column 7; Center grid, row 1, column 1',
  )
  let state = createSession(shell, { now: 0 })
  const start = geometry.indexAt[0]?.[8]
  assert.equal(typeof start, 'number')
  state = applySession(state, { type: 'select', index: start as number }, 0)
  state = applySession(state, { type: 'move', direction: 'right' }, 0)
  assert.equal(state.selected, geometry.indexAt[0]?.[12])
})
