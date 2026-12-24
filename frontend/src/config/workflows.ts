import { t, type CopyKey } from '@/config/i18n'
import {
  isFlowKind,
  isLang,
  isModeId,
  isThemeId,
  type EmbedConfig,
  type FlowKind,
  type FormField,
  type Lang,
  type Workflow,
} from '@/types/kyc'

const DOC_TYPES = [
  { value: 'passport', labelKey: 'passport' },
  { value: 'national_id', labelKey: 'nationalId' },
  { value: 'driving_license', labelKey: 'drivingLicense' },
] as const

const kycFields: readonly FormField[] = [
  { name: 'fullName', type: 'text', required: true, maxLength: 80 },
  { name: 'email', type: 'email', required: true, maxLength: 120 },
  { name: 'phone', type: 'tel', required: true, maxLength: 15 },
  { name: 'nationality', type: 'search', required: true, maxLength: 40 },
  { name: 'docType', type: 'select', required: true, options: DOC_TYPES },
  { name: 'address', type: 'text', required: true, maxLength: 160 },
]

const kybFields: readonly FormField[] = [
  { name: 'businessName', type: 'text', required: true, maxLength: 100 },
  { name: 'registrationId', type: 'text', required: true, maxLength: 40 },
  { name: 'country', type: 'search', required: true, maxLength: 40 },
  { name: 'representative', type: 'text', required: true, maxLength: 80 },
  { name: 'email', type: 'email', required: true, maxLength: 120 },
  { name: 'phone', type: 'tel', required: true, maxLength: 15 },
  { name: 'role', type: 'select', required: true, options: [
    { value: 'director', labelKey: 'director' },
    { value: 'ubo', labelKey: 'ubo' },
  ] },
]

export const WORKFLOWS: Record<FlowKind, Workflow> = {
  kyc: { id: 'kyc', titleKey: 'kycTitle', fields: kycFields },
  kyb: { id: 'kyb', titleKey: 'kybTitle', fields: kybFields },
}

export function fieldLabel(lang: Lang, name: string): string {
  return t(lang, name as CopyKey)
}

export function optionLabel(lang: Lang, labelKey: string): string {
  return t(lang, labelKey as CopyKey)
}

export function displayDetail(lang: Lang, flow: FlowKind, name: string, value: string): string {
  const field = WORKFLOWS[flow].fields.find((item) => item.name === name)
  const option = field?.options?.find((item) => item.value === value)
  return option ? optionLabel(lang, option.labelKey) : value || '—'
}

export function parseEmbedConfig(search: string): EmbedConfig {
  const params = new URLSearchParams(search)
  const flowRaw = params.get('flow') ?? 'kyc'
  const themeRaw = params.get('theme') ?? 'indigo'
  const langRaw = params.get('lang') ?? 'en'
  const modeRaw = params.get('mode')
  return {
    embed: params.get('embed') === 'true',
    debug: params.get('debug') === '1',
    flow: isFlowKind(flowRaw) ? flowRaw : 'kyc',
    theme: isThemeId(themeRaw) ? themeRaw : 'indigo',
    lang: isLang(langRaw) ? langRaw : 'en',
    mode: modeRaw && isModeId(modeRaw) ? modeRaw : 'light',
  }
}

export function writeEmbedQuery(
  config: Pick<EmbedConfig, 'flow' | 'theme' | 'lang' | 'mode'> & { embed?: boolean; debug?: boolean },
): string {
  const params = new URLSearchParams()
  if (config.embed) params.set('embed', 'true')
  if (config.debug) params.set('debug', '1')
  params.set('flow', config.flow)
  params.set('theme', config.theme)
  params.set('lang', config.lang)
  if (config.mode === 'dark') params.set('mode', 'dark')
  return `?${params.toString()}`
}

export type SdkEvent =
  | { type: 'ready'; flow: FlowKind }
  | { type: 'step'; step: string }
  | { type: 'submitted'; sessionId: string; source: string }
  | { type: 'error'; message: string }

export function emitSdkEvent(event: SdkEvent) {
  const envelope = { source: 'veriflow', ...event }
  if (window.parent && window.parent !== window) {
    window.parent.postMessage(envelope, window.location.origin)
  }
  const flutter = window as Window & {
    flutter_inappwebview?: { callHandler?: (name: string, data: unknown) => void }
  }
  flutter.flutter_inappwebview?.callHandler?.('veriflow', envelope)
}
