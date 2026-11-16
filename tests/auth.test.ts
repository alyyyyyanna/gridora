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

test('sign-in pages and account routes work', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gridora-auth-'))
  const running = await startServer({
    port: 0,
    dataFile: path.join(dir, 'auth.json'),
    webRoot: path.join(import.meta.dirname, '../web'),
  })
  try {
    const home = await fetch(running.url + '/')
    const html = await home.text()
    assert.equal(home.status, 200)
    assert.ok(html.includes('Sign up with email'))
    assert.ok(html.includes('Play without signing up'))
    assert.ok(html.includes('Continue with'))
    assert.ok(html.includes('href="/continue/google"'))
    assert.ok(html.includes('Terms of Service'))
    assert.ok(html.includes('Privacy Policy'))
    assert.ok(html.includes('for="email"'))
    assert.ok(html.includes('action="/api/auth/guest"'))

    assert.ok(html.includes('>5</span>'))
    assert.ok(html.includes('>1</span>'))
    assert.ok(html.includes('>8</span>'))
    assert.ok(html.includes('>9</span>'))
    assert.ok(html.includes('aria-hidden="true"'))

    const bad = await fetch(running.url + '/api/auth/email', {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'email=nope',
    })
    assert.equal(bad.status, 303)
    const errorUrl = new URLSearchParams((bad.headers.get('location') ?? '').split('?')[1] ?? '')
    assert.equal(errorUrl.get('error'), 'Enter a valid email address.')

    const sneaky = await fetch(running.url + '/api/auth/email', {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'email=' + encodeURIComponent('"><script>'),
    })
    const echoed = await fetch(running.url + (sneaky.headers.get('location') ?? '/'))
    const echoedHtml = await echoed.text()
    assert.ok(!echoedHtml.includes('<script>'))
    assert.ok(echoedHtml.includes('&quot;&gt;&lt;script&gt;'))

    const created = await fetch(running.url + '/api/auth/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'player@domain.com' }),
    })
    assert.equal(created.status, 200)
    const cookie = created.headers.get('set-cookie') ?? ''
    assert.ok(cookie.includes('gridora_session='))
    const me = await fetch(running.url + '/api/auth/me', { headers: { cookie: cookie.split(';')[0] ?? '' } })
    const meBody = (await me.json()) as { account: { email: string } }
    assert.equal(me.status, 200)
    assert.equal(meBody.account.email, 'player@domain.com')

    const play = await fetch(running.url + '/play?welcome=new', { headers: { cookie: cookie.split(';')[0] ?? '' } })
    const playHtml = await play.text()
    assert.ok(playHtml.includes("You're signed in"))
    assert.ok(playHtml.includes('player@domain.com'))
    assert.ok(playHtml.includes('Account created.'))
    assert.ok(playHtml.includes('Sign out'))

    const guest = await fetch(running.url + '/api/auth/guest', {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: '',
    })
    assert.equal(guest.status, 303)
    assert.equal(guest.headers.get('location'), '/play')
    const guestCookie = (guest.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
    const guestPlay = await fetch(running.url + '/play', { headers: { cookie: guestCookie } })
    const guestHtml = await guestPlay.text()
    assert.ok(guestHtml.includes('Playing without an account'))
    assert.ok(guestHtml.includes('Back to sign in'))

    const terms = await fetch(running.url + '/terms')
    assert.ok((await terms.text()).includes('Terms of Service'))
    const privacy = await fetch(running.url + '/privacy')
    assert.ok((await privacy.text()).includes('data/auth.json'))
  } finally {
    await running.close()
    await rm(dir, { recursive: true, force: true })
  }
})
