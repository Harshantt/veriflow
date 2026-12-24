import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'

const upstream = process.env.FASTAPI_URL?.replace(/\/$/, '') || 'http://127.0.0.1:3848'

async function healthy(): Promise<boolean> {
  try {
    const response = await fetch(`${upstream}/api/health`, { cache: 'no-store' })
    return response.ok
  } catch {
    return false
  }
}

function apiDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'pyapi'),
    path.resolve(process.cwd(), '..', 'backend'),
  ]
  return candidates.find((dir) => existsSync(path.join(dir, 'main.py'))) ?? null
}

export async function ensureApi() {
  if (await healthy()) return
  const dir = apiDir()
  if (!dir) return
  const child = spawn('python3', ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '3848'], {
    cwd: dir,
    env: process.env,
    stdio: 'ignore',
    detached: true,
  })
  child.unref()
  for (let i = 0; i < 20; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    if (await healthy()) return
  }
}
