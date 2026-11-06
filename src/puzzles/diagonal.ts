import { sealPuzzle, variantKeyFor } from '../engine/assemble.ts'
import { carveDigits } from '../engine/carve.ts'
import { fillSquare } from '../engine/fill.ts'
import { diagonalHouses, rectangleGeometry, requireSize } from '../engine/geometry.ts'
import type { Rng } from '../engine/rng.ts'
import type { Difficulty, Puzzle } from '../engine/types.ts'

export const DIAGONAL_RULES =
  'Classic 9×9 rules. Both main diagonals also contain each digit from 1 to 9 once.'

export function tryDiagonal(difficulty: Difficulty, rng: Rng, seed: number): Puzzle | null {
  const geometry = rectangleGeometry(9, 3, 3)
  const houses = [...geometry.houses, ...diagonalHouses(9, (row, col) => row * 9 + col)]
  const solution = fillSquare(9, houses, rng)
  if (!solution) return null
  const variantKey = variantKeyFor('diagonal', 9)
  const givens = carveDigits({
    solution,
    variantKey,
    difficulty,
    digits: 9,
    covers: houses,
    rng,
  })
  if (!givens) return null
  return sealPuzzle({
    variant: 'diagonal',
    variantKey,
    difficulty,
    seed,
    digits: 9,
    rows: 9,
    cols: 9,
    boxRows: 3,
    boxCols: 3,
    frames: geometry.frames,
    cells: geometry.cells,
    indexAt: geometry.indexAt,
    givens,
    solution,
    houses,
    cages: [],
    arrows: [],
    thermos: [],
  })
}

export function diagonalSize(size: 6 | 9 | undefined): 9 {
  return requireSize('Diagonal', size, [9])
}
