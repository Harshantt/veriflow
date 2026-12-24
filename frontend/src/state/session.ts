import { emptyDetails } from '@/lib/kycSchema'
import { WORKFLOWS } from '@/config/workflows'
import { canTransition } from '@/state/machine'
import type { CaptureFrame, FlowKind, Lang, SessionDraft, StepId, ThemeId } from '@/types/kyc'

export const initialDraft = (overrides?: Partial<SessionDraft>): SessionDraft => {
  const flow = overrides?.flow ?? 'kyc'
  return {
    flow,
    theme: overrides?.theme ?? 'indigo',
    lang: overrides?.lang ?? 'en',
    step: overrides?.step ?? 'details',
    details: overrides?.details ?? emptyDetails(WORKFLOWS[flow].fields),
    document: overrides?.document,
    selfie: overrides?.selfie,
  }
}

export type SessionAction =
  | { type: 'hydrate'; draft: SessionDraft }
  | { type: 'setFlow'; flow: FlowKind }
  | { type: 'setTheme'; theme: ThemeId }
  | { type: 'setLang'; lang: Lang }
  | { type: 'setStep'; step: StepId }
  | { type: 'setDetails'; details: Record<string, string> }
  | { type: 'setCapture'; frame: CaptureFrame }
  | { type: 'reset'; seed?: Partial<SessionDraft> }

export function sessionReducer(state: SessionDraft, action: SessionAction): SessionDraft {
  switch (action.type) {
    case 'hydrate':
      return action.draft
    case 'setFlow': {
      if (action.flow === state.flow) return state
      return {
        ...initialDraft({ flow: action.flow, theme: state.theme, lang: state.lang }),
      }
    }
    case 'setTheme':
      return { ...state, theme: action.theme }
    case 'setLang':
      return { ...state, lang: action.lang }
    case 'setStep': {
      const gate = canTransition(state, action.step)
      if (!gate.ok) return state
      return { ...state, step: action.step }
    }
    case 'setDetails':
      return { ...state, details: action.details }
    case 'setCapture':
      return action.frame.kind === 'document'
        ? { ...state, document: action.frame }
        : { ...state, selfie: action.frame }
    case 'reset':
      return initialDraft({
        flow: action.seed?.flow ?? state.flow,
        theme: action.seed?.theme ?? state.theme,
        lang: action.seed?.lang ?? state.lang,
      })
    default: {
      const _never: never = action
      return _never
    }
  }
}
