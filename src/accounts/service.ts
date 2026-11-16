import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

export type AccountProvider = 'email' | 'google' | 'guest'

export interface Account {
  id: string
  email: string | null
  displayName: string
  provider: AccountProvider
  createdAt: string
}

interface Session {
  token: string
  accountId: string
  expiresAt: string
}

interface Database {
  accounts: Account[]
  sessions: Session[]
}

export interface AuthResult {
  account: Account
  token: string
  created: boolean
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

export interface AuthStore {
  signInWithEmail(email: string): Promise<AuthResult>
  signInWithGoogle(email: string): Promise<AuthResult>
  playAsGuest(): Promise<AuthResult>
  accountForToken(token: string): Promise<Account | null>
  signOut(token: string): Promise<void>
}

export function openAuth(file: string): AuthStore {
  let chain: Promise<void> = Promise.resolve()

  function update<T>(work: (db: Database) => T): Promise<T> {
    const run = chain.then(async () => {
      const db = await readDb(file)
      prune(db, Date.now())
      const result = work(db)
      await writeDb(file, db)
      return result
    })
    chain = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  return {
    signInWithEmail(email: string) {
      return signInWithAddress(update, email, 'email')
    },
    signInWithGoogle(email: string) {
      return signInWithAddress(update, email, 'google')
    },
    playAsGuest() {
      return update((db) => {
        const account: Account = {
          id: randomUUID(),
          email: null,
          displayName: 'Guest',
          provider: 'guest',
          createdAt: new Date().toISOString(),
        }
        db.accounts.push(account)
        return { account, token: addSession(db, account.id), created: true }
      })
    },
    accountForToken(token: string) {
      return update((db) => findAccount(db, token))
    },
    signOut(token: string) {
      return update((db) => {
        db.sessions = db.sessions.filter((session) => session.token !== token)
      })
    },
  }
}

function signInWithAddress(
  update: <T>(work: (db: Database) => T) => Promise<T>,
  email: string,
  provider: 'email' | 'google',
): Promise<AuthResult> {
  const normalized = normalizeEmail(email)
  return update((db) => {
    let account = db.accounts.find((item) => item.email === normalized)
    let created = false
    if (!account) {
      account = {
        id: randomUUID(),
        email: normalized,
        displayName: displayNameFrom(normalized),
        provider,
        createdAt: new Date().toISOString(),
      }
      db.accounts.push(account)
      created = true
    }
    return { account, token: addSession(db, account.id), created }
  })
}

export function normalizeEmail(email: string): string {
  const trimmed = email.trim().toLowerCase()
  if (!trimmed) throw new AuthError('Enter an email address.')
  if (trimmed.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new AuthError('Enter a valid email address.')
  }
  return trimmed
}

function displayNameFrom(email: string): string {
  const local = email.split('@')[0] ?? ''
  const words = local
    .replace(/[._+-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 4)
  if (words.length === 0) return 'Player'
  const name = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  return name.slice(0, 40)
}

function addSession(db: Database, accountId: string): string {
  const token = randomBytes(32).toString('hex')
  db.sessions.push({
    token,
    accountId,
    expiresAt: new Date(Date.now() + THIRTY_DAYS_MS).toISOString(),
  })
  return token
}

function findAccount(db: Database, token: string): Account | null {
  const session = db.sessions.find((item) => item.token === token)
  if (!session) return null
  return db.accounts.find((item) => item.id === session.accountId) ?? null
}

function prune(db: Database, now: number): void {
  db.sessions = db.sessions.filter((session) => Date.parse(session.expiresAt) > now)
}

async function readDb(file: string): Promise<Database> {
  try {
    return parseDb(await readFile(file, 'utf8'))
  } catch (error) {
    if (isNotFound(error)) return { accounts: [], sessions: [] }
    throw error
  }
}

async function writeDb(file: string, db: Database): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  await writeFile(tmp, JSON.stringify(db, null, 2), 'utf8')
  try {
    await rename(tmp, file)
  } catch (error) {
    const code = isRecord(error) && typeof error.code === 'string' ? error.code : ''
    if (code !== 'EEXIST' && code !== 'EPERM') throw error
    await rm(file, { force: true })
    await rename(tmp, file)
  }
}

function parseDb(raw: string): Database {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('Account file is not valid JSON')
  }
  if (!isRecord(value) || !Array.isArray(value.accounts) || !Array.isArray(value.sessions)) {
    throw new Error('Account file is not valid')
  }
  return {
    accounts: value.accounts.filter(isAccount),
    sessions: value.sessions.filter(isSession),
  }
}

function isAccount(value: unknown): value is Account {
  if (!isRecord(value)) return false
  const provider = value.provider
  return (
    typeof value.id === 'string' &&
    (value.email === null || typeof value.email === 'string') &&
    typeof value.displayName === 'string' &&
    (provider === 'email' || provider === 'google' || provider === 'guest') &&
    typeof value.createdAt === 'string'
  )
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value)) return false
  return typeof value.token === 'string' && typeof value.accountId === 'string' && typeof value.expiresAt === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNotFound(error: unknown): boolean {
  return isRecord(error) && error.code === 'ENOENT'
}
