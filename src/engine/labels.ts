import type { Puzzle } from './types.ts'

const FRAME_NAMES: Record<string, string> = {
  'top-left': 'Top-left grid',
  'top-right': 'Top-right grid',
  center: 'Center grid',
  'bottom-left': 'Bottom-left grid',
  'bottom-right': 'Bottom-right grid',
}

/** 1-based row and column text for a later screen-reader label. */
export function cellLabel(puzzle: Puzzle, index: number): string {
  const cell = puzzle.cells[index]
  if (!cell) return 'Empty'
  const parts: string[] = []
  for (const frame of puzzle.frames) {
    if (!cell.grids.includes(frame.id)) continue
    const row = cell.row - frame.originRow + 1
    const col = cell.col - frame.originCol + 1
    const name = FRAME_NAMES[frame.id]
    parts.push(name ? `${name}, row ${row}, column ${col}` : `Row ${row}, column ${col}`)
  }
  return parts.join('; ')
}
