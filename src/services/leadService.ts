import type { SiteIntegrations, StoredLead } from '../types/cms'

const LEADS_STORAGE_KEY = 'monolith_leads_v1'

export interface LeadSubmissionPayload {
  name: string
  contact: string
  area: string
  consentAccepted: boolean
  honeypot?: string
  note?: string
  quoteSummary?: string
}

export interface LeadDeliveryResult {
  lead: StoredLead
  deliveredChannels: string[]
  deliveryMode: 'live' | 'local_inbox'
}

function readUtmParams(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
  const utm: Record<string, string> = {}
  for (const key of keys) {
    const value = params.get(key)
    if (value) utm[key] = value
  }
  return utm
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function formatTelegramMessage(lead: StoredLead, pageUrl: string): string {
  const lines = [
    '<b>Новая заявка с сайта MONOLITH</b>',
    '',
    `<b>Имя:</b> ${escapeHtml(lead.name)}`,
    `<b>Контакт:</b> ${escapeHtml(lead.contact)}`,
    `<b>Площадь:</b> ${escapeHtml(lead.area)} м²`,
  ]
  if (lead.quoteSummary) {
    lines.push(`<b>Калькулятор:</b> ${escapeHtml(lead.quoteSummary)}`)
  }
  if (lead.note) {
    lines.push(`<b>Комментарий:</b> ${escapeHtml(lead.note)}`)
  }
  lines.push(`<b>Согласие 152-ФЗ:</b> получено`)
  if (Object.keys(lead.utm).length > 0) {
    const utmLine = Object.entries(lead.utm)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ')
    lines.push(`<b>UTM:</b> ${escapeHtml(utmLine)}`)
  }
  lines.push(`<b>Страница:</b> ${escapeHtml(pageUrl)}`)
  lines.push(`<b>Время:</b> ${new Date(lead.createdAt).toLocaleString('ru-RU')}`)
  return lines.join('\n')
}

export function loadStoredLeads(): StoredLead[] {
  try {
    const raw = localStorage.getItem(LEADS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredLead[]) : []
  } catch {
    return []
  }
}

export function saveStoredLead(lead: StoredLead): void {
  try {
    const existing = loadStoredLeads()
    const next = [lead, ...existing].slice(0, 100)
    localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredLeads(): void {
  try {
    localStorage.removeItem(LEADS_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function hasLiveIntegrations(integrations: SiteIntegrations): boolean {
  const hasTelegramDirect =
    Boolean(integrations.telegramBotToken.trim()) &&
    Boolean(integrations.telegramChatId.trim())
  const hasTelegramProxy = Boolean(integrations.telegramProxyUrl.trim())
  const hasWebhook = Boolean(integrations.webhookUrl.trim())
  return hasTelegramDirect || hasTelegramProxy || hasWebhook
}

async function sendToTelegram(
  lead: StoredLead,
  integrations: SiteIntegrations,
  pageUrl: string
): Promise<void> {
  const proxyUrl = integrations.telegramProxyUrl.trim()
  if (proxyUrl) {
    const response = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'telegram',
        lead,
        pageUrl,
        message: formatTelegramMessage(lead, pageUrl),
      }),
    })
    if (!response.ok) {
      throw new Error(`Telegram proxy HTTP ${response.status}`)
    }
    return
  }

  const token = integrations.telegramBotToken.trim()
  const chatId = integrations.telegramChatId.trim()
  const response = await fetch(
    `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: formatTelegramMessage(lead, pageUrl),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    }
  )

  const data = (await response.json().catch(() => null)) as
    | { ok?: boolean; description?: string }
    | null

  if (!response.ok || !data?.ok) {
    throw new Error(data?.description || `Telegram HTTP ${response.status}`)
  }
}

async function sendToWebhook(
  lead: StoredLead,
  webhookUrl: string,
  pageUrl: string
): Promise<void> {
  const response = await fetch(webhookUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      source: 'MONOLITH website',
      name: lead.name,
      contact: lead.contact,
      area_sqm: Number(lead.area) || lead.area,
      quote_summary: lead.quoteSummary || '',
      note: lead.note || '',
      consent_152fz: lead.consentAccepted,
      utm: lead.utm,
      page_url: pageUrl,
      created_at: lead.createdAt,
    }),
  })

  if (!response.ok) {
    throw new Error(`Webhook HTTP ${response.status}`)
  }
}

export async function submitLead(
  payload: LeadSubmissionPayload,
  integrations: SiteIntegrations
): Promise<LeadDeliveryResult> {
  // Honeypot spam trap: silently pretend success without sending network calls
  if (payload.honeypot && payload.honeypot.trim().length > 0) {
    const dummyLead: StoredLead = {
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString(),
      name: payload.name.trim(),
      contact: payload.contact.trim(),
      area: payload.area.trim(),
      consentAccepted: payload.consentAccepted,
      channels: [],
      deliveryMode: 'local_inbox',
      utm: {},
    }
    return { lead: dummyLead, deliveredChannels: [], deliveryMode: 'local_inbox' }
  }

  const pageUrl = typeof window !== 'undefined' ? window.location.href : ''
  const lead: StoredLead = {
    id: `lead-${Date.now()}`,
    createdAt: new Date().toISOString(),
    name: payload.name.trim(),
    contact: payload.contact.trim(),
    area: payload.area.trim(),
    note: payload.note,
    quoteSummary: payload.quoteSummary,
    consentAccepted: payload.consentAccepted,
    channels: [],
    deliveryMode: hasLiveIntegrations(integrations) ? 'live' : 'local_inbox',
    utm: readUtmParams(),
  }

  const tasks: { name: string; promise: Promise<void> }[] = []

  const hasTelegram =
    Boolean(integrations.telegramProxyUrl.trim()) ||
    (Boolean(integrations.telegramBotToken.trim()) &&
      Boolean(integrations.telegramChatId.trim()))

  if (hasTelegram) {
    tasks.push({
      name: 'Telegram',
      promise: sendToTelegram(lead, integrations, pageUrl),
    })
  }

  if (integrations.webhookUrl.trim()) {
    tasks.push({
      name: 'Webhook / CRM',
      promise: sendToWebhook(lead, integrations.webhookUrl, pageUrl),
    })
  }

  if (tasks.length === 0) {
    // No external channel configured yet: store in local CMS inbox so leads are visible in #admin
    lead.channels = ['Журнал заявок CMS']
    saveStoredLead(lead)
    return {
      lead,
      deliveredChannels: lead.channels,
      deliveryMode: 'local_inbox',
    }
  }

  const results = await Promise.allSettled(tasks.map((t) => t.promise))
  const succeeded: string[] = []
  const failedReasons: string[] = []

  results.forEach((res, idx) => {
    const channelName = tasks[idx].name
    if (res.status === 'fulfilled') {
      succeeded.push(channelName)
    } else {
      const reason =
        res.reason instanceof Error ? res.reason.message : String(res.reason)
      failedReasons.push(`${channelName}: ${reason}`)
    }
  })

  if (succeeded.length === 0) {
    throw new Error(
      `Не удалось отправить заявку (${failedReasons.join('; ')}). Попробуйте снова или свяжитесь с нами напрямую.`
    )
  }

  lead.channels = succeeded
  saveStoredLead(lead)

  return {
    lead,
    deliveredChannels: succeeded,
    deliveryMode: 'live',
  }
}

export function exportLeadsCsv(leads: StoredLead[]): string {
  const header = ['Дата', 'Имя', 'Контакт', 'Площадь м²', 'Калькулятор / заметка', 'Каналы', '152-ФЗ']
  const rows = leads.map((item) => [
    new Date(item.createdAt).toLocaleString('ru-RU'),
    item.name,
    item.contact,
    item.area,
    [item.quoteSummary, item.note].filter(Boolean).join(' | '),
    item.channels.join(', '),
    item.consentAccepted ? 'Да' : 'Нет',
  ])

  const escapeCell = (cell: string) => `"${cell.replaceAll('"', '""')}"`
  return (
    '\uFEFF' +
    [header, ...rows].map((row) => row.map(escapeCell).join(';')).join('\n')
  )
}
