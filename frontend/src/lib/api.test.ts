import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifySession } from '@/lib/api'
import { resetCircuit } from '@/lib/circuit'

const payload = {
  flow: 'kyc' as const,
  details: { fullName: 'Asha' },
  documentImage: 'data:image/jpeg;base64,xx',
  selfieImage: 'data:image/jpeg;base64,yy',
  documentBytes: 100,
  selfieBytes: 100,
  attemptKey: 'attempt-key-1',
}

describe('verifySession', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    resetCircuit()
  })

  it('maps a 503 to a retryable failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ detail: 'invalid' }), { status: 503 })),
    )
    const result = await verifySession(payload, 'fail_once')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.retryable).toBe(true)
      expect(result.error).toBe('invalid')
    }
  })

  it('returns a failure when the API is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )
    const result = await verifySession({ ...payload, flow: 'kyb', details: {}, attemptKey: 'attempt-key-2' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('offline')
      expect(result.retryable).toBe(true)
    }
  })
})
