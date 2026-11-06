import { bit, digitFromBit, digitsIn, maskThrough, popcount } from './masks.ts'
import { conflictCells } from './validate.ts'
import type { Puzzle } from './types.ts'

export type HintTechnique = 'naked-single' | 'hidden-single' | 'cage' | 'arrow' | 'thermo' | 'contradiction'

/** The next forcing step visible on the current digits. `null` when none of these techniques apply. */
export interface Hint {
  technique: HintTechnique
  /** Cell that receives `digit`. `null` when the board contradicts itself. */
  cell: number | null
  digit: number | null
  /** Cells a later screen should highlight for this step. */
  cells: number[]
}

export function nextHint(puzzle: Puzzle, values: readonly (number | null)[]): Hint | null {
  if (values.length !== puzzle.cells.length) return null
  const conflicts = conflictCells(puzzle, values)
  if (conflicts.length > 0) {
    return { technique: 'contradiction', cell: null, digit: null, cells: conflicts }
  }
  const masks = peerMasks(puzzle, values)
  if (!masks) return { technique: 'contradiction', cell: null, digit: null, cells: [] }

  for (let index = 0; index < masks.length; index++) {
    if (values[index] != null) continue
    if (popcount(masks[index] ?? 0) !== 1) continue
    return {
      technique: 'naked-single',
      cell: index,
      digit: digitFromBit(masks[index] ?? 0),
      cells: [index],
    }
  }

  for (const house of puzzle.houses) {
    for (let digit = 1; digit <= puzzle.digits; digit++) {
      const flag = bit(digit)
      let spot = -1
      let count = 0
      for (const cell of house.cells) {
        if ((masks[cell] ?? 0) & flag) {
          count++
          spot = cell
          if (count > 1) break
        }
      }
      if (count === 1 && spot >= 0 && values[spot] == null && popcount(masks[spot] ?? 0) > 1) {
        return { technique: 'hidden-single', cell: spot, digit, cells: house.cells.slice() }
      }
    }
  }

  const cageHint = cageForce(puzzle, values, masks)
  if (cageHint) return cageHint
  const arrowHint = arrowForce(puzzle, values, masks)
  if (arrowHint) return arrowHint
  return thermoForce(puzzle, values, masks)
}

function peerMasks(puzzle: Puzzle, values: readonly (number | null)[]): Uint16Array | null {
  const full = maskThrough(puzzle.digits)
  const masks = new Uint16Array(puzzle.cells.length)
  for (let index = 0; index < puzzle.cells.length; index++) {
    const placed = values[index]
    if (placed == null) masks[index] = full
    else if (!Number.isInteger(placed) || placed < 1 || placed > puzzle.digits) return null
    else masks[index] = bit(placed)
  }
  for (const house of puzzle.houses) {
    for (const cell of house.cells) {
      const placed = values[cell]
      if (placed == null) continue
      for (const other of house.cells) {
        if (other === cell) continue
        const next = (masks[other] ?? 0) & ~bit(placed)
        if (next === 0) return null
        masks[other] = next
      }
    }
  }
  return masks
}

function cageForce(puzzle: Puzzle, values: readonly (number | null)[], masks: Uint16Array): Hint | null {
  for (const cage of puzzle.cages) {
    const keep = new Uint16Array(cage.cells.length)
    let found = false
    const chosen: number[] = []
    const walk = (position: number, sum: number, used: number): void => {
      if (sum > cage.sum) return
      if (position === cage.cells.length) {
        if (sum !== cage.sum) return
        found = true
        for (let index = 0; index < chosen.length; index++) keep[index] = (keep[index] ?? 0) | bit(chosen[index] ?? 0)
        return
      }
      let mask = masks[cage.cells[position] ?? 0] ?? 0
      while (mask) {
        const flag = mask & -mask
        const digit = digitFromBit(flag)
        mask ^= flag
        if (used & flag) continue
        chosen.push(digit)
        walk(position + 1, sum + digit, used | flag)
        chosen.pop()
      }
    }
    walk(0, 0, 0)
    if (!found) {
      return { technique: 'contradiction', cell: null, digit: null, cells: cage.cells.slice() }
    }
    for (let index = 0; index < cage.cells.length; index++) {
      const cell = cage.cells[index] ?? 0
      if (values[cell] != null) continue
      const allowed = (masks[cell] ?? 0) & (keep[index] ?? 0)
      if (popcount(allowed) === 1 && popcount(masks[cell] ?? 0) > 1) {
        return { technique: 'cage', cell, digit: digitFromBit(allowed), cells: cage.cells.slice() }
      }
    }
  }
  return null
}

function arrowForce(puzzle: Puzzle, values: readonly (number | null)[], masks: Uint16Array): Hint | null {
  for (const arrow of puzzle.arrows) {
    const cells = [arrow.bulb, ...arrow.shaft]
    const keep = cells.map(() => 0)
    let found = false
    const chosen: number[] = []
    const walk = (position: number, sum: number): void => {
      if (position === arrow.shaft.length) {
        const flag = bit(sum)
        if (sum < 1 || sum > puzzle.digits || ((masks[arrow.bulb] ?? 0) & flag) === 0) return
        found = true
        keep[0] = (keep[0] ?? 0) | flag
        for (let index = 0; index < chosen.length; index++) {
          keep[index + 1] = (keep[index + 1] ?? 0) | bit(chosen[index] ?? 0)
        }
        return
      }
      if (sum > puzzle.digits) return
      let mask = masks[arrow.shaft[position] ?? 0] ?? 0
      while (mask) {
        const flag = mask & -mask
        const digit = digitFromBit(flag)
        mask ^= flag
        chosen.push(digit)
        walk(position + 1, sum + digit)
        chosen.pop()
      }
    }
    walk(0, 0)
    if (!found) return { technique: 'contradiction', cell: null, digit: null, cells }
    for (let index = 0; index < cells.length; index++) {
      const cell = cells[index] ?? 0
      if (values[cell] != null) continue
      const allowed = (masks[cell] ?? 0) & (keep[index] ?? 0)
      if (popcount(allowed) === 1 && popcount(masks[cell] ?? 0) > 1) {
        return { technique: 'arrow', cell, digit: digitFromBit(allowed), cells: cells.slice() }
      }
    }
  }
  return null
}

function thermoForce(puzzle: Puzzle, values: readonly (number | null)[], masks: Uint16Array): Hint | null {
  for (const thermo of puzzle.thermos) {
    const local = masks.slice()
    let moving = true
    while (moving) {
      moving = false
      for (let index = 0; index < thermo.cells.length; index++) {
        const cell = thermo.cells[index] ?? 0
        const minDigit = index + 1
        const maxDigit = puzzle.digits - (thermo.cells.length - 1 - index)
        for (const digit of digitsIn(local[cell] ?? 0)) {
          let legal = digit >= minDigit && digit <= maxDigit
          if (legal && index > 0) legal = digitsIn(local[thermo.cells[index - 1] ?? 0] ?? 0).some((other) => other < digit)
          if (legal && index < thermo.cells.length - 1) {
            legal = digitsIn(local[thermo.cells[index + 1] ?? 0] ?? 0).some((other) => other > digit)
          }
          if (!legal) {
            local[cell] = (local[cell] ?? 0) & ~bit(digit)
            if ((local[cell] ?? 0) === 0) {
              return { technique: 'contradiction', cell: null, digit: null, cells: thermo.cells.slice() }
            }
            moving = true
          }
        }
      }
    }
    for (const cell of thermo.cells) {
      if (values[cell] != null) continue
      if (popcount(local[cell] ?? 0) === 1 && popcount(masks[cell] ?? 0) > 1) {
        return {
          technique: 'thermo',
          cell,
          digit: digitFromBit(local[cell] ?? 0),
          cells: thermo.cells.slice(),
        }
      }
    }
  }
  return null
}
