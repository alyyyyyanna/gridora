interface ImportMeta {
  dirname: string
}

declare const process: {
  cwd(): string
  env: Record<string, string | undefined>
}

declare const Buffer: {
  concat(list: readonly Uint8Array[]): { toString(encoding: 'utf8'): string }
}

declare class URLSearchParams {
  constructor(init?: string)
  get(name: string): string | null
  set(name: string, value: string): void
  toString(): string
}

interface FetchInit {
  method?: string
  headers?: Record<string, string>
  body?: string
  redirect?: 'follow' | 'manual' | 'error'
}

interface FetchResponse {
  status: number
  text(): Promise<string>
  json(): Promise<unknown>
  headers: { get(name: string): string | null }
}

declare function fetch(input: string, init?: FetchInit): Promise<FetchResponse>

declare module 'node:crypto' {
  export function randomBytes(size: number): { toString(encoding: 'hex'): string }
  export function randomUUID(): string
}

declare module 'node:fs/promises' {
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<void>
  export function readFile(path: string, encoding: 'utf8'): Promise<string>
  export function writeFile(path: string, data: string, encoding: 'utf8'): Promise<void>
  export function rename(from: string, to: string): Promise<void>
  export function rm(path: string, options?: { force?: boolean; recursive?: boolean }): Promise<void>
  export function mkdtemp(prefix: string): Promise<string>
}

declare module 'node:os' {
  export function tmpdir(): string
}

declare module 'node:path' {
  export function dirname(file: string): string
  export function join(...parts: string[]): string
}

declare module 'node:http' {
  export interface IncomingMessage {
    method?: string
    url?: string
    headers: Record<string, string | string[] | undefined>
    on(event: 'data', listener: (chunk: Uint8Array) => void): void
    on(event: 'end', listener: () => void): void
    on(event: 'error', listener: (error: Error) => void): void
    destroy(): void
  }

  export interface ServerResponse {
    headersSent: boolean
    writeHead(status: number, headers?: Record<string, string | number | readonly string[]>): void
    end(body?: string): void
  }

  export interface Server {
    listen(port: number, host: string, callback: () => void): void
    address(): { port: number } | string | null
    close(callback: (error?: Error) => void): void
    once(event: 'error', listener: (error: Error) => void): void
  }

  export function createServer(listener: (req: IncomingMessage, res: ServerResponse) => void): Server
}
