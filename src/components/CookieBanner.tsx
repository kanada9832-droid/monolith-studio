import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'

interface CookieBannerProps {
  onOpenPrivacy: () => void
}

const COOKIE_KEY = 'monolith_cookie_notice_v1'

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
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-4 left-4 right-4 z-30 border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)]/96 px-5 py-4 backdrop-blur-md sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-lg"
        >
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="type-sm text-[var(--color-muted-surface)]">
              Мы используем файлы cookie и Яндекс.Метрику для корректной работы сайта и аналитики. Продолжая пользоваться сайтом, вы соглашаетесь с{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="cursor-pointer font-medium text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] transition-opacity duration-150 hover:opacity-70"
              >
                Политикой конфиденциальности
              </button>
              .
            </p>
            <button
              type="button"
              onClick={handleAccept}
              className="type-sm inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-ink)] px-5 font-medium text-[var(--color-on-dark)] transition-colors duration-150 hover:bg-[var(--color-ink-hover)]"
            >
              Принять
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
