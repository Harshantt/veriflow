import type { AnalyticsEvent, FlowKind, StepId } from '@/types/kyc'

const MAX = 80
const local: AnalyticsEvent[] = []

export function track(
  name: string,
  ctx: { flow: FlowKind; step: StepId; meta?: AnalyticsEvent['meta'] },
) {
  const event: AnalyticsEvent = {
    name,
    at: new Date().toISOString(),
    flow: ctx.flow,
    step: ctx.step,
    meta: ctx.meta,
  }
  local.push(event)
  if (local.length > MAX) local.shift()
}

export function listEvents(): AnalyticsEvent[] {
  return [...local]
}
