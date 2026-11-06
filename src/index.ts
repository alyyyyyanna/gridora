export { VARIANTS } from './catalog.ts'
export type { VariantInfo } from './catalog.ts'
export { generatePuzzle } from './generate.ts'
export { GIVEN_BANDS, givenCount, inBand } from './engine/difficulty.ts'
export { nextHint } from './engine/hint.ts'
export { cellLabel } from './engine/labels.ts'
export { digitStock, selectionMarks } from './engine/marks.ts'
export { listPack, packRequest, PACK_SEEDS } from './pack.ts'
export { loadSession, saveSession } from './engine/save.ts'
export { applySession, createSession, describeSelection, digitChoices, elapsedMs, isGiven } from './engine/session.ts'
export { dailyRequest, dailySeed, parsePuzzleCode, puzzleCode } from './engine/share.ts'
export { conflictCells, validateComplete } from './engine/validate.ts'
export type { AccountRecord, LeaderboardEntry, PrintJob } from './future/extensions.ts'
export type {
  ArrowClue,
  BoardSnap,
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

export type { DigitStock, SelectionMarks } from './engine/marks.ts'
export type { Hint, HintTechnique } from './engine/hint.ts'
export type { PackEntry } from './pack.ts'

export { DIFFICULTIES } from './engine/types.ts'
