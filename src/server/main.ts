import path from 'node:path'
import { startServer } from './app.ts'

const port = portFrom(process.env.PORT)
const running = await startServer({
  port,
  dataFile: path.join(process.cwd(), 'data', 'auth.json'),
  webRoot: path.join(import.meta.dirname, '../../web'),
})

console.log(`Gridora sign-in at ${running.url}`)

function portFrom(value: string | undefined): number {
  const parsed = Number(value ?? 4173)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) return 4173
  return parsed
}
