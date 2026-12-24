const TRIP_AFTER = 3
const COOLDOWN_MS = 12_000

let failures = 0
let openedAt = 0

export function circuitStatus(): 'closed' | 'open' {
  if (failures < TRIP_AFTER) return 'closed'
  if (Date.now() - openedAt > COOLDOWN_MS) {
    failures = 0
    openedAt = 0
    return 'closed'
  }
  return 'open'
}

export function noteSuccess() {
  failures = 0
  openedAt = 0
}

export function noteFailure() {
  failures += 1
  if (failures >= TRIP_AFTER) openedAt = Date.now()
}

export function failureCount() {
  return failures
}

export function resetCircuit() {
  failures = 0
  openedAt = 0
}
