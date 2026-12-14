import { motion } from 'framer-motion'
import type { ProcessStep } from '../types/cms'

interface ProcessSectionProps {
  steps: ProcessStep[]
}

const EASE = [0.22, 1, 0.36, 1] as const

export function ProcessSection({ steps }: ProcessSectionProps) {
  return (
    <section
      id="process"
      aria-labelledby="process-heading"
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
          <h2 id="process-heading" className="type-section text-[var(--color-ink)]">
            Этапы работы
          </h2>
          <p className="type-body max-w-[44ch] text-[var(--color-muted)]">
            Прозрачная последовательность от первых обмеров до финальной комплектации, с фиксированным результатом на каждом этапе.
          </p>
        </motion.div>

        <ol className="mt-12 border-t border-[var(--color-border)] sm:mt-16">
          {steps.map((step, index) => (
            <motion.li
              key={`${step.number}-${index}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.68, delay: index * 0.08, ease: EASE }}
              className="grid grid-cols-1 gap-4 border-b border-[var(--color-border)] py-8 sm:py-10 lg:grid-cols-12 lg:items-start lg:gap-8"
            >
              <div className="type-section tabular-nums text-[var(--color-ink)] lg:col-span-2">
                {step.number}
              </div>

              <div className="lg:col-span-4">
                <h3 className="type-body font-medium text-[var(--color-ink)]">
                  {step.title}
                </h3>
                <p className="type-sm mt-1.5 tabular-nums text-[var(--color-muted)]">
                  {step.duration}
                </p>
              </div>

              <div className="lg:col-span-6">
                <p className="type-body max-w-[56ch] text-[var(--color-muted)]">
                  {step.description}
                </p>
                <p className="type-sm mt-3.5 text-[var(--color-ink)]">
                  Результат: {step.deliverable}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}
