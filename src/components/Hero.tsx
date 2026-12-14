import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { useRef } from 'react'
import { trackGoal } from '../services/analytics'
import { resolveAssetUrl, type SiteContent } from '../types/cms'

interface HeroProps {
  brand: SiteContent['brand']
  onDiscussClick: () => void
}

export function Hero({ brand, onDiscussClick }: HeroProps) {
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })

  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%'])

  return (
    <section
      id="top"
      ref={heroRef}
      className="relative flex min-h-[100dvh] w-full items-end overflow-hidden bg-[#22211E]"
    >
      <motion.div
        style={{ y: imageY }}
        className="pointer-events-none absolute -inset-y-12 inset-x-0"
      >
        <img
          src={resolveAssetUrl(brand.heroImage)}
          alt={brand.heroImageAlt}
          fetchPriority="high"
          decoding="sync"
          className="h-full w-full object-cover object-center scale-[1.04]"
        />
      </motion.div>

      {/* Top clearing for borderless navigation and lower-third clearing for crisp text contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(20,20,19,0.44)_0%,rgba(20,20,19,0.06)_24%,rgba(20,20,19,0.10)_46%,rgba(20,20,19,0.58)_74%,rgba(20,20,19,0.88)_100%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-36 pt-32 sm:px-8 sm:pb-28 lg:px-14 lg:pb-32">
        {/* Render at full opacity: 1 from frame 0 to prevent pale fade-in flash on initial load */}
        <div className="w-full">
          <motion.h1
            initial={{ y: 12 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl font-display text-[clamp(3rem,6.4vw,5.75rem)] font-normal leading-[0.96] tracking-[-0.025em] text-[var(--color-on-dark)] [text-shadow:0_2px_24px_rgba(20,20,19,0.32)] text-balance"
          >
            {brand.heroTitle}
          </motion.h1>

          <motion.div
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.65, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 flex flex-col items-start gap-7 sm:mt-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12"
          >
            <p className="type-body max-w-[46ch] text-[var(--color-on-dark-muted)] [text-shadow:0_1px_12px_rgba(20,20,19,0.36)]">
              {brand.heroSubtitle}
            </p>

            <button
              type="button"
              onClick={() => {
                trackGoal('hero_cta_click')
                onDiscussClick()
              }}
              className="type-sm inline-flex min-h-[48px] shrink-0 cursor-pointer items-center gap-2.5 rounded-full bg-[var(--color-on-dark)] px-7 font-medium text-[var(--color-ink)] transition-colors duration-200 hover:bg-[var(--color-surface)]"
            >
              <span>{brand.heroCta}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
