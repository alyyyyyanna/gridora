import { orthogonal } from './geometry.ts'
import type { Puzzle, RuleReport } from './types.ts'

export function validateComplete(puzzle: Puzzle, values: readonly (number | null)[]): RuleReport {
  const violations: string[] = []
  if (values.length !== puzzle.solution.length) {
    violations.push('board size')
    return { ok: false, violations }
  }
  for (let index = 0; index < values.length; index++) {
    const value = values[index]
    if (value == null || !Number.isInteger(value) || value < 1 || value > puzzle.digits) {
      violations.push(`cell ${index} digit`)
    }
  }
  if (violations.length > 0) return { ok: false, violations }

  const filled = values as number[]
  for (const house of puzzle.houses) {
    if (!isPermutation(filled, house.cells, puzzle.digits)) {
      violations.push(`house ${house.id}`)
    }
  }
  for (const cage of puzzle.cages) {
    if (!distinct(filled, cage.cells)) violations.push(`cage ${cage.id} repeat`)
    const sum = cage.cells.reduce((total, cell) => total + (filled[cell] ?? 0), 0)
    if (sum !== cage.sum) violations.push(`cage ${cage.id} sum`)
    if (!connectedGroup(puzzle, cage.cells)) violations.push(`cage ${cage.id} shape`)
  }
  for (const arrow of puzzle.arrows) {
    const shaft = arrow.shaft.reduce((total, cell) => total + (filled[cell] ?? 0), 0)
    if (shaft !== filled[arrow.bulb]) violations.push(`arrow ${arrow.id}`)
    if (
      arrow.shaft.length < 2 ||
      arrow.shaft.includes(arrow.bulb) ||
      !connectedPath(puzzle, [arrow.bulb, ...arrow.shaft])
    ) {
      violations.push(`arrow ${arrow.id} shape`)
    }
  }
  for (const thermo of puzzle.thermos) {
    for (let index = 1; index < thermo.cells.length; index++) {
      const previous = filled[thermo.cells[index - 1] as number] ?? 0
      const current = filled[thermo.cells[index] as number] ?? 0
      if (current <= previous) violations.push(`thermo ${thermo.id}`)
    }
    if (thermo.cells.length < 2 || !connectedPath(puzzle, thermo.cells)) {
      violations.push(`thermo ${thermo.id} shape`)
    }
  }
  return { ok: violations.length === 0, violations }
}

/** Live duplicates and finished-clue mismatches. Empty cells are allowed. */
export function conflictCells(puzzle: Puzzle, values: readonly (number | null)[]): number[] {
  const bad = new Set<number>()
  markDuplicateGroups(puzzle.houses.map((house) => house.cells), values, bad)
  for (const cage of puzzle.cages) {
    markDuplicates(cage.cells, values, bad)
    if (cage.cells.every((cell) => values[cell] != null)) {
      const sum = cage.cells.reduce((total, cell) => total + (values[cell] ?? 0), 0)
      if (sum !== cage.sum) for (const cell of cage.cells) bad.add(cell)
    }
  }
  for (const arrow of puzzle.arrows) {
    const cells = [arrow.bulb, ...arrow.shaft]
    if (cells.every((cell) => values[cell] != null)) {
      const shaft = arrow.shaft.reduce((total, cell) => total + (values[cell] ?? 0), 0)
      if (shaft !== values[arrow.bulb]) for (const cell of cells) bad.add(cell)
    }
  }
  for (const thermo of puzzle.thermos) {
    for (let left = 0; left < thermo.cells.length; left++) {
      for (let right = left + 1; right < thermo.cells.length; right++) {
        const a = thermo.cells[left] as number
        const b = thermo.cells[right] as number
        const av = values[a]
        const bv = values[b]
        if (av != null && bv != null && bv <= av) {
          bad.add(a)
          bad.add(b)
        }
      }
    }
  }
  return [...bad].sort((a, b) => a - b)
}

function markDuplicateGroups(groups: number[][], values: readonly (number | null)[], bad: Set<number>): void {
  for (const cells of groups) markDuplicates(cells, values, bad)
}

function markDuplicates(cells: number[], values: readonly (number | null)[], bad: Set<number>): void {
  const seen = new Map<number, number>()
  for (const cell of cells) {
    const value = values[cell]
    if (value == null) continue
    const first = seen.get(value)
    if (first === undefined) seen.set(value, cell)
    else {
      bad.add(first)
      bad.add(cell)
    }
  }
}

function isPermutation(values: readonly number[], cells: readonly number[], digits: number): boolean {
  if (cells.length !== digits) return false
  const seen = new Set<number>()
  for (const cell of cells) {
    const value = values[cell] ?? 0
    if (value < 1 || value > digits || seen.has(value)) return false
    seen.add(value)
  }
  return seen.size === digits
}

function connectedPath(puzzle: Puzzle, cells: readonly number[]): boolean {
  if (new Set(cells).size !== cells.length) return false
  for (let index = 1; index < cells.length; index++) {
    const from = puzzle.cells[cells[index - 1] as number]
    const to = puzzle.cells[cells[index] as number]
    if (!from || !to) return false
    if (Math.abs(from.row - to.row) + Math.abs(from.col - to.col) !== 1) return false
  }
  return true
}

function connectedGroup(puzzle: Puzzle, cells: readonly number[]): boolean {
  if (cells.length === 0 || new Set(cells).size !== cells.length) return false
  const wanted = new Set(cells)
  const seen = new Set<number>([cells[0] as number])
  const stack = [cells[0] as number]
  while (stack.length > 0) {
    const current = stack.pop() as number
    for (const next of orthogonal(current, puzzle.cells, puzzle.indexAt)) {
      if (!wanted.has(next) || seen.has(next)) continue
      seen.add(next)
      stack.push(next)
    }
  }
  return seen.size === cells.length
}

function distinct(values: readonly number[], cells: readonly number[]): boolean {
  const seen = new Set<number>()
  for (const cell of cells) {
    const value = values[cell] ?? 0
    if (seen.has(value)) return false
    seen.add(value)
  }
  return true
}
