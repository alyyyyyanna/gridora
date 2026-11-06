import type { Difficulty, GivenBand, VariantKey } from './types.ts'

/**
 * Difficulty is the number of given digits, not a technique grade.
 * The low end of a band is the harder end. Killer bands count digit
 * givens only; every cage still shows its sum.
 */
export const GIVEN_BANDS: Record<VariantKey, Record<Difficulty, GivenBand>> = {
  'classic-6': {
    easy: { min: 20, max: 24 },
    medium: { min: 16, max: 19 },
    hard: { min: 13, max: 15 },
    expert: { min: 11, max: 12 },
    extreme: { min: 9, max: 10 },
  },
  'classic-9': {
    easy: { min: 42, max: 50 },
    medium: { min: 34, max: 41 },
    hard: { min: 29, max: 33 },
    expert: { min: 25, max: 28 },
    extreme: { min: 22, max: 24 },
  },
  'diagonal-9': {
    easy: { min: 36, max: 46 },
    medium: { min: 30, max: 35 },
    hard: { min: 25, max: 29 },
    expert: { min: 21, max: 24 },
    extreme: { min: 17, max: 20 },
  },
  'killer-6': {
    easy: { min: 8, max: 12 },
    medium: { min: 5, max: 7 },
    hard: { min: 3, max: 4 },
    expert: { min: 1, max: 2 },
    extreme: { min: 0, max: 0 },
  },
  'killer-9': {
    easy: { min: 12, max: 18 },
    medium: { min: 7, max: 11 },
    hard: { min: 4, max: 6 },
    expert: { min: 1, max: 3 },
    extreme: { min: 0, max: 0 },
  },
  'arrow-9': {
    easy: { min: 34, max: 44 },
    medium: { min: 28, max: 33 },
    hard: { min: 23, max: 27 },
    expert: { min: 18, max: 22 },
    extreme: { min: 14, max: 17 },
  },
  'thermo-9': {
    easy: { min: 34, max: 44 },
    medium: { min: 28, max: 33 },
    hard: { min: 23, max: 27 },
    expert: { min: 18, max: 22 },
    extreme: { min: 14, max: 17 },
  },
  samurai: {
    easy: { min: 210, max: 250 },
    medium: { min: 175, max: 209 },
    hard: { min: 145, max: 174 },
    expert: { min: 120, max: 144 },
    extreme: { min: 100, max: 119 },
  },
}

export const GENERATE_ATTEMPTS: Record<VariantKey, number> = {
  'classic-6': 40,
  'classic-9': 30,
  'diagonal-9': 30,
  'killer-6': 50,
  'killer-9': 40,
  'arrow-9': 30,
  'thermo-9': 30,
  samurai: 10,
}

export function givenCount(givens: readonly (number | null)[]): number {
  let count = 0
  for (const value of givens) if (value != null) count++
  return count
}

export function inBand(key: VariantKey, difficulty: Difficulty, givens: number): boolean {
  const band = GIVEN_BANDS[key][difficulty]
  return givens >= band.min && givens <= band.max
}
