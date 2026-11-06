import { sealPuzzle, variantKeyFor } from '../engine/assemble.ts'
import { carveDigits } from '../engine/carve.ts'
import { fillSquare } from '../engine/fill.ts'
import { rectangularHouses, requireSize, samuraiGeometry, type Geometry } from '../engine/geometry.ts'
import type { Rng } from '../engine/rng.ts'
import type { Difficulty, GridFrame, Puzzle } from '../engine/types.ts'

export const SAMURAI_RULES =
  'Five classic 9×9 grids. Each corner grid shares its inner 3×3 box with the center grid. A shared cell is a single digit and has to satisfy both grids.'

type CornerId = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export function trySamurai(difficulty: Difficulty, rng: Rng, seed: number): Puzzle | null {
  const geometry = samuraiGeometry()
  const solution = fillSamurai(geometry, rng)
  if (!solution) return null
  const givens = carveDigits({
    solution,
    variantKey: 'samurai',
    difficulty,
    digits: 9,
    covers: geometry.houses,
    rng,
  })
  if (!givens) return null
  return sealPuzzle({
    variant: 'samurai',
    variantKey: variantKeyFor('samurai', 9),
    difficulty,
    seed,
    digits: 9,
    rows: geometry.rows,
    cols: geometry.cols,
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
    thermos: [],
  })
}

export function samuraiSize(size: 6 | 9 | undefined): 9 {
  return requireSize('Samurai', size, [9])
}

function fillSamurai(geometry: Geometry, rng: Rng): number[] | null {
  const center = geometry.frames.find((frame) => frame.id === 'center')
  if (!center) return null
  const centerCovers = rectangularHouses(9, 9, 3, 3, (row, col) => row * 9 + col)
  const centerLocal = fillSquare(9, centerCovers, rng)
  if (!centerLocal) return null
  const solution = Array<number>(geometry.cells.length).fill(0)
  writeFrame(solution, geometry, center, centerLocal, () => false)
  const corners: CornerId[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
  for (const corner of corners) {
    const frame = geometry.frames.find((item) => item.id === corner)
    if (!frame) return null
    let placed = false
    for (let attempt = 0; attempt < 8 && !placed; attempt++) {
      const locked = cornerLocks(corner, centerLocal)
      const local = fillSquare(9, centerCovers, rng, locked)
      if (!local || !locksHold(local, locked)) continue
      writeFrame(solution, geometry, frame, local, (row, col) => locked[row * 9 + col] != null)
      placed = true
    }
    if (!placed) return null
  }
  if (solution.some((value) => value < 1 || value > 9)) return null
  return solution
}

function cornerLocks(corner: CornerId, center: readonly number[]): (number | null)[] {
  const locked = Array<number | null>(81).fill(null)
  const set = (row: number, col: number, value: number): void => {
    locked[row * 9 + col] = value
  }
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if (corner === 'top-left') set(6 + row, 6 + col, center[row * 9 + col] ?? 0)
      if (corner === 'top-right') set(6 + row, col, center[row * 9 + (6 + col)] ?? 0)
      if (corner === 'bottom-left') set(row, 6 + col, center[(6 + row) * 9 + col] ?? 0)
      if (corner === 'bottom-right') set(row, col, center[(6 + row) * 9 + (6 + col)] ?? 0)
    }
  }
  return locked
}

function locksHold(local: readonly number[], locked: readonly (number | null)[]): boolean {
  for (let index = 0; index < local.length; index++) {
    const expected = locked[index]
    if (expected != null && local[index] !== expected) return false
  }
  return true
}

function writeFrame(
  solution: number[],
  geometry: Geometry,
  frame: GridFrame,
  local: readonly number[],
  skip: (row: number, col: number) => boolean,
): void {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (skip(row, col)) continue
      const index = geometry.indexAt[frame.originRow + row]?.[frame.originCol + col]
      if (index == null) throw new Error('Samurai write hit a hole')
      solution[index] = local[row * 9 + col] ?? 0
    }
  }
}
