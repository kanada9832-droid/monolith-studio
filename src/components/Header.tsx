import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NAV_LINKS } from '../data/monolithData'
import { trackGoal } from '../services/analytics'

interface HeaderProps {
  brandName: string
  onContactClick: () => void
}

export function Header({ brandName, onContactClick }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const isLightMode = scrolled || menuOpen

  const handleCta = () => {
    trackGoal('header_cta_click')
    onContactClick()
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,color] duration-300 ${
        isLightMode
          ? 'bg-[var(--color-canvas)]/95 backdrop-blur-md border-b border-[var(--color-border)] text-[var(--color-ink)]'
          : 'bg-transparent border-b border-transparent text-[var(--color-on-dark)]'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
        <a
          href="#top"
          className="font-display text-[1.5rem] font-medium tracking-[0.18em] leading-none transition-opacity duration-200 hover:opacity-75"
          aria-label={`${brandName}, на главную`}
        >
          {brandName}
        </a>

        <nav aria-label="Основная навигация" className="hidden items-center gap-10 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`type-sm font-medium transition-opacity duration-200 hover:opacity-65 ${
                isLightMode ? 'text-[var(--color-ink)]' : 'text-[var(--color-on-dark)]'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center md:flex">
          <button
            type="button"
            onClick={handleCta}
            className={`type-sm inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 font-medium transition-[background-color,color,border-color] duration-200 ${
              isLightMode
                ? 'bg-[var(--color-ink)] text-[var(--color-on-dark)] hover:bg-[var(--color-ink-hover)]'
                : 'border border-[var(--color-on-dark)]/55 bg-[var(--color-ink)]/35 text-[var(--color-on-dark)] backdrop-blur-xs hover:bg-[var(--color-on-dark)] hover:text-[var(--color-ink)]'
            }`}
          >
            <span>Обсудить проект</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-5 pb-8 pt-4 text-[var(--color-ink)] md:hidden"
          >
            <nav aria-label="Мобильная навигация" className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="type-body flex min-h-[52px] items-center border-b border-[var(--color-border)] font-medium text-[var(--color-ink)] transition-opacity duration-200 hover:opacity-65"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  handleCta()
                }}
                className="type-body mt-6 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-6 font-medium text-[var(--color-on-dark)] transition-colors duration-200 hover:bg-[var(--color-ink-hover)]"
              >
                <span>Обсудить проект</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
