import { t } from '@/config/i18n'
import { STEP_IDS, type Lang, type StepId } from '@/types/kyc'
import { cn } from '@/lib/utils'

const labels: Record<StepId, 'stepDetails' | 'stepCapture' | 'stepReview'> = {
  details: 'stepDetails',
  capture: 'stepCapture',
  review: 'stepReview',
}

export function Stepper({ step, lang }: { step: StepId; lang: Lang }) {
  const current = STEP_IDS.indexOf(step)
  return (
    <ol className="grid grid-cols-3 gap-0" aria-label="Onboarding steps">
      {STEP_IDS.map((id, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={id} className="relative flex flex-col items-center gap-2">
            {index > 0 ? (
              <span
                className={cn(
                  'absolute top-4 right-1/2 h-px w-full',
                  done || active ? 'bg-primary' : 'bg-border',
                )}
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                'relative z-10 grid size-8 place-items-center rounded-full text-xs font-semibold',
                active && 'bg-primary text-primary-foreground shadow-md',
                done && 'bg-primary/15 text-primary',
                !active && !done && 'bg-muted text-muted-foreground',
              )}
            >
              {done ? '✓' : index + 1}
            </span>
            <span className={cn('text-xs', active ? 'font-medium' : 'text-muted-foreground')}>
              {t(lang, labels[id])}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
