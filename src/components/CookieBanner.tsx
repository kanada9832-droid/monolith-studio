import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'

interface CookieBannerProps {
  onOpenPrivacy: () => void
}

const COOKIE_KEY = 'monolith_cookie_notice_v2'

export function CookieBanner({ onOpenPrivacy }: CookieBannerProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(COOKIE_KEY)
    } catch {
      return false
    }
  })

  const handleAccept = () => {
    try {
      localStorage.setItem(COOKIE_KEY, 'accepted')
    } catch {
      // ignore storage errors
    }
    setVisible(false)
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Уведомление об использовании файлов cookie"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-4 left-4 right-4 z-30 border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)]/96 px-4 py-3 backdrop-blur-md sm:bottom-5 sm:left-6 sm:right-auto sm:max-w-[440px]"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
            <p className="type-sm text-[var(--color-muted-surface)] leading-snug">
              Используем cookie и Яндекс.Метрику.{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="cursor-pointer font-medium text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] transition-opacity duration-150 hover:opacity-70"
              >
                Политика 152-ФЗ
              </button>
              .
            </p>
            <button
              type="button"
              onClick={handleAccept}
              className="type-sm inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-ink)] px-4 font-medium text-[var(--color-on-dark)] transition-colors duration-150 hover:bg-[var(--color-ink-hover)]"
            >
              Принять
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
