import { completeGrid, prepare } from './solver.ts'
import type { Rng } from './rng.ts'
import type { House } from './types.ts'

/** Build one complete square. Locked cells use local row-major indexes. */
export function fillSquare(
  size: number,
  covers: readonly House[],
  rng: Rng,
  locked: readonly (number | null)[] | null = null,
): number[] | null {
  const prep = prepare({ cellCount: size * size, digits: size, covers })
  return completeGrid(prep, rng, locked)
}
