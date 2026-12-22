import type { CellInfo, GridFrame, House } from './types.ts'

export interface Geometry {
  rows: number
  cols: number
  boxRows: number
  boxCols: number
  digits: number
  frames: GridFrame[]
  cells: CellInfo[]
  indexAt: (number | null)[][]
  houses: House[]
}

export function rectangularHouses(
  rows: number,
  cols: number,
  boxRows: number,
  boxCols: number,
  at: (row: number, col: number) => number,
  idPrefix = '',
): House[] {
  const houses: House[] = []
  for (let row = 0; row < rows; row++) {
    const cells: number[] = []
    for (let col = 0; col < cols; col++) cells.push(at(row, col))
    houses.push({ id: `${idPrefix}r${row}`, cells })
  }
  for (let col = 0; col < cols; col++) {
    const cells: number[] = []
    for (let row = 0; row < rows; row++) cells.push(at(row, col))
    houses.push({ id: `${idPrefix}c${col}`, cells })
  }
  for (let boxRow = 0; boxRow < rows / boxRows; boxRow++) {
    for (let boxCol = 0; boxCol < cols / boxCols; boxCol++) {
      const cells: number[] = []
      for (let row = 0; row < boxRows; row++) {
        for (let col = 0; col < boxCols; col++) {
          cells.push(at(boxRow * boxRows + row, boxCol * boxCols + col))
        }
      }
      houses.push({ id: `${idPrefix}b${boxRow}-${boxCol}`, cells })
    }
  }
  return houses
}

export function diagonalHouses(size: number, at: (row: number, col: number) => number): House[] {
  const main: number[] = []
  const anti: number[] = []
  for (let i = 0; i < size; i++) {
    main.push(at(i, i))
    anti.push(at(i, size - 1 - i))
  }
  return [
    { id: 'diag-main', cells: main },
    { id: 'diag-anti', cells: anti },
  ]
}

export function rectangleGeometry(size: 6 | 9, boxRows: number, boxCols: number): Geometry {
  const cells: CellInfo[] = []
  const indexAt: (number | null)[][] = []
  for (let row = 0; row < size; row++) {
    const line: (number | null)[] = []
    for (let col = 0; col < size; col++) {
      line.push(cells.length)
      cells.push({ row, col, grids: ['main'] })
    }
    indexAt.push(line)
  }
  return {
    rows: size,
    cols: size,
    boxRows,
    boxCols,
    digits: size,
    frames: [{ id: 'main', originRow: 0, originCol: 0, size }],
    cells,
    indexAt,
    houses: rectangularHouses(size, size, boxRows, boxCols, (row, col) => row * size + col),
  }
}

export const SAMURAI_FRAMES: GridFrame[] = [
  { id: 'top-left', originRow: 0, originCol: 0, size: 9 },
  { id: 'top-right', originRow: 0, originCol: 12, size: 9 },
  { id: 'center', originRow: 6, originCol: 6, size: 9 },
  { id: 'bottom-left', originRow: 12, originCol: 0, size: 9 },
  { id: 'bottom-right', originRow: 12, originCol: 12, size: 9 },
]

/** Five 9×9 grids. Corner grids overlap the center on a 3×3 box. 369 live cells. */
export function samuraiGeometry(): Geometry {
  const rows = 21
  const cols = 21
  const cells: CellInfo[] = []
  const indexAt: (number | null)[][] = Array.from({ length: rows }, () =>
    Array<number | null>(cols).fill(null),
  )
  const keyToIndex = new Map<string, number>()
  for (const frame of SAMURAI_FRAMES) {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const globalRow = frame.originRow + row
        const globalCol = frame.originCol + col
        const key = `${globalRow},${globalCol}`
        const existing = keyToIndex.get(key)
        if (existing === undefined) {
          const index = cells.length
          keyToIndex.set(key, index)
          cells.push({ row: globalRow, col: globalCol, grids: [frame.id] })
          indexAt[globalRow]![globalCol] = index
        } else {
          cells[existing]!.grids.push(frame.id)
        }
      }
    }
  }
  if (cells.length !== 369) {
    throw new Error(`Samurai geometry has ${cells.length} cells, expected 369`)
  }
  const houses: House[] = []
  for (const frame of SAMURAI_FRAMES) {
    houses.push(
      ...rectangularHouses(
        9,
        9,
        3,
        3,
        (row, col) => {
          const index = indexAt[frame.originRow + row]![frame.originCol + col]
          if (index == null) throw new Error('Samurai house crossed a hole')
          return index
        },
        `${frame.id}:`,
      ),
    )
  }
  return {
    rows,
    cols,
    boxRows: 3,
    boxCols: 3,
    digits: 9,
    frames: SAMURAI_FRAMES,
    cells,
    indexAt,
    houses,
  }
}

export function orthogonal(
  index: number,
  cells: readonly CellInfo[],
  indexAt: readonly (readonly (number | null)[])[],
): number[] {
  const cell = cells[index]
  if (!cell) return []
  const rows = indexAt.length
  const cols = indexAt[0]?.length ?? 0
  const found: number[] = []
  const steps = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const
  for (const [dRow, dCol] of steps) {
    const row = cell.row + dRow
    const col = cell.col + dCol
    if (row < 0 || col < 0 || row >= rows || col >= cols) continue
    const next = indexAt[row]?.[col]
    if (next != null) found.push(next)
  }
  return found
}

export function requireSize<T extends 6 | 9>(variant: string, size: 6 | 9 | undefined, allowed: readonly T[]): T {
  if (size == null) {
    if (allowed.length === 1) return allowed[0] as T
    throw new Error(`${variant} needs a size: ${allowed.join(' or ')}`)
  }
  if (!(allowed as readonly (6 | 9)[]).includes(size)) {
    throw new Error(`${variant} does not support ${size}×${size}`)
  }
  return size as T
}
