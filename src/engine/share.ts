import { variantKeyFor } from './assemble.ts'
import type { Difficulty, GenerateRequest, Puzzle, VariantId, VariantKey } from './types.ts'

const VARIANTS: readonly VariantId[] = ['classic', 'diagonal', 'killer', 'samurai', 'arrow', 'thermo']
const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'extreme']

/** Stable text for a share link. The same code always rebuilds the same puzzle. */
export function puzzleCode(puzzle: Puzzle): string {
  const size = puzzle.variant === 'classic' || puzzle.variant === 'killer' ? puzzle.digits : 9
  return `gridora:${puzzle.variant}:${size}:${puzzle.difficulty}:${puzzle.seed}`
}

export function parsePuzzleCode(code: string): GenerateRequest {
  const parts = code.split(':')
  if (parts.length !== 5 || parts[0] !== 'gridora') throw new Error('Unrecognized puzzle code')
  const variant = parts[1]
  const size = Number(parts[2])
  const difficulty = parts[3]
  const seed = Number(parts[4])
  if (!isVariant(variant) || (size !== 6 && size !== 9) || !isDifficulty(difficulty)) {
    throw new Error('Unrecognized puzzle code')
  }
  if (!Number.isInteger(seed) || seed < 0) throw new Error('Unrecognized puzzle code')
  if ((variant === 'classic' || variant === 'killer') && size !== 6 && size !== 9) {
    throw new Error('Unrecognized puzzle code')
  }
  if (variant !== 'classic' && variant !== 'killer' && size !== 9) {
    throw new Error('Unrecognized puzzle code')
  }
  return {
    variant,
    size,
    difficulty,
    seed,
  }
}

/** Same calendar day in UTC, same variant, and same difficulty share one seed. */
export function dailySeed(variantKey: VariantKey, difficulty: Difficulty, date: Date): number {
  const day = date.toISOString().slice(0, 10)
  const text = `${variantKey}:${difficulty}:${day}`
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function dailyRequest(
  variant: VariantId,
  size: 6 | 9 | undefined,
  difficulty: Difficulty,
  date: Date,
): GenerateRequest {
  const resolved = variant === 'classic' || variant === 'killer' ? size : 9
  if (resolved !== 6 && resolved !== 9) throw new Error(`${variant} needs a size`)
  const key = variantKeyFor(variant, resolved)
  return { variant, size: resolved, difficulty, seed: dailySeed(key, difficulty, date) }
}

function isVariant(value: string | undefined): value is VariantId {
  return VARIANTS.includes(value as VariantId)
}

function isDifficulty(value: string | undefined): value is Difficulty {
  return DIFFICULTIES.includes(value as Difficulty)
}
