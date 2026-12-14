export type AnalyticsGoal =
  | 'hero_cta_click'
  | 'header_cta_click'
  | 'project_open'
  | 'project_plan_view'
  | 'calculator_interact'
  | 'calculator_quote_click'
  | 'lead_form_submit_attempt'
  | 'lead_form_submit_success'
  | 'lead_form_submit_error'
  | 'privacy_policy_open'
  | 'social_click'

interface AnalyticsEventLog {
  goal: AnalyticsGoal
  timestamp: string
  params?: Record<string, unknown>
}

declare global {
  interface Window {
    ym?: (
      id: number,
      method: string,
      ...args: unknown[]
    ) => void
  }
}

let activeCounterId: number | null = null
const recentEvents: AnalyticsEventLog[] = []

export function isValidMetrikaId(rawId: string): boolean {
  return /^\d{5,12}$/.test(rawId.trim())
}

export function initYandexMetrika(rawId: string): boolean {
  const trimmed = rawId.trim()
  if (!isValidMetrikaId(trimmed)) {
    activeCounterId = null
    return false
  }

  const counterId = Number(trimmed)
  if (activeCounterId === counterId && typeof window.ym === 'function') {
    return true
  }

  activeCounterId = counterId

  if (typeof window === 'undefined') return false

  if (typeof window.ym !== 'function') {
    const ymQueue = function (...args: unknown[]) {
      const fn = ymQueue as unknown as { a?: unknown[][] }
      fn.a = fn.a || []
      fn.a.push(args)
    } as unknown as Window['ym'] & { l?: number }
    ymQueue.l = Date.now()
    window.ym = ymQueue

    const script = document.createElement('script')
    script.async = true
    script.src = 'https://mc.yandex.ru/metrika/tag.js'
    script.dataset.monolithMetrika = 'true'
    document.head.appendChild(script)
  }

  window.ym?.(counterId, 'init', {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
  })

  return true
}

export function trackGoal(
  goal: AnalyticsGoal,
  params?: Record<string, unknown>
): void {
  recentEvents.unshift({
    goal,
    timestamp: new Date().toISOString(),
    params,
  })
  if (recentEvents.length > 30) {
    recentEvents.length = 30
  }

  if (activeCounterId && typeof window !== 'undefined' && typeof window.ym === 'function') {
    window.ym(activeCounterId, 'reachGoal', goal, params)
  }
}

export function getRecentAnalyticsEvents(): AnalyticsEventLog[] {
  return [...recentEvents]
}

export function getActiveMetrikaId(): number | null {
  return activeCounterId
}
