'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { t } from '@/config/i18n'
import { displayDetail, fieldLabel } from '@/config/workflows'
import { getApplication, listApplications, logoutAccount, type ApplicationRecord, type ApplicationSummary } from '@/lib/api'
import { readLang } from '@/components/AuthGate'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Lang } from '@/types/kyc'

export function ApplicationsView() {
  const router = useRouter()
  const detailRef = useRef<HTMLDivElement>(null)
  const [lang, setLang] = useState<Lang>('en')
  const [rows, setRows] = useState<ApplicationSummary[] | null>(null)
  const [selected, setSelected] = useState<ApplicationRecord | null>(null)

  useEffect(() => {
    setLang(readLang())
    void listApplications().then(setRows)
  }, [])

  useEffect(() => {
    if (selected) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [selected])

  async function open(id: string) {
    setSelected(await getApplication(id))
  }

  return (
    <div className="vf-shell mx-auto flex min-h-svh max-w-xl flex-col gap-4 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t(lang, 'myApplications')}</h1>
        <div className="flex gap-2">
          <Link href="/" className="inline-flex h-8 items-center rounded-lg border px-2.5 text-sm">
            {t(lang, 'backToFlow')}
          </Link>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              void logoutAccount().then(() => router.replace('/login'))
            }}
          >
            {t(lang, 'signOut')}
          </Button>
        </div>
      </div>
      {rows === null ? <p className="text-sm text-muted-foreground">{t(lang, 'loading')}</p> : null}
      {rows?.length === 0 ? <p className="text-sm text-muted-foreground">{t(lang, 'noApplications')}</p> : null}
      <div className="grid gap-3">
        {rows?.map((row) => (
          <Card key={row.id}>
            <CardHeader>
              <CardTitle>{row.title}</CardTitle>
              <CardDescription>
                {t(lang, row.flow)} · {row.reference} · {row.status}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button type="button" variant="outline" onClick={() => void open(row.id)}>
                {t(lang, 'viewApplication')}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      {selected ? (
        <div ref={detailRef}>
          <Card>
            <CardHeader>
              <CardTitle>{selected.title}</CardTitle>
              <CardDescription>
                {t(lang, 'reference')} {selected.reference} · {t(lang, 'risk')} {selected.riskBand}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                {Object.entries(selected.details).map(([key, value]) => (
                  <div key={key} className="rounded-lg border p-2">
                    <dt className="text-xs text-muted-foreground">{fieldLabel(lang, key)}</dt>
                    <dd className="break-all">{displayDetail(lang, selected.flow, key, value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="grid grid-cols-2 gap-2">
                {selected.documentImage ? (
                  <figure className="grid gap-1">
                    <img src={selected.documentImage} alt={t(lang, 'docPhoto')} className="rounded-lg border" />
                    <figcaption className="text-xs text-muted-foreground">{t(lang, 'docPhoto')}</figcaption>
                  </figure>
                ) : null}
                {selected.selfieImage ? (
                  <figure className="grid gap-1">
                    <img src={selected.selfieImage} alt={t(lang, 'captureSelfie')} className="rounded-lg border" />
                    <figcaption className="text-xs text-muted-foreground">{t(lang, 'captureSelfie')}</figcaption>
                  </figure>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
