import { describe, expect, it } from 'vitest'
import { WORKFLOWS } from '@/config/workflows'
import { buildDetailsSchema, sampleDetails } from '@/lib/kycSchema'

describe('dynamic KYC/KYB schema', () => {
  it('accepts a complete KYC sample', () => {
    const parsed = buildDetailsSchema(WORKFLOWS.kyc.fields, 'en').parse(sampleDetails('kyc'))
    expect(parsed.fullName).toBe('Asha Rao')
    expect(parsed.nationality).toBe('India')
  })

  it('rejects a short phone number', () => {
    const result = buildDetailsSchema(WORKFLOWS.kyc.fields, 'en').safeParse({
      ...sampleDetails('kyc'),
      phone: '123',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an unknown KYB role', () => {
    const result = buildDetailsSchema(WORKFLOWS.kyb.fields, 'hi').safeParse({
      ...sampleDetails('kyb'),
      role: 'intern',
    })
    expect(result.success).toBe(false)
  })
})
