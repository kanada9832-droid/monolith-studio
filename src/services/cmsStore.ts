import { DEFAULT_SITE_CONTENT } from '../data/monolithData'
import { resolveAssetUrl, type SiteContent } from '../types/cms'

const DRAFT_STORAGE_KEY = 'monolith_cms_draft_v2'
const LEGACY_DRAFT_KEY = 'monolith_cms_draft_v1'

function deepMergeContent(base: SiteContent, incoming: Partial<SiteContent>): SiteContent {
  return {
    brand: { ...base.brand, ...(incoming.brand ?? {}) },
    stats: Array.isArray(incoming.stats) ? incoming.stats : base.stats,
    projects: Array.isArray(incoming.projects) ? incoming.projects : base.projects,
    calculator: {
      ...base.calculator,
      ...(incoming.calculator ?? {}),
      objectTypes: Array.isArray(incoming.calculator?.objectTypes)
        ? incoming.calculator.objectTypes
        : base.calculator.objectTypes,
      packages: Array.isArray(incoming.calculator?.packages)
        ? incoming.calculator.packages
        : base.calculator.packages,
    },
    process: Array.isArray(incoming.process) ? incoming.process : base.process,
    contacts: {
      ...base.contacts,
      ...(incoming.contacts ?? {}),
      socials: {
        ...base.contacts.socials,
        ...(incoming.contacts?.socials ?? {}),
      },
    },
    legal: { ...base.legal, ...(incoming.legal ?? {}) },
    integrations: { ...base.integrations, ...(incoming.integrations ?? {}) },
  }
}

export function loadDraftContent(): SiteContent | null {
  try {
    localStorage.removeItem(LEGACY_DRAFT_KEY)
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SiteContent>
    return deepMergeContent(DEFAULT_SITE_CONTENT, parsed)
  } catch {
    return null
  }
}

export function saveDraftContent(content: SiteContent): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(content))
  } catch {
    // Ignore storage errors
  }
}

export function clearDraftContent(): void {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function hasDraftContent(): boolean {
  try {
    return Boolean(localStorage.getItem(DRAFT_STORAGE_KEY))
  } catch {
    return false
  }
}

export async function fetchPublishedContent(): Promise<SiteContent> {
  try {
    const url = resolveAssetUrl('content.json')
    const response = await fetch(`${url}?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return DEFAULT_SITE_CONTENT
    const json = (await response.json()) as Partial<SiteContent>
    return deepMergeContent(DEFAULT_SITE_CONTENT, json)
  } catch {
    return DEFAULT_SITE_CONTENT
  }
}
