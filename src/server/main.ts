import path from 'node:path'
import { startServer } from './app.ts'

const port = portFrom(process.env.PORT)
const running = await startServer({
  port,
  webRoot: path.join(import.meta.dirname, '../../web'),
})

console.log(`Gridora at ${running.url}`)

function portFrom(value: string | undefined): number {
  const parsed = Number(value ?? 4173)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) return 4173
  return parsed
}
