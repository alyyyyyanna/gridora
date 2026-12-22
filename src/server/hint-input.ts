import { diagonalHouses, rectangleGeometry, samuraiGeometry } from '../engine/geometry.ts'
import type { ArrowClue, Cage, Puzzle, ThermoClue } from '../engine/types.ts'

/** Rebuild the board geometry instead of trusting client-supplied house indices. */
export function hintInput(puzzle: unknown, values: unknown): { puzzle: Puzzle; values: (number | null)[] } {
  if (!record(puzzle)) throw new Error('Hint needs a valid puzzle.')
  const variant = puzzle.variant
  const size = puzzle.digits
  if (!['classic', 'diagonal', 'killer', 'samurai', 'arrow', 'thermo'].includes(String(variant)) ||
      (size !== 6 && size !== 9) || (size === 6 && variant !== 'classic' && variant !== 'killer')) {
    throw new Error('Hint needs a supported puzzle type and size.')
  }
  const geometry = variant === 'samurai' ? samuraiGeometry() : rectangleGeometry(size, size === 6 ? 2 : 3, 3)
  const count = geometry.cells.length
  if (!Array.isArray(values) || values.length !== count ||
      values.some((value) => value !== null && (!Number.isInteger(value) || value < 1 || value > size))) {
    throw new Error('Hint needs valid board digits.')
  }
  function indices(value: unknown, min: number, max: number): number[] {
    if (!Array.isArray(value) || value.length < min || value.length > max ||
        value.some((i) => !Number.isInteger(i) || i < 0 || i >= count) || new Set(value).size !== value.length) {
      throw new Error('Hint contains an invalid clue.')
    }
    return value as number[]
  }
  function clues(value: unknown, allowed: boolean): Record<string, unknown>[] {
    if (!Array.isArray(value) || value.length > count || (!allowed && value.length !== 0) || !value.every(record)) {
      throw new Error('Hint contains invalid clues.')
    }
    return value
  }
  const cages: Cage[] = clues(puzzle.cages, variant === 'killer').map((cage, i) => {
    const cells = indices(cage.cells, 1, 3)
    if (typeof cage.sum !== 'number' || !Number.isInteger(cage.sum) || cage.sum < 1 || cage.sum > 45) {
      throw new Error('Hint contains an invalid cage sum.')
    }
    return { id: String(i), cells, sum: cage.sum }
  })
  const arrows: ArrowClue[] = clues(puzzle.arrows, variant === 'arrow').map((arrow, i) => {
    const bulb = indices([arrow.bulb], 1, 1)[0]!
    const shaft = indices(arrow.shaft, 2, 3)
    if (shaft.includes(bulb)) throw new Error('Hint contains an invalid arrow.')
    return { id: String(i), bulb, shaft }
  })
  const thermos: ThermoClue[] = clues(puzzle.thermos, variant === 'thermo').map((thermo, i) => ({
    id: String(i), cells: indices(thermo.cells, 2, size),
  }))
  const houses = variant === 'diagonal'
    ? [...geometry.houses, ...diagonalHouses(size, (r, c) => r * size + c)]
    : geometry.houses
  return {
    puzzle: { ...(puzzle as unknown as Puzzle), ...geometry, houses, cages, arrows, thermos, digits: size },
    values: values as (number | null)[],
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
