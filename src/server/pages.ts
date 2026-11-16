import type { Account } from '../accounts/service.ts'

export function withHome(html: string, error: string, email: string): string {
  return withFields(html, error, email)
}

export function withGoogle(html: string, error: string, email: string): string {
  return withFields(html, error, email)
}

export function withPlay(html: string, account: Account | null, welcome: string): string {
  return html.replace(/<!--session-->[\s\S]*?<!--\/session-->/, `<!--session-->${sessionMarkup(account, welcome)}<!--/session-->`)
}

function withFields(html: string, error: string, email: string): string {
  const attrs = ['id="email"', 'name="email"']
  if (email) attrs.push(`value="${escapeHtml(email)}"`)
  if (error) attrs.push('aria-invalid="true"', 'aria-describedby="form-error"')
  const alert = error ? `<p class="error" id="form-error" role="alert">${escapeHtml(error)}</p>` : ''
  return html
    .replace('id="email" name="email"', attrs.join(' '))
    .replace('<p class="error" id="form-error" role="alert"></p>', alert)
}

function sessionMarkup(account: Account | null, welcome: string): string {
  if (!account) {
    return `<h1>Play</h1>
        <p class="note">Play without an account, or create one to store your progress.</p>
        <div class="actions">
          <form method="post" action="/api/auth/guest">
            <button class="btn btn-guest" type="submit">Play without signing up</button>
          </form>
          <a class="btn btn-primary" href="/">Create an account</a>
        </div>`
  }

  if (account.provider === 'guest') {
    return `<h1>Playing without an account</h1>
        <p class="note">This session stays in this browser until you sign out. Nothing is stored under an email.</p>
        <p class="quiet">The puzzle board is not on this page yet.</p>
        <div class="actions">
          <a class="btn btn-primary" href="/">Create an account</a>
          <form method="post" action="/api/auth/signout">
            <button class="btn btn-quiet" type="submit">Back to sign in</button>
          </form>
        </div>`
  }

  const status = welcome === 'new' ? '<p class="note">Account created.</p>' : welcome === 'back' ? '<p class="note">Welcome back.</p>' : ''
  const via = account.provider === 'google' ? 'Google' : 'email'
  return `${status}
        <h1>You're signed in</h1>
        <p class="note">Signed in as ${escapeHtml(account.displayName)} with ${via}.</p>
        <p class="quiet">${escapeHtml(account.email ?? '')}</p>
        <p class="quiet">Saved on this computer. The puzzle board comes later.</p>
        <div class="actions">
          <form method="post" action="/api/auth/signout">
            <button class="btn btn-quiet" type="submit">Sign out</button>
          </form>
        </div>`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
