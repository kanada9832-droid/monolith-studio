import defaultContentJson from '../../public/content.json'
import type {
  CalculatorObjectType,
  CalculatorPackage,
  ObjectTypeId,
  PackageId,
  SiteContent,
} from '../types/cms'

export const NAV_LINKS = [
  { href: '#portfolio', label: 'Портфолио' },
  { href: '#calculator', label: 'Калькулятор' },
  { href: '#process', label: 'Этапы' },
] as const

export const DEFAULT_SITE_CONTENT: SiteContent = defaultContentJson as SiteContent

export function calculateEstimate(
  area: number,
  objectType: ObjectTypeId,
  servicePackage: PackageId,
  objectTypes: CalculatorObjectType[],
  packages: CalculatorPackage[]
) {
  const typeObj = objectTypes.find((item) => item.id === objectType) ?? objectTypes[0]
  const pkgObj = packages.find((item) => item.id === servicePackage) ?? packages[1] ?? packages[0]

  const scaleDiscount = area > 350 ? 0.92 : area > 220 ? 0.96 : 1.0
  const ratePerSqm =
    Math.round((pkgObj.baseRatePerSqm * typeObj.multiplier * scaleDiscount) / 100) * 100
  const totalCost = Math.round((area * ratePerSqm) / 10000) * 10000

  const rawWeeks =
    (pkgObj.baseWeeks + (Math.max(0, area - 50) / 100) * pkgObj.weeksPer100Sqm) *
    typeObj.timeFactor
  const minWeeks = Math.max(2, Math.round(rawWeeks))
  const maxWeeks = minWeeks + Math.max(2, Math.round(minWeeks * 0.25))

  return {
    ratePerSqm,
    totalCost,
    minWeeks,
    maxWeeks,
    typeLabel: typeObj.label,
    packageLabel: pkgObj.label,
  }
}

export function formatRub(amount: number): string {
  return new Intl.NumberFormat('ru-RU').format(amount) + ' ₽'
}

export function formatDuration(minWeeks: number, maxWeeks: number): string {
  if (minWeeks >= 12) {
    const minMonths = Math.max(3, Math.round(minWeeks / 4.3))
    const maxMonths = Math.max(minMonths + 1, Math.round(maxWeeks / 4.3))
    return `${minMonths}–${maxMonths} мес.`
  }
  return `${minWeeks}–${maxWeeks} нед.`
}
