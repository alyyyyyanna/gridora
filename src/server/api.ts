import type { IncomingMessage, ServerResponse } from 'node:http'
import { nextHint } from '../engine/hint.ts'
import { generatePuzzle } from '../generate.ts'
import { DIFFICULTIES, type Difficulty, type Puzzle, type VariantId } from '../engine/types.ts'

const VARIANTS: readonly VariantId[] = ['classic', 'diagonal', 'killer', 'samurai', 'arrow', 'thermo']

export async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const block = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += block.byteLength
    if (size > 1_500_000) throw new Error('Request is too large')
    chunks.push(block)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (!text) return {}
  return JSON.parse(text) as unknown
}

export function puzzleFromRequest(body: unknown): Puzzle {
  const record = recordOf(body)
  const variant = record.variant
  if (!isVariant(variant)) throw new Error('Choose a puzzle type')
  const difficulty = difficultyOf(record.difficulty)
  if (!difficulty) throw new Error('Choose a difficulty')
  const size = sizeOf(record.size)
  return generatePuzzle({ variant, difficulty, size })
}

export function hintFromRequest(body: unknown) {
  const record = recordOf(body)
  const puzzle = record.puzzle
  const values = record.values
  if (!puzzle || typeof puzzle !== 'object' || !Array.isArray(values)) {
    throw new Error('Hint needs the current board')
  }
  return nextHint(puzzle as Puzzle, values as (number | null)[])
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(payload)
}

function recordOf(body: unknown): Record<string, unknown> {
  if (typeof body === 'object' && body !== null) return body as Record<string, unknown>
  return {}
}

function isVariant(value: unknown): value is VariantId {
  return typeof value === 'string' && VARIANTS.includes(value as VariantId)
}

function difficultyOf(value: unknown): Difficulty | null {
  if (value === 'evil') return 'extreme'
  if (typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value)) return value as Difficulty
  return null
}

function sizeOf(value: unknown): 6 | 9 | undefined {
  if (value === 6 || value === 9) return value
  return undefined
}
