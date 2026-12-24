'use client'

import { useRef, useState } from 'react'
import { t } from '@/config/i18n'
import { displayDetail, fieldLabel } from '@/config/workflows'
import { verifySession, type VerifyPayload } from '@/lib/api'
import { backoffMs } from '@/lib/errors'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { NETWORK_PROFILES, type NetworkProfile, type SessionDraft, type VerifyResult } from '@/types/kyc'

type Props = {
  draft: SessionDraft
  onBack: () => void
  onResult: (result: VerifyResult) => void
}

export function ReviewStep({ draft, onBack, onResult }: Props) {
  const lang = draft.lang
  const [profile, setProfile] = useState<NetworkProfile>('fast')
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<VerifyResult | null>(null)
  const attempts = useRef(0)

  async function submit() {
    if (!draft.document || !draft.selfie) return
    setPending(true)
    if (attempts.current > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, backoffMs(attempts.current - 1)))
    }
    attempts.current += 1
    const payload: VerifyPayload = {
      flow: draft.flow,
      details: draft.details,
      documentImage: draft.document.dataUrl,
      selfieImage: draft.selfie.dataUrl,
      documentBytes: draft.document.bytes,
      selfieBytes: draft.selfie.bytes,
      attemptKey: sessionAttemptKey(),
    }
    const next = await verifySession(payload, profile)
    setResult(next)
    setPending(false)
    onResult(next)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(lang, 'reviewTitle')}</CardTitle>
        <CardDescription>{t(lang, 'privacy')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {Object.entries(draft.details).map(([key, value]) => (
            <div key={key} className="rounded-lg border p-2">
              <dt className="text-xs text-muted-foreground">{fieldLabel(lang, key)}</dt>
              <dd className="break-all">{displayDetail(lang, draft.flow, key, value)}</dd>
            </div>
          ))}
        </dl>
        <div className="grid grid-cols-2 gap-2">
          {draft.document ? (
            <figure className="grid gap-1">
              <img src={draft.document.dataUrl} alt={t(lang, 'docPhoto')} className="rounded-lg border" />
              <figcaption className="text-xs text-muted-foreground">{t(lang, 'docPhoto')}</figcaption>
            </figure>
          ) : null}
          {draft.selfie ? (
            <figure className="grid gap-1">
              <img src={draft.selfie.dataUrl} alt={t(lang, 'captureSelfie')} className="rounded-lg border" />
              <figcaption className="text-xs text-muted-foreground">{t(lang, 'captureSelfie')}</figcaption>
            </figure>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {t(lang, 'bytes')}: {(draft.document?.bytes ?? 0) + (draft.selfie?.bytes ?? 0)}
        </p>
        <div className="grid gap-1">
          <label className="text-sm font-medium" htmlFor="network">
            {t(lang, 'network')}
          </label>
          <select
            id="network"
            className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
            value={profile}
            onChange={(event) => setProfile(event.target.value as NetworkProfile)}
          >
            {NETWORK_PROFILES.map((id) => (
              <option key={id} value={id}>
                {t(lang, id === 'fail_once' ? 'failOnce' : id === 'slow' ? 'slow' : 'fast')}
              </option>
            ))}
          </select>
        </div>
        {result?.ok === true ? (
          <Alert>
            <AlertDescription className="flex flex-wrap items-center gap-2">
              <Badge>{t(lang, 'success')}</Badge>
              {result.sessionId} · {t(lang, 'latency')} {result.latencyMs}ms · {t(lang, 'risk')} {result.riskBand}
            </AlertDescription>
          </Alert>
        ) : null}
        {result?.ok === false ? (
          <Alert>
            <AlertDescription>
              {result.error === 'simulated_failure' ? t(lang, 'simulatedFailure') : `${t(lang, 'failed')}: ${result.error}`}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onBack} disabled={pending}>
            {t(lang, 'back')}
          </Button>
          <Button type="button" onClick={() => void submit()} disabled={pending || result?.ok === true}>
            {pending ? t(lang, 'submitting') : result?.ok === false ? t(lang, 'retry') : t(lang, 'submit')}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function sessionAttemptKey(): string {
  const existing = sessionStorage.getItem('veriflow.attempt')
  if (existing) return existing
  const next = crypto.randomUUID()
  sessionStorage.setItem('veriflow.attempt', next)
  return next
}
