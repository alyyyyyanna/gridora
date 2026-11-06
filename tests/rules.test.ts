import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rectangleGeometry, samuraiGeometry } from '../src/engine/geometry.ts'
import { prepare, countSolutions } from '../src/engine/solver.ts'
import { sealPuzzle } from '../src/engine/assemble.ts'
import { validateComplete } from '../src/engine/validate.ts'
import type { Puzzle } from '../src/engine/types.ts'

const SOLUTION = [
  1, 2, 3, 4, 5, 6, 4, 5, 6, 1, 2, 3, 2, 3, 1, 5, 6, 4, 5, 6, 4, 2, 3, 1, 3, 1, 2, 6, 4, 5, 6, 4, 5, 3, 1, 2,
]

function fixture(patch: Partial<Puzzle> = {}): Puzzle {
  const geometry = rectangleGeometry(6, 2, 3)
  return sealPuzzle({
    variant: 'classic',
    variantKey: 'classic-6',
    difficulty: 'easy',
    seed: 1,
    digits: 6,
    rows: 6,
    cols: 6,
    boxRows: 2,
    boxCols: 3,
    frames: geometry.frames,
    cells: geometry.cells,
    indexAt: geometry.indexAt,
    givens: SOLUTION.slice(),
    solution: SOLUTION.slice(),
    houses: geometry.houses,
    cages: [],
    arrows: [],
    thermos: [],
    ...patch,
  })
}

test('6×6 fixture follows classic boxes, rows, and columns', () => {
  const puzzle = fixture()
  assert.equal(validateComplete(puzzle, puzzle.solution).ok, true)
  const broken = puzzle.solution.slice()
  broken[1] = 1
  const report = validateComplete(puzzle, broken)
  assert.equal(report.ok, false)
  assert.ok(report.violations.some((item) => item.startsWith('house ')))
})

test('clearing one solved cell leaves a unique classic grid', () => {
  const geometry = rectangleGeometry(6, 2, 3)
  const prep = prepare({ cellCount: 36, digits: 6, covers: geometry.houses })
  assert.equal(countSolutions(prep, SOLUTION, 2).solutions, 1)
  const cleared = SOLUTION.map((value, index) => (index === 1 ? null : value))
  assert.equal(countSolutions(prep, cleared, 2).solutions, 1)
  const contradicted = SOLUTION.map((value, index) => (index === 1 ? 1 : value))
  assert.equal(countSolutions(prep, contradicted, 2).solutions, 0)
  const empty = Array<number | null>(36).fill(null)
  const open = countSolutions(prep, empty, 2)
  assert.equal(open.exhausted, false)
  assert.equal(open.solutions, 2)
})

test('a cage, arrow, or thermo that disagrees with the grid is rejected', () => {
  const goodCage = fixture({
    cages: [{ id: 'cage-0', cells: [0, 1], sum: 3 }],
  })
  assert.equal(validateComplete(goodCage, goodCage.solution).ok, true)
  const badSum = fixture({
    cages: [{ id: 'cage-0', cells: [0, 1], sum: 4 }],
  })
  assert.equal(validateComplete(badSum, badSum.solution).ok, false)

  const split = fixture({
    cages: [{ id: 'cage-0', cells: [0, 7], sum: (SOLUTION[0] ?? 0) + (SOLUTION[7] ?? 0) }],
  })
  assert.ok(validateComplete(split, split.solution).violations.some((item) => item.includes('shape')))

  const arrow = fixture({
    arrows: [{ id: 'arrow-0', bulb: 2, shaft: [1, 0] }],
  })
  assert.equal((SOLUTION[1] ?? 0) + (SOLUTION[0] ?? 0), SOLUTION[2])
  assert.equal(validateComplete(arrow, arrow.solution).ok, true)
  const badArrow = fixture({
    arrows: [{ id: 'arrow-0', bulb: 0, shaft: [1, 2] }],
  })
  assert.equal(validateComplete(badArrow, badArrow.solution).ok, false)

  const thermo = fixture({
    thermos: [{ id: 'thermo-0', cells: [0, 1, 2] }],
  })
  assert.equal(validateComplete(thermo, thermo.solution).ok, true)
  const reversed = fixture({
    thermos: [{ id: 'thermo-0', cells: [2, 1, 0] }],
  })
  assert.equal(validateComplete(reversed, reversed.solution).ok, false)
})

test('samurai layout has 369 cells and 36 shared overlaps', () => {
  const geometry = samuraiGeometry()
  assert.equal(geometry.cells.length, 369)
  assert.equal(geometry.houses.length, 135)
  const overlaps = geometry.cells.filter((cell) => cell.grids.length === 2)
  assert.equal(overlaps.length, 36)
  assert.equal(geometry.indexAt[0]?.[9], null)
  assert.notEqual(geometry.indexAt[0]?.[8], null)
  assert.notEqual(geometry.indexAt[0]?.[12], null)
  const shared = geometry.indexAt[6]?.[6]
  assert.equal(typeof shared, 'number')
  const cell = geometry.cells[shared as number]
  assert.deepEqual(cell?.grids.slice().sort(), ['center', 'top-left'])
})
