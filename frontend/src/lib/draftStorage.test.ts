import { describe, expect, it } from 'vitest'
import { isMeaningfulDraft } from '@/lib/draftStorage'
import { initialDraft } from '@/state/session'

describe('draft persistence', () => {
  it('ignores a blank first paint', () => {
    expect(isMeaningfulDraft(initialDraft())).toBe(false)
  })

  it('keeps a draft after the user types', () => {
    expect(
      isMeaningfulDraft({
        ...initialDraft(),
        details: { ...initialDraft().details, fullName: 'Asha' },
      }),
    ).toBe(true)
  })
})
