import { STEP_IDS, type SessionDraft, type StepId } from '@/types/kyc'

export type TransitionResult =
  | { ok: true }
  | { ok: false; reason: 'incomplete_details' | 'missing_document' | 'missing_selfie' | 'skip_ahead' }

function indexOf(step: StepId) {
  return STEP_IDS.indexOf(step)
}

export function canTransition(state: SessionDraft, to: StepId): TransitionResult {
  if (to === state.step) return { ok: true }

  const from = indexOf(state.step)
  const dest = indexOf(to)
  if (dest < from) return { ok: true }

  if (dest - from > 1) return { ok: false, reason: 'skip_ahead' }

  if (to === 'capture') {
    const missing = Object.values(state.details).some((value) => !value)
    if (missing) return { ok: false, reason: 'incomplete_details' }
    if (!state.document) return { ok: false, reason: 'missing_document' }
    return { ok: true }
  }

  if (to === 'review') {
    if (!state.document) return { ok: false, reason: 'missing_document' }
    if (!state.selfie) return { ok: false, reason: 'missing_selfie' }
    return { ok: true }
  }

  return { ok: true }
}
