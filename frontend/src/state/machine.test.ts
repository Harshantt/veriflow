import { describe, expect, it } from 'vitest'
import { canTransition } from '@/state/machine'
import { initialDraft } from '@/state/session'

describe('onboarding state machine', () => {
  it('blocks capture until required fields exist', () => {
    const result = canTransition(initialDraft(), 'capture')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('incomplete_details')
  })

  it('blocks skipping capture', () => {
    const filled = {
      ...initialDraft(),
      details: { fullName: 'Asha', email: 'a@b.co', phone: '9876543210', nationality: 'IN', docType: 'passport', address: 'x' },
    }
    const result = canTransition(filled, 'review')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('skip_ahead')
  })

  it('blocks capture until a document photo exists', () => {
    const filled = {
      ...initialDraft(),
      details: {
        fullName: 'Asha',
        email: 'a@b.co',
        phone: '9876543210',
        nationality: 'India',
        docType: 'passport',
        address: 'x',
      },
    }
    const result = canTransition(filled, 'capture')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('missing_document')
  })

  it('allows back navigation without guards', () => {
    const onReview = { ...initialDraft(), step: 'review' as const }
    expect(canTransition(onReview, 'details').ok).toBe(true)
  })
})
