import { ARROW_RULES } from './puzzles/arrow.ts'
import { CLASSIC_RULES } from './puzzles/classic.ts'
import { DIAGONAL_RULES } from './puzzles/diagonal.ts'
import { KILLER_RULES } from './puzzles/killer.ts'
import { SAMURAI_RULES } from './puzzles/samurai.ts'
import { THERMO_RULES } from './puzzles/thermo.ts'
import type { VariantId } from './engine/types.ts'

export interface VariantInfo {
  id: VariantId
  name: string
  sizes: readonly (6 | 9)[]
  rules: string
}

export const VARIANTS: readonly VariantInfo[] = [
  { id: 'classic', name: 'Classic', sizes: [6, 9], rules: CLASSIC_RULES },
  { id: 'diagonal', name: 'Diagonal', sizes: [9], rules: DIAGONAL_RULES },
  { id: 'killer', name: 'Killer', sizes: [6, 9], rules: KILLER_RULES },
  { id: 'samurai', name: 'Samurai', sizes: [9], rules: SAMURAI_RULES },
  { id: 'arrow', name: 'Arrow', sizes: [9], rules: ARROW_RULES },
  { id: 'thermo', name: 'Thermo', sizes: [9], rules: THERMO_RULES },
]
