import { motion } from 'framer-motion'
import type { SiteContent } from '../types/cms'

interface AboutSectionProps {
  brand: SiteContent['brand']
  stats: SiteContent['stats']
}

const EASE = [0.22, 1, 0.36, 1] as const

export function AboutSection({ brand, stats }: AboutSectionProps) {
  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] py-20 sm:py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.72, ease: EASE }}
            className="lg:col-span-5"
          >
            <h2 id="studio-heading" className="type-section text-[var(--color-ink)]">
              {brand.aboutTitle}
            </h2>

            <div className="mt-7 space-y-5 max-w-[48ch]">
              {brand.aboutParagraphs.map((paragraph, index) => (
                <p key={index} className="type-body text-[var(--color-muted)]">
                  {paragraph}
                </p>
              ))}
            </div>
          </motion.div>

          <div className="lg:col-span-6 lg:col-start-7">
            <div className="border-t border-[var(--color-border)]">
              {stats.map((stat, index) => (
                <motion.div
                  key={`${stat.label}-${index}`}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.65, delay: index * 0.09, ease: EASE }}
                  className="grid grid-cols-1 gap-3 border-b border-[var(--color-border)] py-7 sm:grid-cols-12 sm:items-baseline sm:gap-6 sm:py-9"
                >
                  <div className="type-section tabular-nums text-[var(--color-ink)] sm:col-span-4">
                    {stat.value}
                  </div>
                  <div className="sm:col-span-8">
                    <h3 className="type-body font-medium text-[var(--color-ink)]">
                      {stat.label}
                    </h3>
                    <p className="type-sm mt-1.5 text-[var(--color-muted)]">
                      {stat.detail}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
