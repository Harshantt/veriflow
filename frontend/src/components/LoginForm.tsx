'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { t } from '@/config/i18n'
import { fetchMe, loginAccount, registerAccount } from '@/lib/api'
import { readLang, writeLang } from '@/components/AuthGate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { Lang } from '@/types/kyc'

export function LoginForm() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('en')
  const [mode, setMode] = useState<'signin' | 'register'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    setLang(readLang())
    void fetchMe().then((user) => {
      if (user) router.replace('/')
    })
  }, [router])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    const result = mode === 'signin' ? await loginAccount(email, password) : await registerAccount(email, password)
    setPending(false)
    if (result.ok) {
      router.replace('/')
      router.refresh()
      return
    }
    if (result.error === 'taken') setError(t(lang, 'emailTaken'))
    else if (result.error === 'invalid') setError(t(lang, 'authInvalid'))
    else if (result.error === 'limited') setError(t(lang, 'authLimited'))
    else setError(t(lang, 'invalidCredentials'))
  }

  return (
    <div className="vf-shell mx-auto flex min-h-svh max-w-md flex-col justify-center gap-6 px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
            VF
          </span>
          <div>
            <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">VeriFlow</p>
            <h1 className="text-2xl font-semibold tracking-tight">{t(lang, mode === 'signin' ? 'signIn' : 'createAccount')}</h1>
          </div>
        </div>
        <div className="inline-flex rounded-full border bg-card/80 p-1" role="group" aria-label={t(lang, 'language')}>
          {(['en', 'hi'] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={lang === id}
              className={`rounded-full px-3 py-1 text-xs font-medium ${lang === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
              onClick={() => {
                setLang(id)
                writeLang(id)
              }}
            >
              {id === 'en' ? 'EN' : 'हिन्दी'}
            </button>
          ))}
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t(lang, mode === 'signin' ? 'signIn' : 'createAccount')}</CardTitle>
          <CardDescription>{t(lang, mode === 'signin' ? 'needAccount' : 'needAccountRegister')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
            <div className="grid gap-1.5">
              <Label htmlFor="email">{t(lang, 'email')}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">{t(lang, 'password')}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
              />
              <p className="text-xs text-muted-foreground">{t(lang, 'passwordHint')}</p>
            </div>
            {error ? (
              <Alert>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending ? t(lang, 'loading') : t(lang, mode === 'signin' ? 'signIn' : 'createAccount')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMode(mode === 'signin' ? 'register' : 'signin')
                setError(null)
              }}
            >
              {t(lang, mode === 'signin' ? 'createAccount' : 'signIn')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
