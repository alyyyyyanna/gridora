/**
 * Seams for later product work. The puzzle and session objects are plain data
 * so these can wrap them without changing the rules engine.
 * These types are reserved for external account, leaderboard, and print integrations.
 */
export interface AccountRecord {
  id: string
  displayName: string
}

export interface LeaderboardEntry {
  accountId: string
  puzzleId: string
  elapsedMs: number
  mistakes: number
}

export interface PrintJob {
  puzzleId: string
  includeSolution: boolean
}
