'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { t } from '@/config/i18n'
import { fetchMe } from '@/lib/api'
import type { Lang } from '@/types/kyc'

const LANG_KEY = 'veriflow.lang.v1'

export function readLang(): Lang {
  try {
    const raw = localStorage.getItem(LANG_KEY)
    return raw === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

export function writeLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    /* ignore */
  }
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [lang, setLang] = useState<Lang>('en')

  useEffect(() => {
    setLang(readLang())
    let cancelled = false
    void fetchMe()
      .then((user) => {
        if (cancelled) return
        if (!user) {
          router.replace('/login')
          return
        }
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) router.replace('/login')
      })
    return () => {
      cancelled = true
    }
  }, [router])

  if (!ready) {
    return <p className="mx-auto max-w-xl px-4 py-10 text-sm text-muted-foreground">{t(lang, 'loading')}</p>
  }
  return children
}
