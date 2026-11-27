import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { AuthError, openAuth } from '../src/accounts/service.ts'
import { startServer } from '../src/server/app.ts'

test('email sign-up resumes the same account', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gridora-auth-'))
  try {
    const auth = openAuth(path.join(dir, 'auth.json'))
    const first = await auth.signInWithEmail(' Ada@Example.com ')
    const again = await auth.signInWithEmail('ada@example.com')
    assert.equal(first.created, true)
    assert.equal(again.created, false)
    assert.equal(again.account.id, first.account.id)
    assert.equal(again.account.email, 'ada@example.com')
    assert.equal(again.account.displayName, 'Ada')

    const named = await auth.signInWithEmail('ada.lovelace@domain.com')
    assert.equal(named.account.displayName, 'Ada Lovelace')

    const google = await auth.signInWithGoogle('ada@example.com')
    assert.equal(google.created, false)
    assert.equal(google.account.id, first.account.id)

    const found = await auth.accountForToken(first.token)
    assert.equal(found?.id, first.account.id)
    await auth.signOut(first.token)
    assert.equal(await auth.accountForToken(first.token), null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('guest session has no email', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gridora-auth-'))
  try {
    const auth = openAuth(path.join(dir, 'auth.json'))
    const guest = await auth.playAsGuest()
    assert.equal(guest.account.provider, 'guest')
    assert.equal(guest.account.email, null)
    assert.equal(guest.account.displayName, 'Guest')
    try {
      await auth.signInWithEmail('not-an-email')
      assert.ok(false, 'invalid email should fail')
    } catch (error) {
      assert.ok(error instanceof AuthError)
      assert.equal(error.message, 'Enter a valid email address.')
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('home page serves the puzzle types and a classic board', async () => {
  const running = await startServer({
    port: 0,
    webRoot: path.join(import.meta.dirname, '../web'),
  })
  try {
    const home = await fetch(running.url + '/')
    const html = await home.text()
    assert.equal(home.status, 200)
    assert.ok(html.includes('href="/classic"'))
    assert.ok(html.includes('href="/diagonal"'))
    assert.ok(html.includes('href="/killer"'))
    assert.ok(html.includes('href="/samurai"'))
    assert.ok(html.includes('href="/arrow"'))
    assert.ok(html.includes('href="/thermo"'))
    assert.ok(!html.includes('Sign In'))
    assert.ok(!html.includes('href="/settings"'))
    assert.ok(!html.includes('Sign up with email'))

    const classic = await fetch(running.url + '/classic')
    assert.equal(classic.status, 200)
    assert.ok((await classic.text()).includes('id="view"'))

    const gone = await fetch(running.url + '/api/auth/email', { method: 'POST' })
    assert.equal(gone.status, 405)

    const made = await fetch(running.url + '/api/puzzle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ variant: 'classic', size: 6, difficulty: 'easy' }),
    })
    assert.equal(made.status, 200)
    const puzzle = (await made.json()) as { variant: string; digits: number; givens: unknown[] }
    assert.equal(puzzle.variant, 'classic')
    assert.equal(puzzle.digits, 6)
    assert.equal(puzzle.givens.length, 36)
  } finally {
    await running.close()
  }
})
