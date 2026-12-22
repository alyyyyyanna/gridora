import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { solveUserPuzzle } from '../src/engine/user-solver.ts'
import { startServer } from '../src/server/app.ts'

const solved = [...'123456456123234561561234345612612345'].map(Number)
const puzzle = solved.map((n, i) => i === 0 || i === 20 ? null : n)

test('solves a classic 6×6 board without changing givens', () => {
  const result = solveUserPuzzle({ variant: 'classic', size: 6, values: puzzle })
  assert.equal(result.status, 'unique')
  assert.deepEqual(result.grid, solved)
})

test('reports conflicting givens and multiple solutions', () => {
  const invalid = solved.slice()
  invalid[0] = invalid[1]!
  assert.equal(solveUserPuzzle({ variant: 'classic', size: 6, values: invalid }).status, 'none')
  assert.equal(solveUserPuzzle({ variant: 'classic', size: 6, values: Array(36).fill(null) }).status, 'multiple')
})

test('enforces killer cages and requires complete cage coverage', () => {
  const clues = solved.map((n, i) => `${n} r${Math.floor(i / 6) + 1}c${i % 6 + 1}`).join('\n')
  assert.deepEqual(solveUserPuzzle({ variant: 'killer', size: 6, values: Array(36).fill(null), clues }).grid, solved)
  assert.throws(() => solveUserPuzzle({ variant: 'killer', size: 6, values: puzzle, clues: '3 r1c1 r1c2' }), /cover every cell/)
})

test('enforces arrows and thermometers', () => {
  const full = Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9), c = i % 9
    return (r * 3 + Math.floor(r / 3) + c) % 9 + 1
  })
  assert.equal(solveUserPuzzle({ variant: 'arrow', size: 9, values: full, clues: 'r1c4 r1c3 r1c2' }).status, 'none')
  assert.equal(solveUserPuzzle({ variant: 'arrow', size: 9, values: full, clues: 'r1c3 r1c2 r1c1' }).status, 'unique')
  assert.equal(solveUserPuzzle({ variant: 'thermo', size: 9, values: full, clues: 'r1c1 r1c2 r1c3' }).status, 'unique')
  assert.equal(solveUserPuzzle({ variant: 'thermo', size: 9, values: full, clues: 'r1c3 r1c2 r1c1' }).status, 'none')
})

test('validates board dimensions and clue coordinates', () => {
  assert.throws(() => solveUserPuzzle({ variant: 'classic', size: 6, values: [] }), /wrong size/)
  assert.throws(() => solveUserPuzzle({ variant: 'thermo', size: 9, values: Array(81).fill(null), clues: 'r1c1 r10c1' }), /coordinates/)
  const values = Array(441).fill(null)
  values[10] = 1
  assert.throws(() => solveUserPuzzle({ variant: 'samurai', size: 9, values }), /valid digits/)
  assert.throws(() => solveUserPuzzle({ variant: 'killer', size: 6, values: Array(36).fill(null), clues: '3 r1c1 r3c3' }), /share an edge/)
})

test('handles large killer cages', () => {
  const full = Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9), c = i % 9
    return (r * 3 + Math.floor(r / 3) + c) % 9 + 1
  })
  const clues = Array.from({ length: 9 }, (_, r) => '45 ' +
    Array.from({ length: 9 }, (_, c) => `r${r + 1}c${c + 1}`).join(' ')).join('\n')
  assert.equal(solveUserPuzzle({ variant: 'killer', size: 9, values: full, clues }).status, 'unique')
})

test('serves the solver and accepts direct and forwarded solve requests', async () => {
  const server = await startServer({ port: 0, webRoot: path.join(import.meta.dirname, '../web') })
  try {
    assert.equal((await fetch(server.url + '/solver')).status, 200)
    for (const route of ['/api/solve', '/api?path=api/solve']) {
      const response = await fetch(server.url + route, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ variant: 'classic', size: 6, values: puzzle }),
      })
      assert.equal(response.status, 200)
      assert.deepEqual((await response.json() as { grid: number[] }).grid, solved)
    }
    const config = JSON.parse(await readFile(path.join(import.meta.dirname, '../vercel.json'), 'utf8')) as {
      rewrites: { source: string; destination: string }[]
    }
    assert.ok(config.rewrites.some((rule) => rule.source === '/api/solve' && rule.destination === '/api?path=api/solve'))
  } finally {
    await server.close()
  }
})
