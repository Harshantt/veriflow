import { ensureApi } from '@/server/ensureApi'

const upstream = process.env.FASTAPI_URL?.replace(/\/$/, '') || 'http://127.0.0.1:3848'

async function proxy(request: Request, path: string[]) {
  await ensureApi()
  const incoming = new URL(request.url)
  const target = `${upstream}/api/${path.join('/')}${incoming.search}`
  const headers = new Headers()
  for (const name of ['accept', 'content-type', 'cookie', 'origin', 'sec-fetch-site']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  const method = request.method.toUpperCase()
  const body = method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer()
  let response: Response
  try {
    response = await fetch(target, { method, headers, body, redirect: 'manual' })
  } catch {
    return Response.json({ error: 'api_unavailable', detail: 'api_unavailable' }, { status: 502 })
  }
  const out = new Headers({ 'cache-control': 'private, no-store' })
  const contentType = response.headers.get('content-type')
  if (contentType) out.set('content-type', contentType)
  const cookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : []
  for (const cookie of cookies) out.append('set-cookie', cookie)
  return new Response(response.body, { status: response.status, headers: out })
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return proxy(request, path)
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return proxy(request, path)
}
