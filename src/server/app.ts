import { readFile } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import path from 'node:path'
import { AuthError, openAuth, type AuthStore } from '../accounts/service.ts'
import { withGoogle, withHome, withPlay } from './pages.ts'

const COOKIE = 'gridora_session'
const MAX_AGE = 60 * 60 * 24 * 30

const FILES: Record<string, { name: string; type: string }> = {
  '/site.css': { name: 'site.css', type: 'text/css; charset=utf-8' },
  '/favicon.svg': { name: 'favicon.svg', type: 'image/svg+xml' },
  '/grid-tl.svg': { name: 'grid-tl.svg', type: 'image/svg+xml' },
  '/grid-br.svg': { name: 'grid-br.svg', type: 'image/svg+xml' },
}

const PAGES: Record<string, string> = {
  '/': 'index.html',
  '/continue/google': 'google.html',
  '/terms': 'terms.html',
  '/privacy': 'privacy.html',
  '/play': 'play.html',
}

export interface ServerOptions {
  port: number
  host?: string
  dataFile: string
  webRoot: string
}

export interface RunningServer {
  url: string
  close(): Promise<void>
}

export function startServer(options: ServerOptions): Promise<RunningServer> {
  const auth = openAuth(options.dataFile)
  const host = options.host ?? '127.0.0.1'
  const server = createServer((req, res) => {
    void handle(req, res, auth, options.webRoot).catch((error: unknown) => {
      console.error(error)
      if (!res.headersSent) send(res, 500, 'Something went wrong.', 'text/plain; charset=utf-8')
    })
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(options.port, host, () => {
      const address = server.address()
      if (address === null || typeof address === 'string') {
        reject(new Error('Server did not bind a port'))
        return
      }
      resolve({
        url: `http://${host}:${address.port}`,
        close: () =>
          new Promise((done, stop) => {
            server.close((error) => (error ? stop(error) : done()))
          }),
      })
    })
  })
}

async function handle(req: IncomingMessage, res: ServerResponse, auth: AuthStore, webRoot: string): Promise<void> {
  const url = req.url ?? '/'
  const pathname = pathnameOf(url)
  const method = req.method ?? 'GET'

  if (pathname === '/favicon.ico') {
    send(res, 204, '', 'text/plain; charset=utf-8')
    return
  }

  const file = FILES[pathname]
  if (method === 'GET' && file) {
    const body = await readFile(path.join(webRoot, file.name), 'utf8')
    send(res, 200, body, file.type)
    return
  }

  const page = PAGES[pathname]
  if (method === 'GET' && page) {
    let html = await readFile(path.join(webRoot, page), 'utf8')
    const query = queryOf(url)
    if (pathname === '/' ) html = withHome(html, clip(query.get('error')), clip(query.get('email')))
    if (pathname === '/continue/google') html = withGoogle(html, clip(query.get('error')), clip(query.get('email')))
    if (pathname === '/play') {
      const token = readCookie(header(req, 'cookie'), COOKIE)
      const account = token ? await auth.accountForToken(token) : null
      html = withPlay(html, account, clip(query.get('welcome')))
      if (token && !account) {
        sendHtml(res, html, clearCookie())
        return
      }
    }
    sendHtml(res, html)
    return
  }
  if (method === 'GET' && pathname === '/api/auth/me') {
    const token = readCookie(header(req, 'cookie'), COOKIE)
    const account = token ? await auth.accountForToken(token) : null
    if (!account) {
      sendJson(res, 401, { error: 'Sign in required' })
      return
    }
    sendJson(res, 200, { account })
    return
  }

  if (method === 'POST' && pathname === '/api/auth/email') {
    await submitAddress(req, res, auth, 'email')
    return
  }
  if (method === 'POST' && pathname === '/api/auth/google') {
    await submitAddress(req, res, auth, 'google')
    return
  }
  if (method === 'POST' && pathname === '/api/auth/guest') {
    await submitGuest(req, res, auth)
    return
  }
  if (method === 'POST' && pathname === '/api/auth/signout') {
    await submitSignOut(req, res, auth)
    return
  }

  if (method === 'GET') {
    const missing = await readFile(path.join(webRoot, 'missing.html'), 'utf8')
    sendHtml(res, missing, undefined, 404)
    return
  }
  send(res, 405, 'Method not allowed', 'text/plain; charset=utf-8')
}

async function submitAddress(
  req: IncomingMessage,
  res: ServerResponse,
  auth: AuthStore,
  provider: 'email' | 'google',
): Promise<void> {
  const body = await readBody(req)
  const json = wantsJson(req)
  const email = emailFrom(body, json)
  try {
    const result = provider === 'google' ? await auth.signInWithGoogle(email) : await auth.signInWithEmail(email)
    const welcome = result.created ? 'new' : 'back'
    if (json) {
      sendJson(res, 200, { account: result.account, created: result.created }, sessionCookie(result.token))
      return
    }
    redirect(res, `/play?welcome=${welcome}`, sessionCookie(result.token))
  } catch (error) {
    if (!(error instanceof AuthError)) throw error
    if (json) {
      sendJson(res, 400, { error: error.message })
      return
    }
    const page = provider === 'google' ? '/continue/google' : '/'
    redirect(res, withQuery(page, { error: error.message, email }))
  }
}

async function submitGuest(req: IncomingMessage, res: ServerResponse, auth: AuthStore): Promise<void> {
  await readBody(req)
  const result = await auth.playAsGuest()
  if (wantsJson(req)) {
    sendJson(res, 200, { account: result.account, created: true }, sessionCookie(result.token))
    return
  }
  redirect(res, '/play', sessionCookie(result.token))
}

async function submitSignOut(req: IncomingMessage, res: ServerResponse, auth: AuthStore): Promise<void> {
  await readBody(req)
  const token = readCookie(header(req, 'cookie'), COOKIE)
  if (token) await auth.signOut(token)
  if (wantsJson(req)) {
    sendJson(res, 200, { ok: true }, clearCookie())
    return
  }
  redirect(res, '/', clearCookie())
}

function emailFrom(body: string, json: boolean): string {
  if (!json) return new URLSearchParams(body).get('email') ?? ''
  try {
    const parsed: unknown = JSON.parse(body || '{}')
    if (typeof parsed === 'object' && parsed !== null && 'email' in parsed && typeof parsed.email === 'string') {
      return parsed.email
    }
  } catch {
    return ''
  }
  return ''
}

function wantsJson(req: IncomingMessage): boolean {
  const type = header(req, 'content-type') ?? ''
  return type.includes('application/json')
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = []
    let size = 0
    let settled = false
    req.on('data', (chunk) => {
      size += chunk.byteLength
      if (size > 16_384) {
        if (!settled) {
          settled = true
          reject(new AuthError('Request is too large'))
        }
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      settled = true
      resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', (error) => {
      if (settled) return
      settled = true
      reject(error)
    })
  })
}

function pathnameOf(url: string): string {
  const value = url.split('?')[0] || '/'
  if (value.length > 1 && value.endsWith('/')) return value.slice(0, -1)
  return value
}

function queryOf(url: string): URLSearchParams {
  return new URLSearchParams(url.split('?')[1] ?? '')
}

function withQuery(pathname: string, query: Record<string, string>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value)
  }
  const text = params.toString()
  return text ? `${pathname}?${text}` : pathname
}

function clip(value: string | null): string {
  return (value ?? '').slice(0, 180)
}

function header(req: IncomingMessage, name: string): string | undefined {
  const value = req.headers[name]
  if (Array.isArray(value)) return value[0]
  return value
}

function readCookie(headerValue: string | undefined, name: string): string | null {
  if (!headerValue) return null
  for (const part of headerValue.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue
    if (part.slice(0, separator).trim() !== name) continue
    try {
      return decodeURIComponent(part.slice(separator + 1).trim())
    } catch {
      return null
    }
  }
  return null
}

function sessionCookie(token: string): string {
  return `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${MAX_AGE}`
}

function clearCookie(): string {
  return `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
}

function redirect(res: ServerResponse, location: string, cookie?: string): void {
  send(res, 303, '', 'text/plain; charset=utf-8', {
    location,
    ...(cookie ? { 'set-cookie': cookie } : {}),
  })
}

function sendHtml(res: ServerResponse, html: string, cookie?: string, status = 200): void {
  send(res, status, html, 'text/html; charset=utf-8', cookie ? { 'set-cookie': cookie } : undefined)
}

function sendJson(res: ServerResponse, status: number, body: unknown, cookie?: string): void {
  send(res, status, JSON.stringify(body), 'application/json; charset=utf-8', cookie ? { 'set-cookie': cookie } : undefined)
}

function send(
  res: ServerResponse,
  status: number,
  body: string,
  contentType: string,
  extra?: Record<string, string>,
): void {
  res.writeHead(status, {
    'content-type': contentType,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  })
  res.end(body)
}
