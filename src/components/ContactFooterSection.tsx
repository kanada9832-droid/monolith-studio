import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Check,
  Loader2,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { formatRub, NAV_LINKS } from '../data/monolithData'
import { trackGoal } from '../services/analytics'
import {
  submitLead,
  type LeadDeliveryResult,
} from '../services/leadService'
import type { LegalInfo, SiteIntegrations, StudioContacts } from '../types/cms'
import type { CalculatorSelection } from './CalculatorSection'

export interface PrefillContext {
  id: number
  area?: number
  note?: string
  quote?: CalculatorSelection
}

interface ContactFooterSectionProps {
  brandName: string
  contacts: StudioContacts
  legal: LegalInfo
  integrations: SiteIntegrations
  hasDraftEdits: boolean
  prefill: PrefillContext | null
  area: string
  onAreaChange: (value: string) => void
  onClearPrefill: () => void
  submitted: boolean
  onSubmittedChange: (value: boolean) => void
  onOpenPrivacy: () => void
  onOpenAdmin: () => void
}

interface FormErrors {
  name?: string
  contact?: string
  area?: string
  consent?: string
}

const EASE = [0.22, 1, 0.36, 1] as const

export function ContactFooterSection({
  brandName,
  contacts,
  legal,
  integrations,
  hasDraftEdits,
  prefill,
  area,
  onAreaChange,
  onClearPrefill,
  submitted,
  onSubmittedChange,
  onOpenPrivacy,
  onOpenAdmin,
}: ContactFooterSectionProps) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [consent, setConsent] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [deliveryResult, setDeliveryResult] = useState<LeadDeliveryResult | null>(
    null
  )

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {}
    if (name.trim().length < 2) {
      nextErrors.name = 'Укажите ваше имя (минимум 2 символа).'
    }
    if (contact.trim().length < 4) {
      nextErrors.contact = 'Введите номер телефона или ник в Telegram для связи.'
    }
    const parsedArea = Number(area.replace(',', '.'))
    if (
      !area.trim() ||
      Number.isNaN(parsedArea) ||
      parsedArea < 20 ||
      parsedArea > 5000
    ) {
      nextErrors.area = 'Укажите ориентировочную площадь от 20 до 5 000 м².'
    }
    if (!consent) {
      nextErrors.consent =
        'Для отправки заявки необходимо согласие на обработку персональных данных (152-ФЗ).'
    }
    return nextErrors
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    trackGoal('lead_form_submit_attempt')

    const quoteSummary = prefill?.quote
      ? `${prefill.quote.objectTypeLabel}, ${prefill.quote.packageLabel}, ${prefill.quote.area} м², ориентировочно ${formatRub(prefill.quote.estimatedCost)} (${prefill.quote.durationLabel})`
      : undefined

    try {
      const result = await submitLead(
        {
          name,
          contact,
          area,
          consentAccepted: consent,
          honeypot,
          note: prefill?.note,
          quoteSummary,
        },
        integrations
      )
      setDeliveryResult(result)
      onSubmittedChange(true)
      trackGoal('lead_form_submit_success', {
        area: Number(area) || area,
        mode: result.deliveryMode,
      })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Не удалось отправить заявку. Повторите попытку или напишите нам напрямую.'
      setSubmitError(message)
      trackGoal('lead_form_submit_error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    onSubmittedChange(false)
    setDeliveryResult(null)
    setSubmitError(null)
    setName('')
    setContact('')
    setConsent(false)
    onAreaChange('')
    setErrors({})
    onClearPrefill()
  }

  const socialItems = [
    { key: 'telegram', label: 'Telegram', href: contacts.socials.telegram },
    { key: 'whatsapp', label: 'WhatsApp', href: contacts.socials.whatsapp },
    { key: 'pinterest', label: 'Pinterest', href: contacts.socials.pinterest },
    { key: 'behance', label: 'Behance', href: contacts.socials.behance },
  ].filter((item) => Boolean(item.href.trim()))

  return (
    <div className="border-t border-[var(--color-border)] bg-[var(--color-canvas)]">
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="py-20 sm:py-28 lg:py-36"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.72, ease: EASE }}
              className="flex flex-col justify-between lg:col-span-5"
            >
              <div>
                <h2 id="contact-heading" className="type-section text-[var(--color-ink)]">
                  Обсудим ваш проект
                </h2>
                <p className="type-body mt-5 max-w-[44ch] text-[var(--color-muted)]">
                  Оставьте контакты и ориентировочную площадь объекта. Ведущий архитектор свяжется с вами в течение рабочего дня, чтобы назначить встречу в студии или онлайн.
                </p>
              </div>

              <div className="mt-12 space-y-5 border-t border-[var(--color-border)] pt-7">
                <div>
                  <p className="type-sm text-[var(--color-muted)]">{contacts.city}</p>
                  <p className="type-body mt-0.5 text-[var(--color-ink)]">
                    {contacts.address}
                  </p>
                  <p className="type-sm mt-1 text-[var(--color-muted)]">
                    {contacts.workingHours}
                  </p>
                </div>

                <div className="flex flex-wrap gap-x-8 gap-y-2 pt-1">
                  <a
                    href={`tel:${contacts.phoneHref}`}
                    className="type-sm tabular-nums text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] transition-opacity duration-200 hover:opacity-65"
                  >
                    {contacts.phone}
                  </a>
                  <a
                    href={`mailto:${contacts.email}`}
                    className="type-sm text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] transition-opacity duration-200 hover:opacity-65"
                  >
                    {contacts.email}
                  </a>
                </div>

                {socialItems.length > 0 && (
                  <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--color-border)] pt-5">
                    {socialItems.map((item) => (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackGoal('social_click', { network: item.key })}
                        className="type-sm inline-flex items-center gap-1 font-medium text-[var(--color-ink)] transition-opacity duration-200 hover:opacity-65"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.72, delay: 0.08, ease: EASE }}
              className="lg:col-span-6 lg:col-start-7"
            >
              <AnimatePresence mode="wait">
                {submitted && deliveryResult ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    role="status"
                    aria-live="polite"
                    className="border border-[var(--color-border)] bg-[var(--color-surface)] p-7 sm:p-10"
                  >
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-success)] text-[var(--color-on-dark)]">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="type-section mt-6 text-[var(--color-ink)]">
                      Заявка принята
                    </h3>
                    <p className="type-body mt-4 max-w-[46ch] text-[var(--color-muted-surface)]">
                      Спасибо, {deliveryResult.lead.name}. Мы получили запрос на объект площадью {deliveryResult.lead.area} м² и свяжемся с вами по контакту {deliveryResult.lead.contact} в течение рабочего дня.
                    </p>
                    {deliveryResult.lead.quoteSummary && (
                      <p className="type-sm mt-4 border-t border-[var(--color-border)] pt-4 tabular-nums text-[var(--color-ink)]">
                        Прикрепленный расчет: {deliveryResult.lead.quoteSummary}
                      </p>
                    )}
                    <p className="type-sm mt-3 text-[var(--color-muted-surface)]">
                      {deliveryResult.deliveryMode === 'live'
                        ? `Заявка доставлена (${deliveryResult.deliveredChannels.join(', ')}).`
                        : 'Заявка сохранена в журнале Панели управления. Для мгновенных уведомлений подключите Telegram-бота или Webhook в Панели управления.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="type-sm mt-8 inline-flex min-h-[44px] cursor-pointer items-center font-medium text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] transition-opacity duration-200 hover:opacity-65"
                    >
                      Отправить еще один запрос
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-7"
                  >
                    {/* Anti-spam honeypot */}
                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="lead-company-website">Website</label>
                      <input
                        id="lead-company-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(event) => setHoneypot(event.target.value)}
                      />
                    </div>

                    {prefill && (prefill.quote || prefill.note) && (
                      <div className="flex items-start justify-between gap-4 border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
                        <div className="type-sm text-[var(--color-ink)] tabular-nums">
                          {prefill.quote
                            ? `Расчет из калькулятора: ${prefill.quote.objectTypeLabel}, ${prefill.quote.packageLabel}, ${prefill.quote.area} м², ориентировочно ${formatRub(prefill.quote.estimatedCost)} (${prefill.quote.durationLabel})`
                            : prefill.note}
                        </div>
                        <button
                          type="button"
                          onClick={onClearPrefill}
                          aria-label="Убрать прикрепленный расчет"
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-[var(--color-muted-surface)] transition-colors duration-150 hover:text-[var(--color-ink)]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {submitError && (
                      <div
                        role="alert"
                        className="flex items-start gap-3 border border-[var(--color-error)]/40 bg-[var(--color-error)]/8 px-4 py-3.5 text-[var(--color-error)]"
                      >
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="type-sm space-y-1">
                          <p>{submitError}</p>
                          {contacts.socials.telegram && (
                            <p>
                              Вы можете написать нам напрямую в{' '}
                              <a
                                href={contacts.socials.telegram}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium underline"
                              >
                                Telegram
                              </a>{' '}
                              или позвонить по номеру {contacts.phone}.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="lead-name"
                        className="type-sm block font-medium text-[var(--color-ink)]"
                      >
                        Имя
                      </label>
                      <input
                        id="lead-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        disabled={submitting}
                        placeholder="Например, Александр"
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value)
                          if (errors.name)
                            setErrors((prev) => ({ ...prev, name: undefined }))
                        }}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'lead-name-error' : undefined}
                        className="type-body mt-2 block min-h-[48px] w-full border-b border-[var(--color-border-strong)] bg-transparent py-2.5 text-[var(--color-ink)] placeholder:text-[var(--color-muted)] transition-colors duration-200 focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60"
                      />
                      {errors.name && (
                        <p
                          id="lead-name-error"
                          role="alert"
                          className="type-sm mt-2 text-[var(--color-error)]"
                        >
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="lead-contact"
                        className="type-sm block font-medium text-[var(--color-ink)]"
                      >
                        Телефон или Telegram
                      </label>
                      <input
                        id="lead-contact"
                        name="contact"
                        type="text"
                        autoComplete="tel"
                        required
                        disabled={submitting}
                        placeholder="+7 (999) 000-00-00 или @username"
                        value={contact}
                        onChange={(event) => {
                          setContact(event.target.value)
                          if (errors.contact)
                            setErrors((prev) => ({ ...prev, contact: undefined }))
                        }}
                        aria-invalid={Boolean(errors.contact)}
                        aria-describedby={
                          errors.contact ? 'lead-contact-error' : undefined
                        }
                        className="type-body mt-2 block min-h-[48px] w-full border-b border-[var(--color-border-strong)] bg-transparent py-2.5 text-[var(--color-ink)] placeholder:text-[var(--color-muted)] transition-colors duration-200 focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60"
                      />
                      {errors.contact && (
                        <p
                          id="lead-contact-error"
                          role="alert"
                          className="type-sm mt-2 text-[var(--color-error)]"
                        >
                          {errors.contact}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="lead-area"
                        className="type-sm block font-medium text-[var(--color-ink)]"
                      >
                        Площадь объекта, м²
                      </label>
                      <input
                        id="lead-area"
                        name="area"
                        type="number"
                        inputMode="numeric"
                        min={20}
                        max={5000}
                        required
                        disabled={submitting}
                        placeholder="160"
                        value={area}
                        onChange={(event) => {
                          onAreaChange(event.target.value)
                          if (errors.area)
                            setErrors((prev) => ({ ...prev, area: undefined }))
                        }}
                        aria-invalid={Boolean(errors.area)}
                        aria-describedby={errors.area ? 'lead-area-error' : undefined}
                        className="type-body mt-2 block min-h-[48px] w-full border-b border-[var(--color-border-strong)] bg-transparent py-2.5 tabular-nums text-[var(--color-ink)] placeholder:text-[var(--color-muted)] transition-colors duration-200 focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60"
                      />
                      {errors.area && (
                        <p
                          id="lead-area-error"
                          role="alert"
                          className="type-sm mt-2 text-[var(--color-error)]"
                        >
                          {errors.area}
                        </p>
                      )}
                    </div>

                    {/* Mandatory 152-FZ Consent Checkbox (unchecked by default) */}
                    <div>
                      <div className="flex items-start gap-3">
                        <input
                          id="lead-consent"
                          name="consent"
                          type="checkbox"
                          checked={consent}
                          disabled={submitting}
                          onChange={(event) => {
                            setConsent(event.target.checked)
                            if (errors.consent)
                              setErrors((prev) => ({ ...prev, consent: undefined }))
                          }}
                          aria-invalid={Boolean(errors.consent)}
                          aria-describedby={
                            errors.consent ? 'lead-consent-error' : undefined
                          }
                          className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[var(--color-ink)]"
                        />
                        <label
                          htmlFor="lead-consent"
                          className="type-sm cursor-pointer text-[var(--color-muted)]"
                        >
                          Я даю согласие на обработку персональных данных в соответствии с{' '}
                          <button
                            type="button"
                            onClick={() => {
                              trackGoal('privacy_policy_open')
                              onOpenPrivacy()
                            }}
                            className="cursor-pointer font-medium text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] transition-opacity duration-150 hover:opacity-70"
                          >
                            Политикой конфиденциальности
                          </button>{' '}
                          (152-ФЗ).
                        </label>
                      </div>
                      {errors.consent && (
                        <p
                          id="lead-consent-error"
                          role="alert"
                          className="type-sm mt-2 text-[var(--color-error)]"
                        >
                          {errors.consent}
                        </p>
                      )}
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="type-sm inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[var(--color-ink)] px-7 font-medium text-[var(--color-on-dark)] transition-colors duration-200 hover:bg-[var(--color-ink-hover)] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Отправляем...</span>
                          </>
                        ) : (
                          <>
                            <span>Отправить заявку</span>
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Production Russian Minimalist Footer */}
      <footer className="border-t border-[var(--color-border)] py-10">
        <div className="mx-auto max-w-[1440px] space-y-6 px-5 sm:px-8 lg:px-14">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-6">
              <a
                href="#top"
                className="font-display text-[1.35rem] font-medium tracking-[0.18em] text-[var(--color-ink)]"
              >
                {brandName}
              </a>
              <p className="type-sm text-[var(--color-muted)]">
                © 2026 Архитектура и дизайн интерьеров
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 sm:gap-8">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="type-sm text-[var(--color-muted)] transition-colors duration-200 hover:text-[var(--color-ink)]"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#top"
                aria-label="Вернуться в начало страницы"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors duration-200 hover:bg-[var(--color-surface)]"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--color-border)] pt-6 lg:flex-row lg:items-center">
            <p className="type-sm tabular-nums text-[var(--color-muted)]">
              {legal.inn.trim() && legal.ogrn.trim()
                ? `${legal.entityName} · ИНН ${legal.inn} · ОГРН ${legal.ogrn}${legal.legalAddress.trim() ? ` · ${legal.legalAddress}` : ''}`
                : `${legal.showcaseNotice || 'Демо-проект / концепт сайта для архитектурной студии'} · Реквизиты юрлица и интеграции настраиваются в Панели управления`}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <button
                type="button"
                onClick={() => {
                  trackGoal('privacy_policy_open')
                  onOpenPrivacy()
                }}
                className="type-sm cursor-pointer text-[var(--color-muted)] underline decoration-[var(--color-border-strong)] transition-colors duration-150 hover:text-[var(--color-ink)]"
              >
                Политика конфиденциальности (152-ФЗ)
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                className="type-sm inline-flex cursor-pointer items-center gap-1.5 text-[var(--color-muted)] transition-colors duration-150 hover:text-[var(--color-ink)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Панель управления{hasDraftEdits ? ' (черновик)' : ''}
                </span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
