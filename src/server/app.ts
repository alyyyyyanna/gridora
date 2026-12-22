import { readFile, stat } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import path from 'node:path'
import { hintFromRequest, puzzleFromRequest, readJson, sendJson } from './api.ts'
import { solveUserPuzzle } from '../engine/user-solver.ts'

const PAGES = new Set([
  '/',
  '/classic',
  '/diagonal',
  '/killer',
  '/samurai',
  '/solver',
  '/arrow',
  '/thermo',
  '/settings',
  '/help',
  '/how-to-play',
  '/about',
])

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

export interface ServerOptions {
  port: number
  host?: string
  webRoot: string
}

export interface RunningServer {
  url: string
  close(): Promise<void>
}

export function startServer(options: ServerOptions): Promise<RunningServer> {
  const host = options.host ?? '127.0.0.1'
  const server = createServer((req, res) => {
    void handleRequest(req, res, options.webRoot).catch((error: unknown) => {
      console.error(error)
      if (!res.headersSent) sendText(res, 500, 'Something went wrong.')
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

export async function handleRequest(req: IncomingMessage, res: ServerResponse, webRoot: string): Promise<void> {
  const method = req.method ?? 'GET'
  const pathname = requestPath(req.url ?? '/')

  if (method === 'POST' && pathname === '/api/puzzle') {
    try {
      sendJson(res, 200, puzzleFromRequest(await readJson(req)))
    } catch (error) {
      sendJson(res, 400, { error: messageOf(error) })
    }
    return
  }

  if (method === 'POST' && pathname === '/api/hint') {
    try {
      sendJson(res, 200, { hint: hintFromRequest(await readJson(req)) })
    } catch (error) {
      sendJson(res, 400, { error: messageOf(error) })
    }
    return
  }

  if (method === 'POST' && pathname === '/api/solve') {
    try {
      sendJson(res, 200, solveUserPuzzle(await readJson(req)))
    } catch (error) {
      sendJson(res, 400, { error: messageOf(error) })
    }
    return
  }

  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method not allowed')
    return
  }

  if (pathname === '/favicon.ico') {
    await sendFile(res, webRoot, 'favicon.svg', method)
    return
  }

  const fileName = pathname.slice(1)
  if (fileName && /^[A-Za-z0-9._-]+$/.test(fileName)) {
    const full = path.join(webRoot, fileName)
    if (await isFile(full) && TYPES[path.extname(fileName)]) {
      await sendFile(res, webRoot, fileName, method)
      return
    }
  }

  if (pathname === '/') {
    await sendFile(res, webRoot, 'landing.html', method)
    return
  }

  if (PAGES.has(pathname)) {
    await sendFile(res, webRoot, 'index.html', method)
    return
  }

  await sendFile(res, webRoot, 'missing.html', method, 404)
}

function requestPath(url: string): string {
  const parsed = new URL(url, 'http://127.0.0.1')
  if (parsed.pathname === '/api' || parsed.pathname === '/api/') {
    const forwarded = parsed.searchParams.get('path')
    if (forwarded) return normalize('/' + forwarded)
  }
  return normalize(parsed.pathname)
}

function normalize(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1)
  return pathname || '/'
}

async function isFile(full: string): Promise<boolean> {
  try {
    return (await stat(full)).isFile()
  } catch {
    return false
  }
}

async function sendFile(res: ServerResponse, webRoot: string, name: string, method: string, status = 200): Promise<void> {
  const body = await readFile(path.join(webRoot, name))
  const type = name.endsWith('.html') ? 'text/html; charset=utf-8' : TYPES[path.extname(name)] ?? 'application/octet-stream'
  res.writeHead(status, {
    'content-type': type,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(method === 'HEAD' ? undefined : body)
}

function sendText(res: ServerResponse, status: number, body: string): void {
  res.writeHead(status, {
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong.'
}
