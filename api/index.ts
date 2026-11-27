import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { handleRequest } from '../src/server/app.ts'

const webRoot = path.join(process.cwd(), 'web')

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return handleRequest(req, res, webRoot)
}
