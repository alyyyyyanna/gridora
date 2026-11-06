import { conflictCells } from './validate.ts'
import type { Puzzle, SessionState } from './types.ts'

export interface SelectionMarks {
  index: number | null
  /** Houses that contain the selection: its row, column, and box, once per grid. */
  houses: { id: string; cells: number[] }[]
  /** Every other cell in those houses. */
  peers: number[]
  /** Placed cells showing the same digit as the selection. */
  sameDigit: number[]
  /** Cells that currently break a house or a finished clue. */
  conflicts: number[]
}

export interface DigitStock {
  digit: number
  placed: number
  /** How many times this digit appears in the solution, counting each cell once. */
  total: number
  /** Negative when the board has more copies than the solution. */
  remaining: number
}

export function selectionMarks(state: SessionState): SelectionMarks {
  const conflicts = conflictCells(state.puzzle, state.values)
  const index = state.selected
  if (index == null || !state.puzzle.cells[index]) {
    return { index: null, houses: [], peers: [], sameDigit: [], conflicts }
  }
  const houses = state.puzzle.houses
    .filter((house) => house.cells.includes(index))
    .map((house) => ({ id: house.id, cells: house.cells.slice() }))
  const peers = [...new Set(houses.flatMap((house) => house.cells))].filter((cell) => cell !== index)
  peers.sort((left, right) => left - right)
  const digit = state.values[index]
  const sameDigit =
    digit == null
      ? []
      : state.values.flatMap((value, cell) => (value === digit ? [cell] : []))
  return { index, houses, peers, sameDigit, conflicts }
}

export function digitStock(puzzle: Puzzle, values: readonly (number | null)[]): DigitStock[] {
  const total = new Array<number>(puzzle.digits + 1).fill(0)
  const placed = new Array<number>(puzzle.digits + 1).fill(0)
  for (const digit of puzzle.solution) total[digit] = (total[digit] ?? 0) + 1
  for (const digit of values) if (digit != null) placed[digit] = (placed[digit] ?? 0) + 1
  const stock: DigitStock[] = []
  for (let digit = 1; digit <= puzzle.digits; digit++) {
    const have = placed[digit] ?? 0
    const need = total[digit] ?? 0
    stock.push({ digit, placed: have, total: need, remaining: need - have })
  }
  return stock
}
