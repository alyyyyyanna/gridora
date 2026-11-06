import { GENERATE_ATTEMPTS } from './engine/difficulty.ts'
import { variantKeyFor } from './engine/assemble.ts'
import { randomSeed, rngFrom } from './engine/rng.ts'
import { arrowSize, tryArrow } from './puzzles/arrow.ts'
import { classicSize, tryClassic } from './puzzles/classic.ts'
import { diagonalSize, tryDiagonal } from './puzzles/diagonal.ts'
import { killerSize, tryKiller } from './puzzles/killer.ts'
import { samuraiSize, trySamurai } from './puzzles/samurai.ts'
import { thermoSize, tryThermo } from './puzzles/thermo.ts'
import type { GenerateRequest, Puzzle } from './engine/types.ts'

/**
 * Build a finished grid that obeys the variant, then remove digits until the
 * difficulty band is reached and exactly one solution remains.
 */
export function generatePuzzle(request: GenerateRequest): Puzzle {
  const seed = request.seed ?? randomSeed()
  const rng = rngFrom(seed)
  const size = sizeFor(request)
  const key = variantKeyFor(request.variant, size)
  const attempts = GENERATE_ATTEMPTS[key]
  for (let attempt = 0; attempt < attempts; attempt++) {
    const puzzle = attemptOnce(request.variant, size, request.difficulty, rng, seed)
    if (puzzle) return puzzle
  }
  throw new Error(`Could not build a unique ${key} ${request.difficulty} puzzle after ${attempts} attempts`)
}

function sizeFor(request: GenerateRequest): 6 | 9 {
  switch (request.variant) {
    case 'classic':
      return classicSize(request.size)
    case 'killer':
      return killerSize(request.size)
    case 'diagonal':
      return diagonalSize(request.size)
    case 'arrow':
      return arrowSize(request.size)
    case 'thermo':
      return thermoSize(request.size)
    case 'samurai':
      return samuraiSize(request.size)
  }
}

function attemptOnce(
  variant: GenerateRequest['variant'],
  size: 6 | 9,
  difficulty: GenerateRequest['difficulty'],
  rng: ReturnType<typeof rngFrom>,
  seed: number,
): Puzzle | null {
  switch (variant) {
    case 'classic':
      return tryClassic(size, difficulty, rng, seed)
    case 'diagonal':
      return tryDiagonal(difficulty, rng, seed)
    case 'killer':
      return tryKiller(size, difficulty, rng, seed)
    case 'samurai':
      return trySamurai(difficulty, rng, seed)
    case 'arrow':
      return tryArrow(difficulty, rng, seed)
    case 'thermo':
      return tryThermo(difficulty, rng, seed)
  }
}
