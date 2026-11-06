export { VARIANTS } from './catalog.ts'
export type { VariantInfo } from './catalog.ts'
export { generatePuzzle } from './generate.ts'
export { GIVEN_BANDS, givenCount, inBand } from './engine/difficulty.ts'
export { cellLabel } from './engine/labels.ts'
export { applySession, createSession, describeSelection, digitChoices, elapsedMs, isGiven } from './engine/session.ts'
export { conflictCells, validateComplete } from './engine/validate.ts'
export type { AccountRecord, LeaderboardEntry, PrintJob } from './future/extensions.ts'
export type {
  ArrowClue,
  Cage,
  CellInfo,
  Difficulty,
  GenerateRequest,
  GridFrame,
  House,
  InputMode,
  MoveDirection,
  Puzzle,
  RuleReport,
  SessionAction,
  SessionState,
  SessionStatus,
  ThermoClue,
  VariantId,
  VariantKey,
} from './engine/types.ts'

export { DIFFICULTIES } from './engine/types.ts'
