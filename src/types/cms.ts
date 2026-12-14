export type ObjectTypeId = 'apartment' | 'house' | 'commercial'
export type PackageId = 'planning' | 'full' | 'turnkey'

export interface ProjectMediaItem {
  url: string
  caption: string
  alt: string
}

export interface ProjectFloorPlan {
  url: string
  caption: string
  specs: string
}

export interface ProjectItem {
  id: string
  title: string
  category: string
  area: number
  location: string
  year: number
  image: string
  imageAlt: string
  aspectClass: string
  colSpanClass: string
  offsetClass?: string
  summary: string
  challenge: string
  solution: string
  materials: string[]
  duration: string
  gallery: ProjectMediaItem[]
  floorPlan: ProjectFloorPlan
}

export interface StatItem {
  value: string
  label: string
  detail: string
}

export interface ProcessStep {
  number: string
  title: string
  duration: string
  description: string
  deliverable: string
}

export interface CalculatorObjectType {
  id: ObjectTypeId
  label: string
  multiplier: number
  timeFactor: number
}

export interface CalculatorPackage {
  id: PackageId
  label: string
  baseRatePerSqm: number
  baseWeeks: number
  weeksPer100Sqm: number
  description: string
}

export interface StudioContacts {
  city: string
  address: string
  phone: string
  phoneHref: string
  email: string
  workingHours: string
  socials: {
    telegram: string
    whatsapp: string
    pinterest: string
    behance: string
  }
}

export interface LegalInfo {
  entityName: string
  inn: string
  ogrn: string
  legalAddress: string
  privacyEmail: string
  policyUpdatedDate: string
  showcaseNotice?: string
}

export interface SiteIntegrations {
  telegramBotToken: string
  telegramChatId: string
  telegramProxyUrl: string
  webhookUrl: string
  yandexMetrikaId: string
  adminPin: string
}

export interface SiteContent {
  brand: {
    name: string
    heroTitle: string
    heroSubtitle: string
    heroCta: string
    heroImage: string
    heroImageAlt: string
    aboutTitle: string
    aboutParagraphs: string[]
  }
  stats: StatItem[]
  projects: ProjectItem[]
  calculator: {
    minArea: number
    maxArea: number
    step: number
    defaultArea: number
    disclaimer: string
    objectTypes: CalculatorObjectType[]
    packages: CalculatorPackage[]
  }
  process: ProcessStep[]
  contacts: StudioContacts
  legal: LegalInfo
  integrations: SiteIntegrations
}

export interface StoredLead {
  id: string
  createdAt: string
  name: string
  contact: string
  area: string
  note?: string
  quoteSummary?: string
  consentAccepted: boolean
  channels: string[]
  deliveryMode: 'live' | 'local_inbox'
  utm: Record<string, string>
}

export function resolveAssetUrl(path: string): string {
  if (!path) return ''
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path
  }
  const base = import.meta.env.BASE_URL || '/'
  const cleanBase = base.endsWith('/') ? base : `${base}/`
  const cleanPath = path.startsWith('/') ? path.slice(1) : path
  return `${cleanBase}${cleanPath}`
}
