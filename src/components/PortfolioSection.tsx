import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { trackGoal } from '../services/analytics'
import { resolveAssetUrl, type ProjectItem } from '../types/cms'

interface PortfolioSectionProps {
  projects: ProjectItem[]
  onSelectProject: (project: ProjectItem) => void
}

const EASE = [0.22, 1, 0.36, 1] as const

export function PortfolioSection({
  projects,
  onSelectProject,
}: PortfolioSectionProps) {
  return (
    <section
      id="portfolio"
      aria-labelledby="portfolio-heading"
      className="border-t border-[var(--color-border)] bg-[var(--color-canvas)] py-20 sm:py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.72, ease: EASE }}
          className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end"
        >
          <h2 id="portfolio-heading" className="type-section text-[var(--color-ink)]">
            Избранные проекты
          </h2>
          <p className="type-body max-w-[44ch] text-[var(--color-muted)]">
            Реализованные частные и общественные объекты. Нажмите на проект, чтобы открыть галерею интерьеров, планировку и материалы.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:mt-16 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-20">
          {projects.map((project, index) => {
            const galleryCount = project.gallery?.length || 1
            const hasPlan = Boolean(project.floorPlan?.url)
            const mediaNote = hasPlan
              ? `${galleryCount} ракурса и планировка`
              : `${galleryCount} ракурса`

            return (
              <motion.article
                key={project.id}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.16 }}
                transition={{ duration: 0.76, delay: (index % 2) * 0.09, ease: EASE }}
                className={`${project.colSpanClass || 'lg:col-span-6'} ${project.offsetClass ?? ''}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    trackGoal('project_open', {
                      project_id: project.id,
                      project_title: project.title,
                    })
                    onSelectProject(project)
                  }}
                  aria-label={`Открыть проект ${project.title}, ${project.area} м², ${project.location}, ${project.year}`}
                  className="group block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]"
                >
                  <div
                    className={`${project.aspectClass || 'aspect-[16/10]'} w-full overflow-hidden bg-[var(--color-surface)]`}
                  >
                    <img
                      src={resolveAssetUrl(project.image)}
                      alt={project.imageAlt}
                      fetchPriority="low"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]"
                    />
                  </div>

                  <div className="mt-5 flex items-start justify-between gap-4 border-t border-[var(--color-border)] pt-4">
                    <div>
                      <h3 className="type-body font-medium text-[var(--color-ink)] transition-opacity duration-200 group-hover:opacity-75">
                        {project.title}
                      </h3>
                      <p className="type-sm mt-1 tabular-nums text-[var(--color-muted)]">
                        {project.area} м² · {project.location} · {project.year} · {mediaNote}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-[background-color,color,transform] duration-200 group-hover:bg-[var(--color-ink)] group-hover:text-[var(--color-on-dark)]"
                    >
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </button>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
