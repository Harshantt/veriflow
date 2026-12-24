import { describe, expect, it } from 'vitest'
import { parseEmbedConfig, writeEmbedQuery } from '@/config/workflows'

describe('embed query parser', () => {
  it('reads flow, theme, lang, and embed flag', () => {
    const config = parseEmbedConfig('?embed=true&flow=kyb&theme=emerald&lang=hi')
    expect(config).toEqual({
      embed: true,
      debug: false,
      flow: 'kyb',
      theme: 'emerald',
      lang: 'hi',
      mode: 'light',
    })
  })

  it('falls back on unknown values', () => {
    const config = parseEmbedConfig('?flow=zzz&theme=pink&lang=fr')
    expect(config.flow).toBe('kyc')
    expect(config.theme).toBe('indigo')
    expect(config.lang).toBe('en')
  })

  it('round-trips query writing', () => {
    const query = writeEmbedQuery({ embed: true, flow: 'kyc', theme: 'amber', lang: 'en', mode: 'dark' })
    expect(parseEmbedConfig(query).theme).toBe('amber')
    expect(parseEmbedConfig(query).mode).toBe('dark')
  })
})
