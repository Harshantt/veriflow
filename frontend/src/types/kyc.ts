export const FLOW_KINDS = ['kyc', 'kyb'] as const
export type FlowKind = (typeof FLOW_KINDS)[number]

export const THEMES = ['indigo', 'emerald', 'amber'] as const
export type ThemeId = (typeof THEMES)[number]

export const NETWORK_PROFILES = ['fast', 'slow', 'fail_once'] as const
export type NetworkProfile = (typeof NETWORK_PROFILES)[number]

export const LANGS = ['en', 'hi'] as const
export type Lang = (typeof LANGS)[number]

export const STEP_IDS = ['details', 'capture', 'review'] as const
export type StepId = (typeof STEP_IDS)[number]

export const CAPTURE_KINDS = ['document', 'selfie'] as const
export type CaptureKind = (typeof CAPTURE_KINDS)[number]

export const CAMERA_STATES = [
  'idle',
  'requesting',
  'live',
  'denied',
  'unsupported',
  'error',
] as const
export type CameraState = (typeof CAMERA_STATES)[number]

export type FieldType = 'text' | 'email' | 'tel' | 'select' | 'search'

export type FormField = {
  name: string
  type: FieldType
  required: boolean
  maxLength?: number
  options?: readonly { value: string; labelKey: string }[]
}

export type Workflow = {
  id: FlowKind
  titleKey: string
  fields: readonly FormField[]
}

export type CaptureFrame = {
  kind: CaptureKind
  mime: 'image/jpeg'
  bytes: number
  width: number
  height: number
  dataUrl: string
  source: 'camera' | 'file'
  capturedAt: string
}

export type SessionDraft = {
  flow: FlowKind
  theme: ThemeId
  lang: Lang
  step: StepId
  details: Record<string, string>
  document?: CaptureFrame
  selfie?: CaptureFrame
}

export type VerifySuccess = {
  ok: true
  sessionId: string
  latencyMs: number
  source: 'api'
  riskBand: 'low' | 'medium'
}

export type VerifyFailure = {
  ok: false
  error: string
  code: 'timeout' | 'offline' | 'http' | 'payload' | 'circuit'
  retryable: boolean
  source: 'api'
}

export type VerifyResult = VerifySuccess | VerifyFailure

export type AnalyticsEvent = {
  name: string
  at: string
  flow: FlowKind
  step: StepId
  meta?: Record<string, string | number | boolean>
}

export const MODES = ['light', 'dark'] as const
export type ModeId = (typeof MODES)[number]

export type EmbedConfig = {
  embed: boolean
  debug: boolean
  flow: FlowKind
  theme: ThemeId
  lang: Lang
  mode: ModeId
}

export function isModeId(value: string): value is ModeId {
  return (MODES as readonly string[]).includes(value)
}

export function isFlowKind(value: string): value is FlowKind {
  return (FLOW_KINDS as readonly string[]).includes(value)
}

export function isThemeId(value: string): value is ThemeId {
  return (THEMES as readonly string[]).includes(value)
}

export function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value)
}

export function isStepId(value: string): value is StepId {
  return (STEP_IDS as readonly string[]).includes(value)
}
