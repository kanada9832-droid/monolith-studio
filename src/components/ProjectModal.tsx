import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, ChevronLeft, ChevronRight, Compass, Images, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { trackGoal } from '../services/analytics'
import { resolveAssetUrl, type ProjectItem } from '../types/cms'

interface ProjectModalProps {
  project: ProjectItem | null
  onClose: () => void
  onDiscussProject: (project: ProjectItem) => void
}

type MediaSlide =
  | {
      kind: 'photo'
      url: string
      caption: string
      alt: string
    }
  | {
      kind: 'plan'
      url: string
      caption: string
      alt: string
      specs: string
    }

function ProjectModalBody({
  project,
  onClose,
  onDiscussProject,
}: {
  project: ProjectItem
  onClose: () => void
  onDiscussProject: (project: ProjectItem) => void
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const slides: MediaSlide[] = useMemo(() => {
    const photos: MediaSlide[] = (
      project.gallery && project.gallery.length > 0
        ? project.gallery
        : [{ url: project.image, caption: project.title, alt: project.imageAlt }]
    ).map((item) => ({
      kind: 'photo' as const,
      url: resolveAssetUrl(item.url),
      caption: item.caption,
      alt: item.alt || project.imageAlt,
    }))

    if (project.floorPlan?.url) {
      photos.push({
        kind: 'plan',
        url: resolveAssetUrl(project.floorPlan.url),
        caption: project.floorPlan.caption,
        alt: `Архитектурная планировка: ${project.title}`,
        specs: project.floorPlan.specs,
      })
    }
    return photos
  }, [project])

  const planIndex = slides.findIndex((slide) => slide.kind === 'plan')
  const photoCount = slides.filter((slide) => slide.kind === 'photo').length
  const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1))
  const currentSlide = slides[safeIndex]

  const selectSlide = (nextIndex: number) => {
    const bounded = (nextIndex + slides.length) % slides.length
    setActiveIndex(bounded)
    if (slides[bounded]?.kind === 'plan') {
      trackGoal('project_plan_view', { project_id: project.id })
    }
  }

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus()
    }, 60)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => {
          const next = (prev + 1) % slides.length
          if (slides[next]?.kind === 'plan') {
            trackGoal('project_plan_view', { project_id: project.id })
          }
          return next
        })
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) => {
          const next = (prev - 1 + slides.length) % slides.length
          if (slides[next]?.kind === 'plan') {
            trackGoal('project_plan_view', { project_id: project.id })
          }
          return next
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus()
    }
  }, [onClose, project.id, slides])

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/70 p-3 backdrop-blur-xs sm:p-6 lg:p-10"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.985 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-ink)]"
      >
        {/* Top bar with category metadata, Interior/Plan toggle, and Close */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)]/95 px-5 py-3.5 backdrop-blur-sm sm:px-8">
          <div className="type-sm text-[var(--color-muted)] tabular-nums">
            {project.category} · {project.location} · {project.year}
          </div>

          <div className="flex items-center gap-3">
            {planIndex !== -1 && (
              <div
                role="tablist"
                aria-label="Режим просмотра проекта"
                className="inline-flex border border-[var(--color-border-strong)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentSlide.kind === 'photo'}
                  onClick={() => selectSlide(currentSlide.kind === 'photo' ? safeIndex : 0)}
                  className={`type-sm inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 font-medium transition-colors duration-150 sm:px-3.5 ${
                    currentSlide.kind === 'photo'
                      ? 'bg-[var(--color-ink)] text-[var(--color-on-dark)]'
                      : 'text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
                  }`}
                >
                  <Images className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Интерьер ({photoCount})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={currentSlide.kind === 'plan'}
                  onClick={() => selectSlide(planIndex)}
                  className={`type-sm inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-l border-[var(--color-border)] px-2.5 font-medium transition-colors duration-150 sm:px-3.5 ${
                    currentSlide.kind === 'plan'
                      ? 'bg-[var(--color-ink)] text-[var(--color-on-dark)]'
                      : 'text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Планировка</span>
                </button>
              </div>
            )}

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Закрыть описание проекта"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors duration-200 hover:bg-[var(--color-surface)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Gallery / Floorplan Stage */}
        <div className="relative bg-[var(--color-surface)]">
          <div className="relative aspect-[16/10] w-full overflow-hidden">
            <img
              key={currentSlide.url}
              src={currentSlide.url}
              alt={currentSlide.alt}
              className={`h-full w-full ${
                currentSlide.kind === 'plan'
                  ? 'bg-[#FAF9F6] object-contain p-2 sm:p-4'
                  : 'object-cover'
              }`}
            />

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => selectSlide(safeIndex - 1)}
                  aria-label="Предыдущий ракурс"
                  className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)]/90 text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-surface-elevated)] sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => selectSlide(safeIndex + 1)}
                  aria-label="Следующий ракурс"
                  className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)]/90 text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-surface-elevated)] sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Caption & slide counter bar */}
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-5 py-3 sm:px-8">
            <p className="type-sm text-[var(--color-ink)]">
              {currentSlide.caption}
              {currentSlide.kind === 'plan' && currentSlide.specs && (
                <span className="mt-1 block text-[var(--color-muted)]">
                  {currentSlide.specs}
                </span>
              )}
            </p>
            <span className="type-sm shrink-0 tabular-nums text-[var(--color-muted)]">
              {safeIndex + 1} / {slides.length}
            </span>
          </div>

          {/* Thumbnail strip */}
          {slides.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto bg-[var(--color-canvas)] px-5 py-3.5 sm:px-8">
              {slides.map((slide, index) => {
                const isActive = index === safeIndex
                return (
                  <button
                    key={`${slide.url}-${index}`}
                    type="button"
                    onClick={() => selectSlide(index)}
                    aria-label={slide.caption}
                    aria-current={isActive ? 'true' : undefined}
                    className={`group relative h-16 w-24 shrink-0 cursor-pointer overflow-hidden border transition-[border-color,opacity] duration-150 sm:h-[72px] sm:w-28 ${
                      isActive
                        ? 'border-[var(--color-ink)] opacity-100 ring-1 ring-[var(--color-ink)]'
                        : 'border-[var(--color-border)] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={slide.url}
                      alt={slide.alt}
                      loading="lazy"
                      className={`h-full w-full ${
                        slide.kind === 'plan'
                          ? 'bg-[#FAF9F6] object-contain p-1'
                          : 'object-cover'
                      }`}
                    />
                    {slide.kind === 'plan' && (
                      <span className="absolute inset-x-0 bottom-0 bg-[var(--color-ink)]/85 py-0.5 text-center text-[11px] font-medium text-[var(--color-on-dark)]">
                        План
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Project Description & Specs */}
        <div className="px-5 py-8 sm:px-8 sm:py-10">
          <h2 id="project-modal-title" className="type-section text-[var(--color-ink)]">
            {project.title}
          </h2>

          <p className="type-body mt-4 max-w-[60ch] text-[var(--color-muted)]">
            {project.summary}
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-[var(--color-border)] py-6 sm:grid-cols-4">
            <div>
              <dt className="type-sm text-[var(--color-muted)]">Площадь</dt>
              <dd className="type-body mt-1 font-medium tabular-nums text-[var(--color-ink)]">
                {project.area} м²
              </dd>
            </div>
            <div>
              <dt className="type-sm text-[var(--color-muted)]">Локация</dt>
              <dd className="type-body mt-1 font-medium text-[var(--color-ink)]">
                {project.location}
              </dd>
            </div>
            <div>
              <dt className="type-sm text-[var(--color-muted)]">Год реализации</dt>
              <dd className="type-body mt-1 font-medium tabular-nums text-[var(--color-ink)]">
                {project.year}
              </dd>
            </div>
            <div>
              <dt className="type-sm text-[var(--color-muted)]">Срок работы</dt>
              <dd className="type-body mt-1 font-medium text-[var(--color-ink)]">
                {project.duration}
              </dd>
            </div>
          </dl>

          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div>
              <h3 className="type-body font-medium text-[var(--color-ink)]">
                Задача
              </h3>
              <p className="type-sm mt-2.5 text-[var(--color-muted)] leading-relaxed">
                {project.challenge}
              </p>
            </div>
            <div>
              <h3 className="type-body font-medium text-[var(--color-ink)]">
                Архитектурное решение
              </h3>
              <p className="type-sm mt-2.5 text-[var(--color-muted)] leading-relaxed">
                {project.solution}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-[var(--color-border)] pt-6">
            <h3 className="type-sm text-[var(--color-muted)]">
              Ключевые материалы
            </h3>
            <p className="type-body mt-2 text-[var(--color-ink)]">
              {project.materials.join(' · ')}
            </p>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--color-border)] pt-6 sm:flex-row sm:items-center">
            <p className="type-sm text-[var(--color-muted)]">
              Понравилась эстетика этого объекта? Подготовим концепцию под вашу задачу.
            </p>
            <button
              type="button"
              onClick={() => onDiscussProject(project)}
              className="type-sm inline-flex min-h-[48px] shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-ink)] px-6 font-medium text-[var(--color-on-dark)] transition-colors duration-200 hover:bg-[var(--color-ink-hover)]"
            >
              <span>Обсудить похожий проект</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function ProjectModal({
  project,
  onClose,
  onDiscussProject,
}: ProjectModalProps) {
  return (
    <AnimatePresence>
      {project && (
        <ProjectModalBody
          key={project.id}
          project={project}
          onClose={onClose}
          onDiscussProject={onDiscussProject}
        />
      )}
    </AnimatePresence>
  )
}
