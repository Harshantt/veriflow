export type FailureCode = 'timeout' | 'offline' | 'http' | 'payload' | 'circuit'

export function classifyFetchError(error: unknown): FailureCode {
  if (error instanceof DOMException && error.name === 'AbortError') return 'timeout'
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline'
  return 'offline'
}

export function backoffMs(attempt: number) {
  return Math.min(2000, 350 * 2 ** attempt)
}
