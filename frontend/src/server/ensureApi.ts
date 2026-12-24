import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'

const upstream = process.env.FASTAPI_URL?.replace(/\/$/, '') || 'http://127.0.0.1:3848'

let starting: Promise<void> | undefined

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

function run(command: string, args: string[], cwd: string): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: process.env, stdio: 'ignore' })
    child.on('error', () => resolve(1))
    child.on('exit', (code) => resolve(code ?? 1))
  })
}

async function packagesReady(cwd: string): Promise<boolean> {
  const code = await run('python3', ['-c', 'import fastapi, uvicorn, psycopg, bcrypt'], cwd)
  return code === 0
}

async function startApi() {
  if (await healthy()) return
  const dir = apiDir()
  if (!dir) return
  if (!(await packagesReady(dir))) {
    const installed = await run('python3', ['-m', 'pip', 'install', '-r', 'requirements.txt'], dir)
    if (installed !== 0 || !(await packagesReady(dir))) return
  }
  const child = spawn('python3', ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '3848'], {
    cwd: dir,
    env: process.env,
    stdio: 'ignore',
    detached: true,
  })
  child.unref()
  for (let i = 0; i < 40; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    if (await healthy()) return
  }
}

export async function ensureApi() {
  starting ??= startApi().finally(() => {
    starting = undefined
  })
  await starting
}
