import type { Puzzle } from './types.ts'

export function sealPuzzle(puzzle: Omit<Puzzle, 'id'>): Puzzle {
  return {
    ...puzzle,
    id: `${puzzle.variantKey}-${puzzle.difficulty}-${(puzzle.seed >>> 0).toString(16)}`,
  }
}

export function variantKeyFor(variant: Puzzle['variant'], size: 6 | 9): Puzzle['variantKey'] {
  switch (variant) {
    case 'classic':
      return size === 6 ? 'classic-6' : 'classic-9'
    case 'killer':
      return size === 6 ? 'killer-6' : 'killer-9'
    case 'diagonal':
      return 'diagonal-9'
    case 'arrow':
      return 'arrow-9'
    case 'thermo':
      return 'thermo-9'
    case 'samurai':
      return 'samurai'
  }
}
