export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert', 'extreme'] as const

export type Difficulty = (typeof DIFFICULTIES)[number]

export type VariantId = 'classic' | 'diagonal' | 'killer' | 'samurai' | 'arrow' | 'thermo'

export type VariantKey =
  | 'classic-6'
  | 'classic-9'
  | 'diagonal-9'
  | 'killer-6'
  | 'killer-9'
  | 'arrow-9'
  | 'thermo-9'
  | 'samurai'

export interface GivenBand {
  min: number
  max: number
}

/** A house that must contain each digit from 1 to N exactly once. */
export interface House {
  id: string
  cells: number[]
}

/** Killer cage. Digits inside are distinct and add up to `sum`. */
export interface Cage {
  id: string
  cells: number[]
  sum: number
}

/**
 * Arrow clue. The bulb is not part of the sum.
 * Digits along the shaft may repeat when the houses allow it.
 */
export interface ArrowClue {
  id: string
  bulb: number
  shaft: number[]
}

/** Thermometer. `cells[0]` is the bulb. Values strictly increase toward the tip. */
export interface ThermoClue {
  id: string
  cells: number[]
}

export interface GridFrame {
  id: string
  originRow: number
  originCol: number
  size: number
}

export interface CellInfo {
  row: number
  col: number
  /** Logical grids that own this cell. Samurai overlaps list two. */
  grids: string[]
}

export interface Puzzle {
  id: string
  variant: VariantId
  variantKey: VariantKey
  difficulty: Difficulty
  seed: number
  digits: number
  rows: number
  cols: number
  boxRows: number
  boxCols: number
  frames: GridFrame[]
  cells: CellInfo[]
  /** `null` marks a hole in the samurai figure. */
  indexAt: (number | null)[][]
  givens: (number | null)[]
  solution: number[]
  houses: House[]
  cages: Cage[]
  arrows: ArrowClue[]
  thermos: ThermoClue[]
}

export interface GenerateRequest {
  variant: VariantId
  difficulty: Difficulty
  /** Required for Classic and Killer. Other variants are 9×9 only. */
  size?: 6 | 9
  seed?: number
}

export type SessionStatus = 'playing' | 'won' | 'lost'

export type InputMode = 'digit' | 'pencil'

export type MoveDirection = 'up' | 'down' | 'left' | 'right'

/** Board snapshot for undo. Mistakes and the timer are not stored here. */
export interface BoardSnap {
  values: (number | null)[]
  pencils: number[][]
  selected: number | null
}

export interface SessionState {
  puzzle: Puzzle
  values: (number | null)[]
  /** Pencil marks per cell, always sorted ascending. */
  pencils: number[][]
  mistakes: number
  /** `null` means the counter never ends the puzzle. */
  mistakeLimit: number | null
  mode: InputMode
  selected: number | null
  status: SessionStatus
  paused: boolean
  accumulatedMs: number
  /** Clock time when the current running stretch started. `null` if stopped. */
  runAnchorMs: number | null
  past: BoardSnap[]
  future: BoardSnap[]
}

export type SessionAction =
  | { type: 'select'; index: number }
  | { type: 'move'; direction: MoveDirection }
  | { type: 'input'; digit: number }
  | { type: 'digit'; digit: number }
  | { type: 'pencil'; digit: number }
  | { type: 'delete' }
  | { type: 'mode'; mode: InputMode }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'undo' }
  | { type: 'redo' }

export interface RuleReport {
  ok: boolean
  violations: string[]
}
