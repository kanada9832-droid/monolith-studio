import { motion, useSpring } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  calculateEstimate,
  formatDuration,
  formatRub,
} from '../data/monolithData'
import { trackGoal } from '../services/analytics'
import type { ObjectTypeId, PackageId, SiteContent } from '../types/cms'

export interface CalculatorSelection {
  area: number
  objectTypeLabel: string
  packageLabel: string
  estimatedCost: number
  durationLabel: string
}

interface CalculatorSectionProps {
  config: SiteContent['calculator']
  onRequestExactQuote: (selection: CalculatorSelection) => void
}

const EASE = [0.22, 1, 0.36, 1] as const

function AnimatedRub({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 220, damping: 28, mass: 0.5 })
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    spring.set(value)
  }, [spring, value])

  useEffect(() => {
    const unsubscribe = spring.on('change', (latest) => {
      if (Math.abs(latest - value) < 2500) {
        setDisplay(value)
      } else {
        setDisplay(Math.round(latest / 1000) * 1000)
      }
    })
    return unsubscribe
  }, [spring, value])

  return <>{formatRub(display)}</>
}

export function CalculatorSection({
  config,
  onRequestExactQuote,
}: CalculatorSectionProps) {
  const [area, setArea] = useState<number>(config.defaultArea)
  const [objectType, setObjectType] = useState<ObjectTypeId>('apartment')
  const [servicePackage, setServicePackage] = useState<PackageId>('full')
  const trackedInteractRef = useRef(false)

  const clampedArea = Math.min(config.maxArea, Math.max(config.minArea, area))

  const estimate = calculateEstimate(
    clampedArea,
    objectType,
    servicePackage,
    config.objectTypes,
    config.packages
  )
  const durationLabel = formatDuration(estimate.minWeeks, estimate.maxWeeks)
  const sliderPercent =
    config.maxArea > config.minArea
      ? ((clampedArea - config.minArea) / (config.maxArea - config.minArea)) * 100
      : 0
  const midArea = Math.round((config.minArea + config.maxArea) / 2)

  const markInteracted = () => {
    if (!trackedInteractRef.current) {
      trackedInteractRef.current = true
      trackGoal('calculator_interact')
    }
  }

  const handleRequestQuote = () => {
    trackGoal('calculator_quote_click', {
      area: clampedArea,
      object_type: objectType,
      package: servicePackage,
      estimated_cost: estimate.totalCost,
    })
    onRequestExactQuote({
      area: clampedArea,
      objectTypeLabel: estimate.typeLabel,
      packageLabel: estimate.packageLabel,
      estimatedCost: estimate.totalCost,
      durationLabel,
    })
  }

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-heading"
      className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] py-20 sm:py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.72, ease: EASE }}
          className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end"
        >
          <h2 id="calculator-heading" className="type-section text-[var(--color-ink)]">
            Калькулятор стоимости
          </h2>
          <p className="type-body max-w-[44ch] text-[var(--color-muted)]">
            Выберите параметры объекта, чтобы оценить бюджет проектирования и ориентировочные сроки работы студии.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-12 sm:mt-16 lg:grid-cols-12 lg:gap-12">
          {/* Controls Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.72, ease: EASE }}
            className="space-y-10 lg:col-span-7"
          >
            {/* Area slider */}
            <div className="border-t border-[var(--color-border)] pt-7">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="area-range"
                  className="type-body font-medium text-[var(--color-ink)]"
                >
                  Площадь объекта
                </label>
                <output
                  htmlFor="area-range"
                  className="type-section tabular-nums text-[var(--color-ink)]"
                >
                  {clampedArea} м²
                </output>
              </div>

              <div className="relative mt-4 flex items-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] -translate-y-1/2 bg-[var(--color-border-strong)]"
                />
                <div
                  aria-hidden="true"
                  style={{ width: `${sliderPercent}%` }}
                  className="pointer-events-none absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-[var(--color-ink)]"
                />
                <input
                  id="area-range"
                  type="range"
                  min={config.minArea}
                  max={config.maxArea}
                  step={config.step}
                  value={clampedArea}
                  onChange={(event) => {
                    markInteracted()
                    setArea(Number(event.target.value))
                  }}
                  aria-valuetext={`${clampedArea} квадратных метров`}
                  className="monolith-range relative z-10"
                />
              </div>

              <div className="type-sm mt-1 flex justify-between tabular-nums text-[var(--color-muted)]">
                <span>{config.minArea} м²</span>
                <span>{midArea} м²</span>
                <span>{config.maxArea} м²</span>
              </div>
            </div>

            {/* Object type segmented radio group */}
            <div className="border-t border-[var(--color-border)] pt-7">
              <fieldset className="border-0 p-0">
                <legend className="type-body w-full p-0 font-medium text-[var(--color-ink)]">
                  Тип объекта
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Тип объекта"
                  className="mt-4 grid grid-cols-1 border border-[var(--color-border-strong)] sm:grid-cols-3"
                >
                  {config.objectTypes.map((item, idx) => {
                    const selected = objectType === item.id
                    return (
                      <label
                        key={item.id}
                        className={`type-sm relative flex min-h-[48px] cursor-pointer items-center justify-center px-4 py-3 text-center font-medium transition-colors duration-200 focus-within:z-10 focus-within:outline-2 focus-within:outline-offset-[-2px] focus-within:outline-[var(--color-focus)] ${
                          idx > 0
                            ? 'border-t border-[var(--color-border)] sm:border-l sm:border-t-0'
                            : ''
                        } ${
                          selected
                            ? 'bg-[var(--color-ink)] text-[var(--color-on-dark)]'
                            : 'bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="object-type"
                          value={item.id}
                          checked={selected}
                          onChange={() => {
                            markInteracted()
                            setObjectType(item.id)
                          }}
                          className="sr-only"
                        />
                        <span>{item.label}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </div>

            {/* Service package radio rows */}
            <div className="border-t border-[var(--color-border)] pt-7">
              <fieldset className="border-0 p-0">
                <legend className="type-body w-full p-0 font-medium text-[var(--color-ink)]">
                  Пакет услуг
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Пакет услуг"
                  className="mt-4 border-t border-[var(--color-border)]"
                >
                  {config.packages.map((pkg) => {
                    const selected = servicePackage === pkg.id
                    return (
                      <label
                        key={pkg.id}
                        className={`flex min-h-[64px] cursor-pointer items-start gap-3.5 border-b border-[var(--color-border)] px-4 py-4 transition-colors duration-200 focus-within:outline-2 focus-within:outline-offset-[-2px] focus-within:outline-[var(--color-focus)] ${
                          selected
                            ? 'bg-[var(--color-surface)]'
                            : 'bg-transparent hover:bg-[var(--color-surface)]/55'
                        }`}
                      >
                        <input
                          type="radio"
                          name="service-package"
                          value={pkg.id}
                          checked={selected}
                          onChange={() => {
                            markInteracted()
                            setServicePackage(pkg.id)
                          }}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                            selected
                              ? 'border-[var(--color-ink)] bg-[var(--color-ink)]'
                              : 'border-[var(--color-border-strong)] bg-transparent'
                          }`}
                        >
                          {selected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-on-dark)]" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <span className="type-body font-medium text-[var(--color-ink)]">
                              {pkg.label}
                            </span>
                            <span className="type-sm shrink-0 tabular-nums font-medium text-[var(--color-ink)]">
                              от {formatRub(pkg.baseRatePerSqm)}/м²
                            </span>
                          </div>
                          <span className="type-sm mt-1.5 block max-w-[52ch] text-[var(--color-muted-surface)]">
                            {pkg.description}
                          </span>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </div>
          </motion.div>

          {/* Live Summary Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.72, delay: 0.08, ease: EASE }}
            className="lg:col-span-5"
          >
            <div
              aria-live="polite"
              className="flex h-full flex-col justify-between border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-9 lg:sticky lg:top-28"
            >
              <div>
                <p className="type-sm text-[var(--color-muted-surface)]">
                  Ориентировочная стоимость
                </p>
                <div className="type-section mt-2 tabular-nums text-[var(--color-ink)]">
                  <AnimatedRub value={estimate.totalCost} />
                </div>

                <dl className="mt-8 border-t border-[var(--color-border)]">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] py-4">
                    <dt className="type-sm text-[var(--color-muted-surface)]">
                      Ориентировочный срок
                    </dt>
                    <dd className="type-body font-medium tabular-nums text-[var(--color-ink)]">
                      {durationLabel}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] py-4">
                    <dt className="type-sm text-[var(--color-muted-surface)]">
                      Ставка проектирования
                    </dt>
                    <dd className="type-body font-medium tabular-nums text-[var(--color-ink)]">
                      {formatRub(estimate.ratePerSqm)} / м²
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] py-4">
                    <dt className="type-sm text-[var(--color-muted-surface)]">
                      Параметры
                    </dt>
                    <dd className="type-sm text-right font-medium tabular-nums text-[var(--color-ink)]">
                      {estimate.typeLabel} · {clampedArea} м²
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] py-4">
                    <dt className="type-sm text-[var(--color-muted-surface)]">
                      Формат работы
                    </dt>
                    <dd className="type-sm text-right font-medium text-[var(--color-ink)]">
                      {estimate.packageLabel}
                    </dd>
                  </div>
                </dl>

                <p className="type-sm mt-6 text-[var(--color-muted-surface)]">
                  {config.disclaimer}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRequestQuote}
                className="type-sm mt-8 inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[var(--color-ink)] px-6 font-medium text-[var(--color-on-dark)] transition-colors duration-200 hover:bg-[var(--color-ink-hover)]"
              >
                <span>Получить точный расчет</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
