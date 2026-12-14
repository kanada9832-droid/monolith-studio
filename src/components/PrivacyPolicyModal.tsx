import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { LegalInfo } from '../types/cms'

interface PrivacyPolicyModalProps {
  open: boolean
  brandName: string
  legal: LegalInfo
  onClose: () => void
}

export function PrivacyPolicyModal({
  open,
  brandName,
  legal,
  onClose,
}: PrivacyPolicyModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => closeRef.current?.focus(), 60)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
      prevFocus?.focus()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-policy-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/70 p-3 backdrop-blur-xs sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-ink)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)]/95 px-5 py-4 backdrop-blur-sm sm:px-8">
              <span className="type-sm text-[var(--color-muted)]">
                152-ФЗ «О персональных данных» · Редакция от {legal.policyUpdatedDate}
              </span>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Закрыть Политику конфиденциальности"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-surface)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <article className="space-y-6 px-5 py-8 sm:px-8 sm:py-10">
              <h2 id="privacy-policy-title" className="type-section text-[var(--color-ink)]">
                Политика конфиденциальности и обработки персональных данных
              </h2>

              <section className="space-y-2.5 border-t border-[var(--color-border)] pt-5">
                <h3 className="type-body font-medium text-[var(--color-ink)]">
                  1. Общие положения и оператор персональных данных
                </h3>
                <p className="type-sm text-[var(--color-muted)] leading-relaxed">
                  Настоящая Политика разработана в соответствии с требованиями Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных» и определяет порядок обработки и меры по обеспечению безопасности персональных данных пользователей сайта студии {brandName}.
                </p>
                <p className="type-sm text-[var(--color-ink)] leading-relaxed">
                  {legal.inn.trim() && legal.ogrn.trim() ? (
                    <>
                      Оператор персональных данных: {legal.entityName}, ИНН {legal.inn}, ОГРН / ОГРНИП {legal.ogrn}
                      {legal.legalAddress.trim() ? `, юридический адрес: ${legal.legalAddress}` : ''}. Контакт по вопросам персональных данных: {legal.privacyEmail}.
                    </>
                  ) : (
                    <>
                      Демонстрационная редакция шаблона Политики (152-ФЗ) для концепт-проекта {brandName}. При передаче сайта реальной студии наименование ООО/ИП, ИНН, ОГРН и юридический адрес оператора заполняются в Панели управления и автоматически подставляются в этот раздел.
                    </>
                  )}
                </p>
              </section>

              <section className="space-y-2.5 border-t border-[var(--color-border)] pt-5">
                <h3 className="type-body font-medium text-[var(--color-ink)]">
                  2. Состав обрабатываемых персональных данных
                </h3>
                <p className="type-sm text-[var(--color-muted)] leading-relaxed">
                  При заполнении формы обратной связи на сайте Пользователь добровольно передает следующие сведения: имя, номер телефона и/или идентификатор аккаунта Telegram, ориентировочную площадь объекта и параметры предварительного расчета. Также при посещении сайта могут собираться обезличенные технические данные (файлы cookie, параметры браузера, данные веб-аналитики Яндекс.Метрика).
                </p>
              </section>

              <section className="space-y-2.5 border-t border-[var(--color-border)] pt-5">
                <h3 className="type-body font-medium text-[var(--color-ink)]">
                  3. Цели и правовые основания обработки
                </h3>
                <p className="type-sm text-[var(--color-muted)] leading-relaxed">
                  Персональные данные обрабатываются исключительно в целях обратной связи по заявке Пользователя, подготовки коммерческого предложения и сметы на проектирование, согласования встречи в студии или онлайн, а также улучшения качества работы сайта. Правовым основанием является добровольное согласие субъекта персональных данных, выраженное путем проставления отметки в соответствующем чекбоксе перед отправкой формы.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-[var(--color-border)] pt-5">
                <h3 className="type-body font-medium text-[var(--color-ink)]">
                  4. Порядок хранения, защиты и передачи данных
                </h3>
                <p className="type-sm text-[var(--color-muted)] leading-relaxed">
                  Оператор принимает необходимые организационные и технические меры для защиты персональных данных от неправомерного доступа, уничтожения, изменения или распространения. Персональные данные не передаются третьим лицам, за исключением случаев, прямо предусмотренных законодательством РФ, либо технических сервисов доставки уведомлений по заявкам и систем учета обращений, задействованных Оператором.
                </p>
              </section>

              <section className="space-y-2.5 border-t border-[var(--color-border)] pt-5">
                <h3 className="type-body font-medium text-[var(--color-ink)]">
                  5. Сроки хранения и отзыв согласия
                </h3>
                <p className="type-sm text-[var(--color-muted)] leading-relaxed">
                  Персональные данные хранятся до достижения целей обработки либо до момента отзыва согласия Пользователем. Вы вправе запросить уточнение, блокирование или полное удаление ваших персональных данных, направив уведомление в свободной форме на электронную почту {legal.privacyEmail} с темой «Отзыв согласия на обработку ПДн». Оператор прекращает обработку и удаляет данные в срок до 10 рабочих дней.
                </p>
              </section>

              <div className="border-t border-[var(--color-border)] pt-6">
                <button
                  type="button"
                  onClick={onClose}
                  className="type-sm inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full bg-[var(--color-ink)] px-6 font-medium text-[var(--color-on-dark)] transition-colors duration-200 hover:bg-[var(--color-ink-hover)]"
                >
                  Понятно, закрыть
                </button>
              </div>
            </article>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
