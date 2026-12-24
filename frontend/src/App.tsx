'use client'

import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { useRouter } from 'next/navigation'
import { t } from '@/config/i18n'
import { emitSdkEvent, parseEmbedConfig, writeEmbedQuery, WORKFLOWS } from '@/config/workflows'
import { track } from '@/lib/analytics'
import { applyAppearance, readStoredMode, systemMode } from '@/lib/appearance'
import { fetchMe, logoutAccount } from '@/lib/api'
import { clearDraft, loadDraft, saveDraft } from '@/lib/draftStorage'
import { writeLang } from '@/components/AuthGate'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Stepper } from '@/components/Stepper'
import { Toolbar } from '@/components/Toolbar'
import { initialDraft, sessionReducer } from '@/state/session'
import { canTransition } from '@/state/machine'
import type { CaptureFrame, FlowKind, Lang, ModeId, ThemeId, VerifyResult } from '@/types/kyc'

const DetailsStep = lazy(() =>
  import('@/components/steps/DetailsStep').then((m) => ({ default: m.DetailsStep })),
)
const CameraStep = lazy(() =>
  import('@/components/steps/CameraStep').then((m) => ({ default: m.CameraStep })),
)
const ReviewStep = lazy(() =>
  import('@/components/steps/ReviewStep').then((m) => ({ default: m.ReviewStep })),
)

export default function App() {
  const router = useRouter()
  const embed = useMemo(() => parseEmbedConfig(window.location.search), [])
  const [state, dispatch] = useReducer(
    sessionReducer,
    initialDraft({ flow: embed.flow, theme: embed.theme, lang: embed.lang }),
  )
  const [mode, setMode] = useState<ModeId>(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('mode') === 'dark' || params.get('mode') === 'light') return embed.mode
    return readStoredMode() ?? systemMode()
  })
  const [email, setEmail] = useState('')
  const [restored, setRestored] = useState(false)
  const [booted, setBooted] = useState(false)
  const [blocked, setBlocked] = useState<string | null>(null)

  useEffect(() => {
    void fetchMe().then((user) => {
      if (user) setEmail(user.email)
    })
    const draft = loadDraft()
    if (draft && !embed.embed) {
      dispatch({ type: 'hydrate', draft })
      setRestored(true)
    }
    setBooted(true)
    emitSdkEvent({ type: 'ready', flow: embed.flow })
    const idle = window.setTimeout(() => {
      void import('@/components/steps/CameraStep')
      void import('@/components/steps/ReviewStep')
    }, 600)
    return () => window.clearTimeout(idle)
  }, [embed.embed, embed.flow])

  useEffect(() => {
    applyAppearance(state.theme, mode)
    document.documentElement.lang = state.lang
    writeLang(state.lang)
  }, [state.theme, state.lang, mode])

  useEffect(() => {
    if (!booted) return
    saveDraft(state)
    window.history.replaceState(
      null,
      '',
      writeEmbedQuery({
        embed: embed.embed,
        debug: embed.debug,
        flow: state.flow,
        theme: state.theme,
        lang: state.lang,
        mode,
      }),
    )
  }, [state, embed.embed, embed.debug, booted, mode])

  useEffect(() => {
    track('step_enter', { flow: state.flow, step: state.step })
    emitSdkEvent({ type: 'step', step: state.step })
  }, [state.flow, state.step])

  const onDetails = useCallback((details: Record<string, string>) => {
    dispatch({ type: 'setDetails', details })
  }, [])

  const onCapture = useCallback((frame: CaptureFrame) => {
    dispatch({ type: 'setCapture', frame })
    track('capture', {
      flow: state.flow,
      step: 'capture',
      meta: { kind: frame.kind, bytes: frame.bytes, source: frame.source },
    })
  }, [state.flow])

  function tryStep(step: typeof state.step) {
    const gate = canTransition(state, step)
    if (!gate.ok) {
      setBlocked(gate.reason)
      return
    }
    setBlocked(null)
    if (step !== 'details' && state.step !== step) {
      track('step_complete', { flow: state.flow, step: state.step })
    }
    dispatch({ type: 'setStep', step })
  }

  function onResult(result: VerifyResult) {
    if (result.ok) {
      track('submit_ok', { flow: state.flow, step: 'review', meta: { source: result.source } })
      emitSdkEvent({ type: 'submitted', sessionId: result.sessionId, source: result.source })
      clearDraft()
    } else {
      track('submit_fail', { flow: state.flow, step: 'review', meta: { error: result.error } })
      emitSdkEvent({ type: 'error', message: result.error })
      if (result.error === 'unauthorized') router.replace('/login')
    }
  }

  return (
    <ErrorBoundary>
      <div className="vf-shell mx-auto flex min-h-svh max-w-xl flex-col gap-6 px-4 py-5 sm:px-6">
        <header className="grid gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-9 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
                VF
              </span>
              <div>
                <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                  {t(state.lang, 'product')}
                  {embed.embed ? ` · ${t(state.lang, 'sdkEmbed')}` : ''}
                </p>
                <h1 className="text-[1.7rem] font-semibold tracking-tight leading-tight text-foreground">
                  {t(state.lang, WORKFLOWS[state.flow].titleKey as 'kycTitle' | 'kybTitle')}
                </h1>
                {email ? <p className="text-xs text-muted-foreground">{email}</p> : null}
              </div>
            </div>
          </div>
          <Toolbar
            flow={state.flow}
            theme={state.theme}
            lang={state.lang}
            mode={mode}
            embed={embed.embed}
            onFlow={(flow: FlowKind) => dispatch({ type: 'setFlow', flow })}
            onTheme={(theme: ThemeId) => dispatch({ type: 'setTheme', theme })}
            onLang={(lang: Lang) => dispatch({ type: 'setLang', lang })}
            onMode={setMode}
            onReset={() => {
              clearDraft()
              sessionStorage.removeItem('veriflow.attempt')
              dispatch({
                type: 'reset',
                seed: { flow: state.flow, theme: state.theme, lang: state.lang },
              })
              setRestored(false)
              setBlocked(null)
            }}
            onApplications={() => router.push('/applications')}
            onSignOut={() => {
              void logoutAccount().then(() => {
                clearDraft()
                router.replace('/login')
              })
            }}
          />
          {restored ? (
            <p className="text-xs text-muted-foreground">{t(state.lang, 'restoreDraft')}</p>
          ) : null}
          <Stepper step={state.step} lang={state.lang} />
          {blocked ? (
            <p className="text-xs text-destructive" role="status">
              {t(state.lang, 'blocked')} ({blocked})
            </p>
          ) : null}
        </header>

        <main className="flex-1">
          <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
            {state.step === 'details' ? (
              <DetailsStep
                key={`${state.flow}-${state.lang}-${restored}`}
                flow={state.flow}
                lang={state.lang}
                values={state.details}
                document={state.document}
                onChange={onDetails}
                onCapture={onCapture}
                onNext={() => tryStep('capture')}
              />
            ) : null}
            {state.step === 'capture' ? (
              <CameraStep
                lang={state.lang}
                document={state.document}
                selfie={state.selfie}
                onCapture={onCapture}
                onBack={() => tryStep('details')}
                onNext={() => tryStep('review')}
              />
            ) : null}
            {state.step === 'review' ? (
              <ReviewStep
                draft={state}
                onBack={() => tryStep('capture')}
                onResult={onResult}
              />
            ) : null}
          </Suspense>
        </main>
        {embed.embed ? null : (
          <footer className="pb-4 text-[11px] text-muted-foreground">{t(state.lang, 'privacy')}</footer>
        )}
      </div>
    </ErrorBoundary>
  )
}
