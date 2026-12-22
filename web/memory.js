const KEY = 'gridora-v1'
const MOVE_LIMIT = 4000

const SCORE_BASE = {
  easy: 1000,
  medium: 2200,
  hard: 3800,
  expert: 5600,
  extreme: 8000,
}

export function loadMemory() {
  const blank = emptyMemory()
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!saved || typeof saved !== 'object') return blank
    return {
      ...blank,
      ...saved,
      settings: { ...blank.settings, ...(saved.settings ?? {}) },
      choices: { ...blank.choices, ...(saved.choices ?? {}) },
      scores: saved.scores ?? {},
      moves: Array.isArray(saved.moves) ? saved.moves : [],
      saved: saved.saved ?? {},
    }
  } catch {
    return blank
  }
}

export function saveMemory(memory) {
  const copy = { ...memory, moves: memory.moves.slice(-MOVE_LIMIT) }
  try {
    localStorage.setItem(KEY, JSON.stringify(copy))
  } catch {
    copy.moves = copy.moves.slice(-200)
    try {
      localStorage.setItem(KEY, JSON.stringify(copy))
    } catch {
      return false
    }
  }
  memory.moves = copy.moves
  return true
}

export function emptyProgress(memory) {
  memory.scores = {}
  memory.moves = []
  memory.saved = {}
}

export function scoreFor(game, timerOn) {
  const base = SCORE_BASE[game.difficulty] ?? 1000
  const timeCut = timerOn ? Math.floor(game.elapsedMs / 1000) * 8 : 0
  return Math.max(0, base - timeCut - game.mistakes * 120 - game.hintsUsed * 180)
}

export function recordResult(memory, game, won, timerOn) {
  const entry = {
    id: Date.now(),
    at: Date.now(),
    score: won ? scoreFor(game, timerOn) : 0,
    elapsedMs: game.elapsedMs,
    mistakes: game.mistakes,
    hints: game.hintsUsed,
    won,
  }
  const bucket = memory.scores[game.key] ?? { best: 0, games: [] }
  bucket.games.unshift(entry)
  bucket.games = bucket.games.slice(0, 30)
  if (won) bucket.best = Math.max(bucket.best, entry.score)
  memory.scores[game.key] = bucket
  game.resultId = entry.id
  game.recorded = true
  return entry
}

export function forgetResult(memory, key, resultId) {
  const bucket = memory.scores[key]
  if (!bucket) return
  bucket.games = bucket.games.filter((game) => game.id !== resultId)
  bucket.best = bucket.games.reduce((best, game) => (game.won ? Math.max(best, game.score) : best), 0)
}

export function logMove(memory, game, kind, cell, digit) {
  memory.moves.push({
    at: Date.now(),
    key: game?.key ?? '',
    puzzleId: game?.puzzle?.id ?? '',
    kind,
    cell,
    digit,
  })
  if (memory.moves.length > MOVE_LIMIT) memory.moves.splice(0, memory.moves.length - MOVE_LIMIT)
}

function emptyMemory() {
  return {
    theme: 'light',
    color: 'blue',
    settings: {
      sound: false,
      timer: true,
      mistakeLimit: true,
      highlightHouses: true,
      highlightSame: true,
      showRemaining: true,
    },
    choices: {},
    scores: {},
    moves: [],
    saved: {},
  }
}
