export const SESSION_COOKIE = 'veriflow_session'
export const SESSION_DAYS = 7

export function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  return Response.json(data, {
    status,
    headers: { 'cache-control': 'private, no-store', ...headers },
  })
}

export function refuseCrossSiteWrite(request: Request): Response | null {
  const site = request.headers.get('sec-fetch-site')
  if (site !== null) {
    if (site === 'same-origin' || site === 'none') return null
    return json({ error: 'forbidden' }, 403)
  }
  const origin = request.headers.get('origin')
  if (!origin || origin === 'null') return json({ error: 'forbidden' }, 403)
  return null
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(length) && length > maxBytes) {
    throw new Error('payload_too_large')
  }
  const text = await request.text()
  if (text.length > maxBytes) throw new Error('payload_too_large')
  if (!text) return null
  return JSON.parse(text) as unknown
}
