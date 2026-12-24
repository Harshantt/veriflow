import { isModeId, type ModeId, type ThemeId } from '@/types/kyc'

export const MODE_KEY = 'veriflow.mode.v1'

export function readStoredMode(): ModeId | null {
  try {
    const raw = localStorage.getItem(MODE_KEY)
    return raw && isModeId(raw) ? raw : null
  } catch {
    return null
  }
}

export function systemMode(): ModeId {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyAppearance(theme: ThemeId, mode: ModeId) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.mode = mode
  root.classList.toggle('dark', mode === 'dark')
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    /* ignore */
  }
}
