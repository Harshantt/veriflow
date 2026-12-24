import { describe, expect, it } from 'vitest'
import { initialDraft, sessionReducer } from '@/state/session'

describe('session reducer', () => {
  it('clears details when the flow changes', () => {
    const filled = sessionReducer(initialDraft(), {
      type: 'setDetails',
      details: { fullName: 'Asha' },
    })
    const next = sessionReducer(filled, { type: 'setFlow', flow: 'kyb' })
    expect(next.flow).toBe('kyb')
    expect(next.details.fullName).toBeUndefined()
    expect(next.details.businessName).toBe('')
    expect(next.step).toBe('details')
  })

  it('stores document vs selfie by discriminant', () => {
    const frame = {
      kind: 'selfie' as const,
      mime: 'image/jpeg' as const,
      bytes: 12,
      width: 8,
      height: 8,
      dataUrl: 'data:image/jpeg;base64,xx',
      source: 'file' as const,
      capturedAt: '2026-01-01T00:00:00.000Z',
    }
    const next = sessionReducer(initialDraft(), { type: 'setCapture', frame })
    expect(next.selfie?.bytes).toBe(12)
    expect(next.document).toBeUndefined()
  })

  it('refuses skipping capture', () => {
    const filled = sessionReducer(initialDraft(), {
      type: 'setDetails',
      details: {
        fullName: 'Asha',
        email: 'a@b.co',
        phone: '9876543210',
        nationality: 'IN',
        docType: 'passport',
        address: 'x',
      },
    })
    const next = sessionReducer(filled, { type: 'setStep', step: 'review' })
    expect(next.step).toBe('details')
  })
})
