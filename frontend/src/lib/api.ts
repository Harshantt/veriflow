import { circuitStatus, noteFailure, noteSuccess } from '@/lib/circuit'
import { classifyFetchError } from '@/lib/errors'
import type { NetworkProfile, SessionDraft, VerifyResult } from '@/types/kyc'

const DEFAULT_TIMEOUT_MS = 12_000

export type VerifyPayload = {
  flow: SessionDraft['flow']
  details: Record<string, string>
  documentImage: string
  selfieImage: string
  documentBytes: number
  selfieBytes: number
  attemptKey: string
}

export type AuthUser = { email: string }

let inflight: Promise<VerifyResult> | null = null

export async function fetchMe(): Promise<AuthUser | null> {
  const response = await fetch('/api/auth/me', { credentials: 'same-origin' })
  if (!response.ok) throw new Error('auth_unavailable')
  const data: unknown = await response.json()
  if (!data || typeof data !== 'object' || !('email' in data) || typeof data.email !== 'string') {
    return null
  }
  return { email: data.email }
}

export async function registerAccount(email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  return postAuth('/api/auth/register', email, password)
}

export async function loginAccount(email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  return postAuth('/api/auth/login', email, password)
}

export async function logoutAccount(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
}

async function postAuth(
  path: string,
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const data: unknown = await response.json().catch(() => null)
  if (response.ok) return { ok: true }
  const error =
    data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : 'invalid'
  return { ok: false, error }
}

export async function verifySession(
  payload: VerifyPayload,
  profile: NetworkProfile = 'fast',
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<VerifyResult> {
  if (inflight) return inflight
  inflight = runVerify(payload, profile, timeoutMs).finally(() => {
    inflight = null
  })
  return inflight
}

async function runVerify(
  payload: VerifyPayload,
  profile: NetworkProfile,
  timeoutMs: number,
): Promise<VerifyResult> {
  const started = Date.now()
  if (circuitStatus() === 'open') {
    return {
      ok: false,
      error: 'circuit_open',
      code: 'circuit',
      retryable: true,
      source: 'api',
    }
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`/api/verify?simulate=${profile}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    const data: unknown = await response.json().catch(() => null)
    if (response.status === 401) {
      return { ok: false, error: 'unauthorized', code: 'http', retryable: false, source: 'api' }
    }
    if (!response.ok) {
      noteFailure()
      const message =
        data && typeof data === 'object' && 'detail' in data
          ? String((data as { detail: unknown }).detail)
          : `http_${response.status}`
      return {
        ok: false,
        error: message,
        code: 'http',
        retryable: response.status >= 500 || response.status === 429,
        source: 'api',
      }
    }
    if (!data || typeof data !== 'object' || !('session_id' in data)) {
      noteFailure()
      return { ok: false, error: 'bad_payload', code: 'payload', retryable: true, source: 'api' }
    }
    noteSuccess()
    const body = data as { session_id: string; risk_band?: 'low' | 'medium' }
    return {
      ok: true,
      sessionId: body.session_id,
      latencyMs: Date.now() - started,
      source: 'api',
      riskBand: body.risk_band === 'medium' ? 'medium' : 'low',
    }
  } catch (error) {
    const code = classifyFetchError(error)
    if (code === 'timeout') noteFailure()
    return {
      ok: false,
      error: code === 'timeout' ? 'timeout' : 'offline',
      code: code === 'timeout' ? 'timeout' : 'offline',
      retryable: true,
      source: 'api',
    }
  } finally {
    window.clearTimeout(timer)
  }
}

export type ApplicationSummary = {
  id: string
  flow: 'kyc' | 'kyb'
  status: string
  reference: string
  riskBand: string
  createdAt: string
  title: string
}

export type ApplicationRecord = ApplicationSummary & {
  details: Record<string, string>
  documentImage: string | null
  selfieImage: string | null
}

export async function listApplications(): Promise<ApplicationSummary[]> {
  const response = await fetch('/api/applications', { credentials: 'same-origin' })
  if (!response.ok) return []
  const data: unknown = await response.json()
  if (!data || typeof data !== 'object' || !('applications' in data) || !Array.isArray(data.applications)) {
    return []
  }
  return data.applications as ApplicationSummary[]
}

export async function getApplication(id: string): Promise<ApplicationRecord | null> {
  const response = await fetch(`/api/applications/${encodeURIComponent(id)}`, { credentials: 'same-origin' })
  if (!response.ok) return null
  const data: unknown = await response.json()
  if (!data || typeof data !== 'object' || !('application' in data)) return null
  return (data as { application: ApplicationRecord }).application
}
