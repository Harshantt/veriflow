import { z, type ZodType } from 'zod'
import { COUNTRIES } from '@/config/countries'
import { t, type CopyKey } from '@/config/i18n'
import type { FormField, Lang } from '@/types/kyc'

function fieldSchema(field: FormField, lang: Lang): ZodType<string> {
  let schema = z.string()
  if (field.required) {
    schema = schema.min(1, t(lang, 'required'))
  }
  if (field.maxLength) {
    schema = schema.max(field.maxLength, t(lang, 'tooLong'))
  }
  if (field.type === 'email') {
    return schema.email(t(lang, 'invalidEmail'))
  }
  if (field.type === 'tel') {
    return schema.regex(/^[0-9]{10,15}$/, t(lang, 'invalidPhone'))
  }
  if (field.options) {
    const allowed = field.options.map((option) => option.value)
    return schema.refine((value) => allowed.includes(value), t(lang, 'required'))
  }
  if (field.type === 'search') {
    return schema.refine((value) => (COUNTRIES as readonly string[]).includes(value), t(lang, 'noMatches'))
  }
  return schema
}

export function buildDetailsSchema(fields: readonly FormField[], lang: Lang) {
  const shape: Record<string, ZodType<string>> = {}
  for (const field of fields) {
    shape[field.name] = fieldSchema(field, lang)
  }
  return z.object(shape)
}

export function emptyDetails(fields: readonly FormField[]): Record<string, string> {
  return Object.fromEntries(fields.map((field) => [field.name, '']))
}

export function sampleDetails(flow: 'kyc' | 'kyb'): Record<string, string> {
  if (flow === 'kyb') {
    return {
      businessName: 'Narmada Goods Pvt Ltd',
      registrationId: 'U72900KA2024PTC000001',
      country: 'India',
      representative: 'Asha Rao',
      email: 'asha.rao@example.com',
      phone: '9876543210',
      role: 'director',
    }
  }
  return {
    fullName: 'Asha Rao',
    email: 'asha.rao@example.com',
    phone: '9876543210',
    nationality: 'India',
    docType: 'passport',
    address: '12, Sample Street, Bengaluru 560001',
  }
}

export function messageFor(lang: Lang, key: CopyKey): string {
  return t(lang, key)
}
