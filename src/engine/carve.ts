import { GIVEN_BANDS } from './difficulty.ts'
import type { Rng } from './rng.ts'
import { prepare, uniqueCompletion, type Prepared } from './solver.ts'
import type { ArrowClue, Cage, Difficulty, House, ThermoClue, VariantKey } from './types.ts'

export function carveDigits(args: {
  solution: readonly number[]
  variantKey: VariantKey
  difficulty: Difficulty
  digits: number
  covers: readonly House[]
  cages?: readonly Cage[]
  arrows?: readonly ArrowClue[]
  thermos?: readonly ThermoClue[]
  rng: Rng
}): (number | null)[] | null {
  const prep: Prepared = prepare({
    cellCount: args.solution.length,
    digits: args.digits,
    covers: args.covers,
    cages: args.cages,
    arrows: args.arrows,
    thermos: args.thermos,
  })
  const band = GIVEN_BANDS[args.variantKey][args.difficulty]
  const givens: (number | null)[] = args.solution.slice()
  let count = givens.length
  for (const index of args.rng.shuffle(givens.map((_, cell) => cell))) {
    if (count <= band.min) break
    const saved = givens[index]
    givens[index] = null
    const verdict = uniqueCompletion(prep, givens)
    if (verdict === 'unique') count--
    else givens[index] = saved ?? null
  }
  if (count > band.max || count < band.min) return null
  return givens
}
