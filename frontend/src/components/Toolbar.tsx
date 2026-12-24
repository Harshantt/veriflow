'use client'

import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { t } from '@/config/i18n'
import { FLOW_KINDS, LANGS, THEMES, type FlowKind, type Lang, type ModeId, type ThemeId } from '@/types/kyc'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const THEME_SWATCH: Record<ThemeId, string> = {
  indigo: '#3d4fd8',
  emerald: '#0f7a4d',
  amber: '#b45309',
}

type Props = {
  flow: FlowKind
  theme: ThemeId
  lang: Lang
  mode: ModeId
  embed: boolean
  onFlow: (flow: FlowKind) => void
  onTheme: (theme: ThemeId) => void
  onLang: (lang: Lang) => void
  onMode: (mode: ModeId) => void
  onReset: () => void
  onApplications: () => void
  onSignOut: () => void
}

export function Toolbar({
  flow,
  theme,
  lang,
  mode,
  embed,
  onFlow,
  onTheme,
  onLang,
  onMode,
  onReset,
  onApplications,
  onSignOut,
}: Props) {
  const [confirm, setConfirm] = useState(false)

  if (embed) {
    return (
      <p className="text-xs text-muted-foreground" data-testid="embed-banner">
        {t(lang, flow)} · {t(lang, theme)} · {lang === 'hi' ? 'हिन्दी' : 'English'}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label={t(lang, 'flow')}
          value={flow}
          options={FLOW_KINDS.map((id) => ({ value: id, label: t(lang, id) }))}
          onChange={(value) => onFlow(value as FlowKind)}
        />
        <div className="flex items-center gap-1 rounded-full border bg-card/80 p-1" role="group" aria-label={t(lang, 'theme')}>
          {THEMES.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={t(lang, id)}
              aria-pressed={theme === id}
              title={t(lang, id)}
              onClick={() => onTheme(id)}
              className={cn(
                'size-7 rounded-full border-2 transition',
                theme === id ? 'border-foreground scale-105' : 'border-transparent opacity-80',
              )}
              style={{ background: THEME_SWATCH[id] }}
            />
          ))}
        </div>
        <Segmented
          label={t(lang, 'language')}
          value={lang}
          options={LANGS.map((id) => ({ value: id, label: id === 'en' ? 'EN' : 'हिन्दी' }))}
          onChange={(value) => onLang(value as Lang)}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={mode === 'dark' ? t(lang, 'light') : t(lang, 'dark')}
          data-testid="mode-toggle"
          onClick={() => onMode(mode === 'dark' ? 'light' : 'dark')}
        >
          {mode === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onApplications}>
            {t(lang, 'applications')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setConfirm(true)}>
            {t(lang, 'reset')}
          </Button>
          <Button type="button" variant="ghost" onClick={onSignOut}>
            {t(lang, 'signOut')}
          </Button>
        </div>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(lang, 'reset')}</DialogTitle>
            <DialogDescription>{t(lang, 'confirmReset')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirm(false)}>
              {t(lang, 'back')}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setConfirm(false)
                onReset()
              }}
            >
              {t(lang, 'reset')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <div className="inline-flex rounded-full border bg-card/80 p-1" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          className={cn(
            'rounded-full px-3 py-1 text-xs font-medium transition',
            value === option.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
