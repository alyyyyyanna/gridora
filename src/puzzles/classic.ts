import { sealPuzzle, variantKeyFor } from '../engine/assemble.ts'
import { carveDigits } from '../engine/carve.ts'
import { fillSquare } from '../engine/fill.ts'
import { rectangleGeometry, requireSize } from '../engine/geometry.ts'
import type { Rng } from '../engine/rng.ts'
import type { Difficulty, Puzzle } from '../engine/types.ts'

export const CLASSIC_RULES =
  'Place the digits 1 to N so each row, each column, and each box contains every digit once. A 6×6 grid uses boxes of 2 rows by 3 columns. A 9×9 grid uses 3×3 boxes.'

export function tryClassic(size: 6 | 9, difficulty: Difficulty, rng: Rng, seed: number): Puzzle | null {
  const boxRows = size === 6 ? 2 : 3
  const geometry = rectangleGeometry(size, boxRows, 3)
  const solution = fillSquare(size, geometry.houses, rng)
  if (!solution) return null
  const variantKey = variantKeyFor('classic', size)
  const givens = carveDigits({
    solution,
    variantKey,
    difficulty,
    digits: size,
    covers: geometry.houses,
    rng,
  })
  if (!givens) return null
  return sealPuzzle({
    variant: 'classic',
    variantKey,
    difficulty,
    seed,
    digits: size,
    rows: geometry.rows,
    cols: geometry.cols,
    boxRows: geometry.boxRows,
    boxCols: geometry.boxCols,
    frames: geometry.frames,
    cells: geometry.cells,
    indexAt: geometry.indexAt,
    givens,
    solution,
    houses: geometry.houses,
    cages: [],
    arrows: [],
    thermos: [],
  })
}

export function classicSize(size: 6 | 9 | undefined): 6 | 9 {
  return requireSize('Classic', size, [6, 9])
}
