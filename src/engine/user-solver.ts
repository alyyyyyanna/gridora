import { diagonalHouses, rectangleGeometry, samuraiGeometry } from './geometry.ts'
import { prepare, solveInput } from './solver.ts'
import type { ArrowClue, Cage, ThermoClue, VariantId } from './types.ts'

const variants: readonly VariantId[] = ['classic', 'diagonal', 'killer', 'samurai', 'arrow', 'thermo']

/** Coordinates in the public input are one-based, including the empty Samurai corners. */
export function solveUserPuzzle(body: unknown) {
  if (!body || typeof body !== 'object') throw new Error('Enter a puzzle first.')
  const input = body as Record<string, unknown>
  const variant = input.variant as VariantId
  if (!variants.includes(variant)) throw new Error('Choose a puzzle type.')
  const size = input.size
  if (size !== 9 && !(size === 6 && (variant === 'classic' || variant === 'killer'))) {
    throw new Error('Choose a supported board size.')
  }
  const geometry = variant === 'samurai' ? samuraiGeometry() : rectangleGeometry(size, size === 6 ? 2 : 3, 3)
  const houses = variant === 'diagonal'
    ? [...geometry.houses, ...diagonalHouses(size, (r, c) => r * size + c)]
    : geometry.houses
  if (!Array.isArray(input.values) || input.values.length !== geometry.rows * geometry.cols) {
    throw new Error('The board has the wrong size.')
  }
  const values = Array<number | null>(geometry.cells.length).fill(null)
  for (let row = 0; row < geometry.rows; row++) {
    for (let col = 0; col < geometry.cols; col++) {
      const index = geometry.indexAt[row]![col]
      const value: unknown = input.values[row * geometry.cols + col]
      if (value == null) continue
      if (index == null || typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > size) {
        throw new Error('Use only valid digits in board cells.')
      }
      values[index] = value
    }
  }
  const cages: Cage[] = []
  const arrows: ArrowClue[] = []
  const thermos: ThermoClue[] = []
  const text = typeof input.clues === 'string' ? input.clues.trim() : ''
  if (text.length > 8000) throw new Error('The clue list is too long.')
  if (variant === 'killer' || variant === 'arrow' || variant === 'thermo') {
    if (!text) throw new Error('Enter the variant clues before solving.')
    const used = new Set<number>()
    for (const [lineIndex, line] of text.split(/\r?\n/).entries()) {
      if (!line.trim()) continue
      const words = line.trim().split(/[\s,]+/)
      let sum = 0
      if (variant === 'killer') {
        const first = words.shift() ?? ''
        if (!/^\d+$/.test(first)) throw new Error('Start each cage with its sum.')
        sum = Number(first)
      }
      const cells = words.map((word) => {
        const match = /^r(\d+)c(\d+)$/i.exec(word)
        const row = Number(match?.[1]) - 1
        const col = Number(match?.[2]) - 1
        const index = geometry.indexAt[row]?.[col]
        if (!match || index == null) throw new Error('Use cell coordinates such as r1c2.')
        return index
      })
      const minimum = variant === 'killer' ? 1 : 2
      if (cells.length < minimum || cells.length > size || new Set(cells).size !== cells.length) {
        throw new Error('Each clue needs ' + minimum + ' to ' + size + ' distinct cells.')
      }
      if (variant === 'arrow' && cells.length < 3) throw new Error('An arrow needs a bulb and at least two shaft cells.')
      for (let i = 1; i < cells.length; i++) {
        if (variant === 'killer') continue
        const a = geometry.cells[cells[i - 1]!]!
        const b = geometry.cells[cells[i]!]!
        if (Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col)) !== 1) {
          throw new Error('Consecutive arrow and thermometer cells must touch.')
        }
      }
      const id = 'input-' + lineIndex
      if (variant === 'killer') {
        const remaining = new Set(cells.slice(1))
        const connected = [cells[0]!]
        while (connected.length) {
          const current = geometry.cells[connected.pop()!]!
          for (const next of remaining) {
            const cell = geometry.cells[next]!
            if (Math.abs(cell.row - current.row) + Math.abs(cell.col - current.col) !== 1) continue
            remaining.delete(next)
            connected.push(next)
          }
        }
        if (remaining.size) throw new Error('Cells in each cage must share an edge.')
        if (sum < cells.length * (cells.length + 1) / 2 || sum > cells.length * (2 * size - cells.length + 1) / 2) {
          throw new Error('A cage sum is outside the possible range.')
        }
        for (const cell of cells) {
          if (used.has(cell)) throw new Error('A cell cannot belong to two cages.')
          used.add(cell)
        }
        cages.push({ id, cells, sum })
      } else if (variant === 'arrow') arrows.push({ id, bulb: cells[0]!, shaft: cells.slice(1) })
      else thermos.push({ id, cells })
    }
    if (variant === 'killer' && used.size !== geometry.cells.length) {
      throw new Error('Killer cages must cover every cell exactly once.')
    }
  }
  const prep = prepare({ cellCount: geometry.cells.length, digits: size, covers: houses, cages, arrows, thermos })
  const result = solveInput(prep, values, variant === 'killer' ? 1000 : 12000)
  const grid: (number | null)[] | null = result.solution ? Array(geometry.rows * geometry.cols).fill(null) : null
  if (grid && result.solution) {
    geometry.cells.forEach((cell, index) => { grid[cell.row * geometry.cols + cell.col] = result.solution![index]! })
  }
  return { status: result.status, grid }
}
