import { describe, expect, it } from 'vitest'
import { filterCountries } from '@/config/countries'

describe('filterCountries', () => {
  it('matches a prefix case-insensitively', () => {
    expect(filterCountries('ind')).toEqual(['India', 'Indonesia'])
  })

  it('returns the full list when the query is blank', () => {
    expect(filterCountries('').length).toBeGreaterThan(10)
  })
})
