import { sealPuzzle, variantKeyFor } from '../engine/assemble.ts'
import { carveDigits } from '../engine/carve.ts'
import { fillSquare } from '../engine/fill.ts'
import { orthogonal, rectangleGeometry, requireSize } from '../engine/geometry.ts'
import type { Rng } from '../engine/rng.ts'
import type { Difficulty, Puzzle, ThermoClue } from '../engine/types.ts'

export const THERMO_RULES =
  'Classic 9×9 rules. Digits strictly increase from the round bulb of a thermometer to its tip.'

const MIN_THERMOS = 6
const MAX_THERMOS = 9

export function tryThermo(difficulty: Difficulty, rng: Rng, seed: number): Puzzle | null {
  const geometry = rectangleGeometry(9, 3, 3)
  const solution = fillSquare(9, geometry.houses, rng)
  if (!solution) return null
  const thermos = buildThermos(solution, geometry.cells, geometry.indexAt, rng)
  if (!thermos) return null
  const givens = carveDigits({
    solution,
    variantKey: 'thermo-9',
    difficulty,
    digits: 9,
    covers: geometry.houses,
    thermos,
    rng,
  })
  if (!givens) return null
  return sealPuzzle({
    variant: 'thermo',
    variantKey: variantKeyFor('thermo', 9),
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
    houses: geometry.houses,
    cages: [],
    arrows: [],
    thermos,
  })
}

export function thermoSize(size: 6 | 9 | undefined): 9 {
  return requireSize('Thermo', size, [9])
}

function buildThermos(
  solution: readonly number[],
  cells: Puzzle['cells'],
  indexAt: Puzzle['indexAt'],
  rng: Rng,
): ThermoClue[] | null {
  const used = new Set<number>()
  const thermos: ThermoClue[] = []
  for (const start of rng.shuffle(solution.map((_, index) => index))) {
    if (thermos.length >= MAX_THERMOS) break
    if (used.has(start)) continue
    const path = findThermo(start, solution, cells, indexAt, used, rng)
    if (!path) continue
    for (const cell of path) used.add(cell)
    thermos.push({ id: `thermo-${thermos.length}`, cells: path })
  }
  return thermos.length >= MIN_THERMOS ? thermos : null
}

function findThermo(
  start: number,
  solution: readonly number[],
  cells: Puzzle['cells'],
  indexAt: Puzzle['indexAt'],
  used: ReadonlySet<number>,
  rng: Rng,
): number[] | null {
  for (let attempt = 0; attempt < 40; attempt++) {
    const length = 3 + rng.int(3)
    const path = [start]
    const seen = new Set<number>([start, ...used])
    let cursor = start
    let ok = true
    for (let step = 1; step < length; step++) {
      const options = orthogonal(cursor, cells, indexAt).filter(
        (next) => !seen.has(next) && (solution[next] ?? 0) > (solution[cursor] ?? 0),
      )
      if (options.length === 0) {
        ok = false
        break
      }
      const next = rng.pick(options)
      path.push(next)
      seen.add(next)
      cursor = next
    }
    if (ok && path.length === length) return path
  }
  return null
}
