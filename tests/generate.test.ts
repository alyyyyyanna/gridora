import assert from 'node:assert/strict'
import { test } from 'node:test'
import { givenCount, inBand } from '../src/engine/difficulty.ts'
import { generatePuzzle } from '../src/generate.ts'
import { prepare, uniqueCompletion } from '../src/engine/solver.ts'
import { validateComplete } from '../src/engine/validate.ts'
import type { Difficulty, Puzzle, VariantId } from '../src/engine/types.ts'

interface Spec {
  variant: VariantId
  size?: 6 | 9
  difficulty: Difficulty
  seed: number
}

const SPECS: Spec[] = [
  { variant: 'classic', size: 6, difficulty: 'easy', seed: 1 },
  { variant: 'classic', size: 6, difficulty: 'medium', seed: 2 },
  { variant: 'classic', size: 6, difficulty: 'hard', seed: 3 },
  { variant: 'classic', size: 6, difficulty: 'expert', seed: 4 },
  { variant: 'classic', size: 6, difficulty: 'extreme', seed: 5 },
  { variant: 'classic', size: 9, difficulty: 'easy', seed: 11 },
  { variant: 'classic', size: 9, difficulty: 'extreme', seed: 15 },
  { variant: 'diagonal', difficulty: 'easy', seed: 21 },
  { variant: 'diagonal', difficulty: 'hard', seed: 23 },
  { variant: 'killer', size: 6, difficulty: 'easy', seed: 31 },
  { variant: 'killer', size: 6, difficulty: 'extreme', seed: 35 },
  { variant: 'killer', size: 9, difficulty: 'easy', seed: 41 },
  { variant: 'arrow', difficulty: 'easy', seed: 51 },
  { variant: 'thermo', difficulty: 'easy', seed: 61 },
  { variant: 'samurai', difficulty: 'easy', seed: 71 },
]

test('generated puzzles are unique, rule-legal, and break when a digit is changed', { timeout: 180000 }, () => {
  for (const spec of SPECS) {
    const puzzle = generatePuzzle(spec)
    assertPlayable(puzzle)
  }
})

test('the same seed rebuilds the same classic puzzle', () => {
  const first = generatePuzzle({ variant: 'classic', size: 6, difficulty: 'medium', seed: 99 })
  const second = generatePuzzle({ variant: 'classic', size: 6, difficulty: 'medium', seed: 99 })
  assert.deepEqual(first, second)
})

test('classic and killer require a size', () => {
  assert.throws(() => generatePuzzle({ variant: 'classic', difficulty: 'easy', seed: 1 }))
  assert.throws(() => generatePuzzle({ variant: 'killer', difficulty: 'easy', seed: 1 }))
  assert.throws(() => generatePuzzle({ variant: 'diagonal', size: 6, difficulty: 'easy', seed: 1 }))
})

function assertPlayable(puzzle: Puzzle): void {
  const label = puzzle.id
  const count = givenCount(puzzle.givens)
  assert.ok(inBand(puzzle.variantKey, puzzle.difficulty, count), `${label} has ${count} givens`)
  for (let index = 0; index < puzzle.solution.length; index++) {
    const given = puzzle.givens[index]
    if (given != null) assert.equal(given, puzzle.solution[index], `${label} given ${index}`)
  }
  const legal = validateComplete(puzzle, puzzle.solution)
  assert.equal(legal.ok, true, `${label} solution broke rules: ${legal.violations.join(', ')}`)

  const broken = puzzle.solution.slice()
  const target = broken.findIndex((value, index) => puzzle.givens[index] == null && value != null)
  const index = target >= 0 ? target : 0
  broken[index] = ((broken[index] ?? 1) % puzzle.digits) + 1
  const illegal = validateComplete(puzzle, broken)
  assert.equal(illegal.ok, false, `${label} still accepted a broken grid`)

  if (puzzle.variant === 'killer' && puzzle.difficulty === 'extreme') {
    const uncaged = uniqueCompletion(
      prepare({
        cellCount: puzzle.solution.length,
        digits: puzzle.digits,
        covers: puzzle.houses,
      }),
      puzzle.givens,
    )
    assert.equal(uncaged, 'many', `${label} was unique before its cages were added`)
  }
  if (puzzle.variant === 'killer') {
    const seen = new Array<number>(puzzle.solution.length).fill(0)
    for (const cage of puzzle.cages) {
      assert.ok(cage.cells.length >= 2, `${label} ${cage.id}`)
      for (const cell of cage.cells) seen[cell] = (seen[cell] ?? 0) + 1
    }
    assert.ok(seen.every((times) => times === 1), `${label} cages do not partition the grid`)
    const tampered = {
      ...puzzle,
      cages: puzzle.cages.map((cage, cageIndex) => (cageIndex === 0 ? { ...cage, sum: cage.sum + 1 } : cage)),
    }
    assert.equal(validateComplete(tampered, puzzle.solution).ok, false)
  }
  if (puzzle.variant === 'arrow') assert.ok(puzzle.arrows.length >= 6, label)
  if (puzzle.variant === 'thermo') assert.ok(puzzle.thermos.length >= 6, label)
  if (puzzle.variant === 'samurai') {
    assert.equal(puzzle.cells.length, 369)
    assert.equal(puzzle.cells.filter((cell) => cell.grids.length === 2).length, 36)
  }

  const verdict = uniqueCompletion(
    prepare({
      cellCount: puzzle.solution.length,
      digits: puzzle.digits,
      covers: puzzle.houses,
      cages: puzzle.cages,
      arrows: puzzle.arrows,
      thermos: puzzle.thermos,
    }),
    puzzle.givens,
  )
  assert.equal(verdict, 'unique', `${label} uniqueness was ${verdict}`)
}
