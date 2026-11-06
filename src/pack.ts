import { variantKeyFor } from './engine/assemble.ts'
import type { Difficulty, GenerateRequest, VariantId, VariantKey } from './engine/types.ts'

interface SeedBand {
  easy: readonly number[]
  medium: readonly number[]
  hard: readonly number[]
  expert: readonly number[]
  extreme: readonly number[]
}

function band(base: number): SeedBand {
  return {
    easy: [base, base + 100],
    medium: [base + 1, base + 101],
    hard: [base + 2, base + 102],
    expert: [base + 3, base + 103],
    extreme: [base + 4, base + 104],
  }
}

/** Two checked seeds for every variant and difficulty. */
export const PACK_SEEDS: Record<VariantKey, SeedBand> = {
  'classic-6': band(1),
  'classic-9': band(11),
  'diagonal-9': band(21),
  'killer-6': band(31),
  'killer-9': band(41),
  'arrow-9': band(51),
  'thermo-9': band(61),
  samurai: band(71),
}

export interface PackEntry {
  variant: VariantId
  size: 6 | 9
  difficulty: Difficulty
  seed: number
}

const PACK_VARIANTS: readonly { variant: VariantId; size: 6 | 9 }[] = [
  { variant: 'classic', size: 6 },
  { variant: 'classic', size: 9 },
  { variant: 'diagonal', size: 9 },
  { variant: 'killer', size: 6 },
  { variant: 'killer', size: 9 },
  { variant: 'arrow', size: 9 },
  { variant: 'thermo', size: 9 },
  { variant: 'samurai', size: 9 },
]

const PACK_LEVELS: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'extreme']

export function listPack(): PackEntry[] {
  const entries: PackEntry[] = []
  for (const item of PACK_VARIANTS) {
    const key = variantKeyFor(item.variant, item.size)
    for (const difficulty of PACK_LEVELS) {
      for (const seed of PACK_SEEDS[key][difficulty]) {
        entries.push({ variant: item.variant, size: item.size, difficulty, seed })
      }
    }
  }
  return entries
}

export function packRequest(entry: PackEntry): GenerateRequest {
  return {
    variant: entry.variant,
    size: entry.size,
    difficulty: entry.difficulty,
    seed: entry.seed,
  }
}
