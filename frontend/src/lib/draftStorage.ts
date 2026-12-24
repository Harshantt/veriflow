import { isFlowKind, isLang, isStepId, isThemeId, type CaptureFrame, type SessionDraft } from '@/types/kyc'

export const META_KEY = 'veriflow.meta.v3'
export const CAPTURE_KEY = 'veriflow.frames.v2'

type Meta = Pick<SessionDraft, 'flow' | 'theme' | 'lang' | 'step' | 'details'>

export function isMeaningfulDraft(draft: SessionDraft): boolean {
  const filled = Object.values(draft.details).some((value) => Boolean(value))
  return filled || Boolean(draft.document) || Boolean(draft.selfie) || draft.step !== 'details'
}

function readJson<T>(store: Storage, key: string): T | null {
  try {
    const raw = store.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function loadDraft(): SessionDraft | null {
  const meta = readJson<Meta>(localStorage, META_KEY)
  if (!meta) return null
  if (!isFlowKind(meta.flow) || !isThemeId(meta.theme) || !isLang(meta.lang) || !isStepId(meta.step)) {
    return null
  }
  if (!meta.details || typeof meta.details !== 'object') return null
  const frames = readJson<{ document?: CaptureFrame; selfie?: CaptureFrame }>(sessionStorage, CAPTURE_KEY)
  const draft: SessionDraft = {
    ...meta,
    document: frames?.document,
    selfie: frames?.selfie,
  }
  return isMeaningfulDraft(draft) ? draft : null
}

export function saveDraft(draft: SessionDraft) {
  const meta: Meta = {
    flow: draft.flow,
    theme: draft.theme,
    lang: draft.lang,
    step: draft.step,
    details: draft.details,
  }
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    /* quota / private mode */
  }
  try {
    sessionStorage.setItem(
      CAPTURE_KEY,
      JSON.stringify({ document: draft.document, selfie: draft.selfie }),
    )
  } catch {
    /* captures are session-scoped; skip if the JPEG is too large */
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(META_KEY)
    sessionStorage.removeItem(CAPTURE_KEY)
  } catch {
    /* ignore */
  }
}
