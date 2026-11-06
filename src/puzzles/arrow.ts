import { sealPuzzle, variantKeyFor } from '../engine/assemble.ts'
import { carveDigits } from '../engine/carve.ts'
import { fillSquare } from '../engine/fill.ts'
import { orthogonal, rectangleGeometry, requireSize } from '../engine/geometry.ts'
import type { Rng } from '../engine/rng.ts'
import type { ArrowClue, Difficulty, Puzzle } from '../engine/types.ts'

export const ARROW_RULES =
  'Classic 9×9 rules. The digit in a circle equals the sum of the digits along its arrow. The circle is not included in that sum. Shaft digits may repeat when rows, columns, and boxes allow it.'

const MIN_ARROWS = 6
const MAX_ARROWS = 10

export function tryArrow(difficulty: Difficulty, rng: Rng, seed: number): Puzzle | null {
  const geometry = rectangleGeometry(9, 3, 3)
  const solution = fillSquare(9, geometry.houses, rng)
  if (!solution) return null
  const arrows = buildArrows(solution, geometry.cells, geometry.indexAt, rng)
  if (!arrows) return null
  const givens = carveDigits({
    solution,
    variantKey: 'arrow-9',
    difficulty,
    digits: 9,
    covers: geometry.houses,
    arrows,
    rng,
  })
  if (!givens) return null
  return sealPuzzle({
    variant: 'arrow',
    variantKey: variantKeyFor('arrow', 9),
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
    arrows,
    thermos: [],
  })
}

export function arrowSize(size: 6 | 9 | undefined): 9 {
  return requireSize('Arrow', size, [9])
}

function buildArrows(
  solution: readonly number[],
  cells: Puzzle['cells'],
  indexAt: Puzzle['indexAt'],
  rng: Rng,
): ArrowClue[] | null {
  const used = new Set<number>()
  const arrows: ArrowClue[] = []
  for (const bulb of rng.shuffle(solution.map((_, index) => index))) {
    if (arrows.length >= MAX_ARROWS) break
    if (used.has(bulb)) continue
    const shaft = findShaft(bulb, solution, cells, indexAt, used, rng)
    if (!shaft) continue
    used.add(bulb)
    for (const cell of shaft) used.add(cell)
    arrows.push({ id: `arrow-${arrows.length}`, bulb, shaft })
  }
  return arrows.length >= MIN_ARROWS ? arrows : null
}

function findShaft(
  bulb: number,
  solution: readonly number[],
  cells: Puzzle['cells'],
  indexAt: Puzzle['indexAt'],
  used: ReadonlySet<number>,
  rng: Rng,
): number[] | null {
  const target = solution[bulb] ?? 0
  for (let attempt = 0; attempt < 60; attempt++) {
    const length = rng.int(10) < 7 ? 2 : 3
    const shaft: number[] = []
    const seen = new Set<number>([bulb])
    let cursor = bulb
    let sum = 0
    let ok = true
    for (let step = 0; step < length; step++) {
      const options = orthogonal(cursor, cells, indexAt).filter((next) => {
        if (seen.has(next) || used.has(next)) return false
        return sum + (solution[next] ?? 0) <= target
      })
      if (options.length === 0) {
        ok = false
        break
      }
      const next = rng.pick(options)
      shaft.push(next)
      seen.add(next)
      sum += solution[next] ?? 0
      cursor = next
    }
    if (ok && shaft.length === length && sum === target) return shaft
  }
  return null
}
