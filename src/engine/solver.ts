import type { ArrowClue, Cage, House, ThermoClue } from './types.ts'
import type { Rng } from './rng.ts'
import { bit, digitFromBit, digitsIn, maskThrough, popcount } from './masks.ts'

export const SOLVER_NODE_BUDGET = 250_000

export interface Prepared {
  cellCount: number
  digits: number
  covers: House[]
  peers: number[][]
  cages: Cage[]
  arrows: ArrowClue[]
  thermos: ThermoClue[]
}

interface State {
  cand: Uint16Array
  value: Int8Array
}

interface Budget {
  nodes: number
  maxNodes: number
  exhausted: boolean
  solutionLimit: number
  found: number
  solved: Int8Array | null
}

type Step = 'ok' | 'changed' | 'fail'

export interface CountResult {
  solutions: number
  exhausted: boolean
}

/** Find a completion and check whether a second one exists within the search budget. */
export function solveInput(
  prep: Prepared,
  assignment: readonly (number | null)[],
  maxNodes = 12_000,
): { solution: number[] | null; status: 'unique' | 'multiple' | 'none' | 'unknown' } {
  const budget: Budget = {
    nodes: 0, maxNodes, exhausted: false, solutionLimit: 2, found: 0, solved: null,
  }
  search(initialState(prep, assignment), prep, budget, null)
  return {
    solution: budget.solved == null ? null : Array.from(budget.solved),
    status: budget.found > 1 ? 'multiple' : budget.exhausted ? 'unknown' : budget.found ? 'unique' : 'none',
  }
}

export function prepare(args: {
  cellCount: number
  digits: number
  covers: readonly House[]
  cages?: readonly Cage[]
  arrows?: readonly ArrowClue[]
  thermos?: readonly ThermoClue[]
}): Prepared {
  const cages = [...(args.cages ?? [])]
  const arrows = [...(args.arrows ?? [])]
  const thermos = [...(args.thermos ?? [])]
  const groups: House[] = [...args.covers]
  for (const cage of cages) groups.push({ id: cage.id, cells: cage.cells })
  for (const thermo of thermos) groups.push({ id: thermo.id, cells: thermo.cells })
  return {
    cellCount: args.cellCount,
    digits: args.digits,
    covers: [...args.covers],
    peers: buildPeers(args.cellCount, groups),
    cages,
    arrows,
    thermos,
  }
}

export function countSolutions(
  prep: Prepared,
  assignment: readonly (number | null)[],
  solutionLimit = 2,
  maxNodes = SOLVER_NODE_BUDGET,
): CountResult {
  const budget: Budget = {
    nodes: 0,
    maxNodes,
    exhausted: false,
    solutionLimit,
    found: 0,
    solved: null,
  }
  search(initialState(prep, assignment), prep, budget, null)
  return { solutions: budget.found, exhausted: budget.exhausted && budget.found < solutionLimit }
}

export function uniqueCompletion(
  prep: Prepared,
  assignment: readonly (number | null)[],
  maxNodes = SOLVER_NODE_BUDGET,
): 'unique' | 'many' | 'none' | 'unknown' {
  const result = countSolutions(prep, assignment, 2, maxNodes)
  if (result.solutions > 1) return 'many'
  if (result.exhausted) return 'unknown'
  if (result.solutions === 1) return 'unique'
  return 'none'
}

/** Fill every cell. `locked` digits stay put. Returns null when the partial grid cannot be finished. */
export function completeGrid(
  prep: Prepared,
  rng: Rng,
  locked: readonly (number | null)[] | null,
  maxNodes = SOLVER_NODE_BUDGET,
): number[] | null {
  const assignment = locked ?? Array<number | null>(prep.cellCount).fill(null)
  const budget: Budget = {
    nodes: 0,
    maxNodes,
    exhausted: false,
    solutionLimit: 1,
    found: 0,
    solved: null,
  }
  search(initialState(prep, assignment), prep, budget, rng)
  if (budget.found !== 1 || budget.solved == null) return null
  return Array.from(budget.solved)
}

function buildPeers(cellCount: number, groups: readonly House[]): number[][] {
  const sets = Array.from({ length: cellCount }, () => new Set<number>())
  for (const group of groups) {
    for (const left of group.cells) {
      for (const right of group.cells) {
        if (left !== right) sets[left]?.add(right)
      }
    }
  }
  return sets.map((set) => [...set])
}

function initialState(prep: Prepared, assignment: readonly (number | null)[]): State {
  const cand = new Uint16Array(prep.cellCount)
  const value = new Int8Array(prep.cellCount)
  const full = maskThrough(prep.digits)
  for (let index = 0; index < prep.cellCount; index++) {
    const given = assignment[index]
    cand[index] = given == null ? full : bit(given)
  }
  return { cand, value }
}

function cloneState(state: State): State {
  return { cand: state.cand.slice(), value: state.value.slice() }
}

function search(state: State, prep: Prepared, budget: Budget, rng: Rng | null): void {
  if (budget.found >= budget.solutionLimit || budget.exhausted) return
  if (!propagate(state, prep)) return
  const cell = selectCell(state, rng)
  if (cell < 0) {
    budget.found++
    if (budget.solved == null) budget.solved = state.value.slice()
    return
  }
  budget.nodes++
  if (budget.nodes > budget.maxNodes) {
    budget.exhausted = true
    return
  }
  for (const digit of candidateOrder(state.cand[cell] ?? 0, rng)) {
    const next = cloneState(state)
    next.cand[cell] = bit(digit)
    search(next, prep, budget, rng)
    if (budget.found >= budget.solutionLimit || budget.exhausted) return
  }
}

function selectCell(state: State, rng: Rng | null): number {
  let best = 99
  const tied: number[] = []
  for (let index = 0; index < state.value.length; index++) {
    if (state.value[index] !== 0) continue
    const count = popcount(state.cand[index] ?? 0)
    if (count < best) {
      best = count
      tied.length = 0
      tied.push(index)
    } else if (count === best) {
      tied.push(index)
    }
  }
  if (tied.length === 0) return -1
  if (!rng || tied.length === 1) return tied[0] ?? -1
  return tied[rng.int(tied.length)] ?? -1
}

function candidateOrder(mask: number, rng: Rng | null): number[] {
  const digits = digitsIn(mask)
  return rng ? rng.shuffle(digits) : digits
}

function propagate(state: State, prep: Prepared): boolean {
  const queue: number[] = []
  const queued = new Uint8Array(prep.cellCount)

  function enqueue(cell: number): void {
    if (queued[cell]) return
    if (state.value[cell] !== 0) return
    if (popcount(state.cand[cell] ?? 0) !== 1) return
    queued[cell] = 1
    queue.push(cell)
  }

  function eliminate(cell: number, digit: number): boolean {
    const flag = bit(digit)
    const current = state.cand[cell] ?? 0
    if ((current & flag) === 0) return true
    const placed = state.value[cell] ?? 0
    if (placed === digit) return false
    const next = current & ~flag
    state.cand[cell] = next
    if (next === 0) return false
    if (placed !== 0) return (next & bit(placed)) !== 0
    enqueue(cell)
    return true
  }

  function placeQueued(): boolean {
    while (queue.length > 0) {
      const cell = queue.pop() as number
      queued[cell] = 0
      if ((state.value[cell] ?? 0) !== 0) continue
      const mask = state.cand[cell] ?? 0
      if (mask === 0) return false
      if (popcount(mask) !== 1) continue
      const digit = digitFromBit(mask)
      state.value[cell] = digit
      for (const peer of prep.peers[cell] ?? []) {
        if (!eliminate(peer, digit)) return false
      }
    }
    return true
  }

  function applyHiddenSingles(): Step {
    let changed = false
    for (const house of prep.covers) {
      for (let digit = 1; digit <= prep.digits; digit++) {
        const flag = bit(digit)
        let spot = -1
        let count = 0
        for (const cell of house.cells) {
          if ((state.cand[cell] ?? 0) & flag) {
            count++
            spot = cell
            if (count > 1) break
          }
        }
        if (count === 0) return 'fail'
        if (count === 1 && spot >= 0 && state.value[spot] === 0 && state.cand[spot] !== flag) {
          const extras = (state.cand[spot] ?? 0) & ~flag
          for (const extra of digitsIn(extras)) {
            if (!eliminate(spot, extra)) return 'fail'
          }
          changed = true
        }
      }
    }
    return changed ? 'changed' : 'ok'
  }

  function applyNakedPairs(): Step {
    let changed = false
    for (const house of prep.covers) {
      const cells = house.cells
      for (let left = 0; left < cells.length; left++) {
        const a = cells[left] as number
        if ((state.value[a] ?? 0) !== 0) continue
        const mask = state.cand[a] ?? 0
        if (popcount(mask) !== 2) continue
        for (let right = left + 1; right < cells.length; right++) {
          const b = cells[right] as number
          if (state.cand[b] !== mask || (state.value[b] ?? 0) !== 0) continue
          for (const cell of cells) {
            if (cell === a || cell === b) continue
            for (const digit of digitsIn(mask)) {
              const before = state.cand[cell] ?? 0
              if (!eliminate(cell, digit)) return 'fail'
              if (state.cand[cell] !== before) changed = true
            }
          }
        }
      }
    }
    return changed ? 'changed' : 'ok'
  }

  function applyExtras(): Step {
    let changed = false
    for (const cage of prep.cages) {
      const step = applyCage(cage)
      if (step === 'fail') return 'fail'
      if (step === 'changed') changed = true
    }
    for (const arrow of prep.arrows) {
      const step = applyArrow(arrow)
      if (step === 'fail') return 'fail'
      if (step === 'changed') changed = true
    }
    for (const thermo of prep.thermos) {
      const step = applyThermo(thermo)
      if (step === 'fail') return 'fail'
      if (step === 'changed') changed = true
    }
    return changed ? 'changed' : 'ok'
  }

  function applyCage(cage: Cage): Step {
    if (cage.cells.length === 0) return 'fail'
    let allPlaced = true
    let placedSum = 0
    for (const cell of cage.cells) {
      const value = state.value[cell] ?? 0
      if (value === 0) {
        allPlaced = false
        break
      }
      placedSum += value
    }
    if (allPlaced) return placedSum === cage.sum ? 'ok' : 'fail'

    const keep = new Uint16Array(cage.cells.length)
    // A used-digit mask determines both the position and the sum. Cache
    // feasibility so large cages do not enumerate every permutation.
    const memo = new Map<number, boolean>()
    const canFinish = (position: number, sum: number, used: number): boolean => {
      if (sum > cage.sum) return false
      if (position === cage.cells.length) return sum === cage.sum
      const cached = memo.get(used)
      if (cached !== undefined) return cached
      let mask = (state.cand[cage.cells[position] as number] ?? 0) & ~used
      while (mask) {
        const flag = mask & -mask
        mask ^= flag
        if (canFinish(position + 1, sum + digitFromBit(flag), used | flag)) {
          memo.set(used, true)
          return true
        }
      }
      memo.set(used, false)
      return false
    }
    if (!canFinish(0, 0, 0)) return 'fail'
    const visited = new Set<number>()
    const collect = (position: number, sum: number, used: number): void => {
      if (position === cage.cells.length || visited.has(used)) return
      visited.add(used)
      let mask = (state.cand[cage.cells[position] as number] ?? 0) & ~used
      while (mask) {
        const flag = mask & -mask
        mask ^= flag
        const nextSum = sum + digitFromBit(flag)
        if (!canFinish(position + 1, nextSum, used | flag)) continue
        keep[position] = (keep[position] ?? 0) | flag
        collect(position + 1, nextSum, used | flag)
      }
    }
    collect(0, 0, 0)
    let changed = false
    for (let index = 0; index < cage.cells.length; index++) {
      const cell = cage.cells[index] as number
      const allowed = keep[index] ?? 0
      for (const digit of digitsIn((state.cand[cell] ?? 0) & ~allowed)) {
        if (!eliminate(cell, digit)) return 'fail'
        changed = true
      }
    }
    return changed ? 'changed' : 'ok'
  }

  function applyArrow(arrow: ArrowClue): Step {
    if (arrow.shaft.length === 0) return 'fail'
    const bulbValue = state.value[arrow.bulb] ?? 0
    let shaftSum = 0
    let shaftPlaced = true
    for (const cell of arrow.shaft) {
      const value = state.value[cell] ?? 0
      if (value === 0) {
        shaftPlaced = false
        break
      }
      shaftSum += value
    }
    if (shaftPlaced && bulbValue !== 0) return shaftSum === bulbValue ? 'ok' : 'fail'

    const keepShaft = arrow.shaft.map(() => 0)
    let keepBulb = 0
    let found = false
    const chosen: number[] = []
    const walk = (position: number, sum: number): void => {
      if (sum > prep.digits) return
      if (position === arrow.shaft.length) {
        const flag = bit(sum)
        if (sum < 1 || sum > prep.digits) return
        if (((state.cand[arrow.bulb] ?? 0) & flag) === 0) return
        found = true
        keepBulb |= flag
        for (let index = 0; index < chosen.length; index++) {
          keepShaft[index] = (keepShaft[index] ?? 0) | bit(chosen[index] as number)
        }
        return
      }
      let mask = state.cand[arrow.shaft[position] as number] ?? 0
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
    if (!found) return 'fail'
    let changed = false
    for (const digit of digitsIn((state.cand[arrow.bulb] ?? 0) & ~keepBulb)) {
      if (!eliminate(arrow.bulb, digit)) return 'fail'
      changed = true
    }
    for (let index = 0; index < arrow.shaft.length; index++) {
      const cell = arrow.shaft[index] as number
      for (const digit of digitsIn((state.cand[cell] ?? 0) & ~(keepShaft[index] ?? 0))) {
        if (!eliminate(cell, digit)) return 'fail'
        changed = true
      }
    }
    return changed ? 'changed' : 'ok'
  }

  function applyThermo(thermo: ThermoClue): Step {
    const cells = thermo.cells
    if (cells.length < 2) return 'fail'
    let changed = false
    let moving = true
    while (moving) {
      moving = false
      for (let index = 0; index < cells.length; index++) {
        const cell = cells[index] as number
        const minDigit = index + 1
        const maxDigit = prep.digits - (cells.length - 1 - index)
        for (const digit of digitsIn(state.cand[cell] ?? 0)) {
          let legal = digit >= minDigit && digit <= maxDigit
          if (legal && index > 0) legal = hasBelow(state.cand[cells[index - 1] as number] ?? 0, digit)
          if (legal && index < cells.length - 1) {
            legal = hasAbove(state.cand[cells[index + 1] as number] ?? 0, digit)
          }
          if (!legal) {
            if (!eliminate(cell, digit)) return 'fail'
            changed = true
            moving = true
          }
        }
      }
    }
    return changed ? 'changed' : 'ok'
  }

  for (let index = 0; index < prep.cellCount; index++) {
    if ((state.cand[index] ?? 0) === 0) return false
    enqueue(index)
  }

  for (let guard = 0; guard < 20000; guard++) {
    if (!placeQueued()) return false
    const hidden = applyHiddenSingles()
    if (hidden === 'fail') return false
    if (queue.length > 0) continue
    const naked = applyNakedPairs()
    if (naked === 'fail') return false
    if (queue.length > 0) continue
    const extra = prep.cages.length + prep.arrows.length + prep.thermos.length === 0 ? 'ok' : applyExtras()
    if (extra === 'fail') return false
    if (queue.length > 0) continue
    if (hidden === 'ok' && naked === 'ok' && extra === 'ok') return true
  }
  return false
}

function hasBelow(mask: number, digit: number): boolean {
  for (const candidate of digitsIn(mask)) if (candidate < digit) return true
  return false
}

function hasAbove(mask: number, digit: number): boolean {
  for (const candidate of digitsIn(mask)) if (candidate > digit) return true
  return false
}
