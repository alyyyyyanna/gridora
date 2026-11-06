import { sealPuzzle, variantKeyFor } from '../engine/assemble.ts'
import { carveDigits } from '../engine/carve.ts'
import { fillSquare } from '../engine/fill.ts'
import { orthogonal, rectangleGeometry, requireSize } from '../engine/geometry.ts'
import type { Rng } from '../engine/rng.ts'
import type { Cage, Difficulty, Puzzle } from '../engine/types.ts'

export const KILLER_RULES =
  'Classic rules for the grid size, plus cages. Digits in a cage are all different and add up to the printed total. This is the Sums ruleset. Difficulty changes how many digits are already filled; the cage totals are always shown.'

const MIN_CAGE = 2

export function tryKiller(size: 6 | 9, difficulty: Difficulty, rng: Rng, seed: number): Puzzle | null {
  const boxRows = size === 6 ? 2 : 3
  const geometry = rectangleGeometry(size, boxRows, 3)
  const solution = fillSquare(size, geometry.houses, rng)
  if (!solution) return null
  const cages = buildCages(solution, geometry.cells, geometry.indexAt, rng)
  if (!cages) return null
  const variantKey = variantKeyFor('killer', size)
  const givens = carveDigits({
    solution,
    variantKey,
    difficulty,
    digits: size,
    covers: geometry.houses,
    cages,
    rng,
  })
  if (!givens) return null
  return sealPuzzle({
    variant: 'killer',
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
    cages,
    arrows: [],
    thermos: [],
  })
}

export function killerSize(size: 6 | 9 | undefined): 6 | 9 {
  return requireSize('Killer', size, [6, 9])
}

function buildCages(
  solution: readonly number[],
  cells: Puzzle['cells'],
  indexAt: Puzzle['indexAt'],
  rng: Rng,
): Cage[] | null {
  for (let attempt = 0; attempt < 40; attempt++) {
    const cages = pairCages(solution, cells, indexAt, rng)
    if (cages) return cages
  }
  return null
}

function pairCages(
  solution: readonly number[],
  cells: Puzzle['cells'],
  indexAt: Puzzle['indexAt'],
  rng: Rng,
): Cage[] | null {
  const remaining = new Set(solution.map((_, index) => index))
  const groups: number[][] = []
  for (const start of rng.shuffle([...remaining])) {
    if (!remaining.has(start)) continue
    const partners = orthogonal(start, cells, indexAt).filter(
      (next) => remaining.has(next) && solution[next] !== solution[start],
    )
    if (partners.length === 0) {
      if (remaining.size === 1) break
      return null
    }
    const partner = rng.pick(partners)
    remaining.delete(start)
    remaining.delete(partner)
    groups.push([start, partner])
  }
  if (remaining.size === 1) {
    const last = [...remaining][0] as number
    const neighbors = new Set(orthogonal(last, cells, indexAt))
    const hosts = groups.filter(
      (group) =>
        group.length === MIN_CAGE &&
        group.some((cell) => neighbors.has(cell)) &&
        group.every((cell) => solution[cell] !== solution[last]),
    )
    if (hosts.length === 0) return null
    rng.pick(hosts).push(last)
    remaining.delete(last)
  }
  if (remaining.size !== 0) return null
  return groups.map((group, index) => ({
    id: `cage-${index}`,
    cells: group,
    sum: group.reduce((total, cell) => total + (solution[cell] ?? 0), 0),
  }))
}
