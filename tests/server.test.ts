import assert from 'node:assert/strict'
import path from 'node:path'
import { test } from 'node:test'
import { startServer } from '../src/server/app.ts'
import type { Puzzle } from '../src/engine/types.ts'

test('home and puzzle routes serve the current game and retired auth routes are unavailable', async () => {
  const running = await startServer({ port: 0, webRoot: path.join(import.meta.dirname, '../web') })
  try {
    const home = await fetch(running.url + '/')
    const html = await home.text()
    assert.equal(home.status, 200)
    for (const variant of ['classic', 'diagonal', 'killer', 'samurai', 'arrow', 'thermo']) {
      assert.ok(html.includes('href="/' + variant + '"'))
      assert.equal((await fetch(running.url + '/' + variant)).status, 200)
    }
    assert.equal((await fetch(running.url + '/api/auth/email', { method: 'POST' })).status, 405)
    assert.equal((await fetch(running.url + '/google.html')).status, 404)
    const made = await fetch(running.url + '/api/puzzle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ variant: 'classic', size: 6, difficulty: 'easy' }),
    })
    assert.equal(made.status, 200)
    const puzzle = await made.json() as Puzzle
    assert.equal(puzzle.variant, 'classic')
    assert.equal(puzzle.digits, 6)
    assert.equal(puzzle.givens.length, 36)
    const hint = await fetch(running.url + '/api/hint', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ puzzle: { ...puzzle, houses: [{ cells: [99999] }] }, values: puzzle.givens }),
    })
    assert.equal(hint.status, 200)
    const invalid = await fetch(running.url + '/api/hint', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ puzzle: { ...puzzle, cages: [{ cells: Array(100).fill(0), sum: 1 }] }, values: puzzle.givens }),
    })
    assert.equal(invalid.status, 400)
    const badSize = await fetch(running.url + '/api/puzzle', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ variant: 'classic', size: 100, difficulty: 'easy' }),
    })
    assert.equal(badSize.status, 400)
  } finally {
    await running.close()
  }
})
