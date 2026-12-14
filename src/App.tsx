import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AboutSection } from './components/AboutSection'
import {
  CalculatorSection,
  type CalculatorSelection,
} from './components/CalculatorSection'
import {
  ContactFooterSection,
  type PrefillContext,
} from './components/ContactFooterSection'
import { CookieBanner } from './components/CookieBanner'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { PortfolioSection } from './components/PortfolioSection'
import { ProcessSection } from './components/ProcessSection'
import { ProjectModal } from './components/ProjectModal'
import { DEFAULT_SITE_CONTENT } from './data/monolithData'
import { initYandexMetrika } from './services/analytics'
import {
  clearDraftContent,
  fetchPublishedContent,
  hasDraftContent,
  loadDraftContent,
  saveDraftContent,
} from './services/cmsStore'
import type { ProjectItem, SiteContent } from './types/cms'

const PrivacyPolicyModal = lazy(() =>
  import('./components/PrivacyPolicyModal').then((m) => ({
    default: m.PrivacyPolicyModal,
  }))
)

const StudioAdminModal = lazy(() =>
  import('./components/StudioAdminModal').then((m) => ({
    default: m.StudioAdminModal,
  }))
)

function App() {
  const [content, setContent] = useState<SiteContent>(
    () => loadDraftContent() ?? DEFAULT_SITE_CONTENT
  )
  const [hasDraft, setHasDraft] = useState<boolean>(() => hasDraftContent())
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null)
  const [privacyOpen, setPrivacyOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#privacy'
  )
  const [adminOpen, setAdminOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  )
  const [formPrefill, setFormPrefill] = useState<PrefillContext | null>(null)
  const [leadArea, setLeadArea] = useState('')
  const [leadSubmitted, setLeadSubmitted] = useState(false)

  // Hydrate runtime content.json when no local CMS draft overrides it
  useEffect(() => {
    let active = true
    if (!hasDraftContent()) {
      fetchPublishedContent().then((published) => {
        if (!active) return
        setContent((current) =>
          JSON.stringify(current) === JSON.stringify(published) ? current : published
        )
      })
    }
    return () => {
      active = false
    }
  }, [])

  // Initialize Yandex.Metrika whenever valid counter ID is configured
  useEffect(() => {
    initYandexMetrika(content.integrations.yandexMetrikaId)
  }, [content.integrations.yandexMetrikaId])

  // Support #privacy, #admin hashes and Ctrl+Shift+A shortcut
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#privacy') {
        setPrivacyOpen(true)
      } else if (window.location.hash === '#admin') {
        setAdminOpen(true)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        setAdminOpen((prev) => !prev)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const scrollToContact = useCallback(() => {
    const contactEl = document.getElementById('contact')
    contactEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleRequestExactQuote = useCallback(
    (selection: CalculatorSelection) => {
      setFormPrefill({ id: Date.now(), area: selection.area, quote: selection })
      setLeadArea(String(selection.area))
      setLeadSubmitted(false)
      scrollToContact()
    },
    [scrollToContact]
  )

  const handleDiscussProject = useCallback(
    (project: ProjectItem) => {
      setSelectedProject(null)
      setFormPrefill({
        id: Date.now(),
        area: project.area,
        note: `Ориентир из портфолио: ${project.title} (${project.category}, ${project.area} м²)`,
      })
      setLeadArea(String(project.area))
      setLeadSubmitted(false)
      window.setTimeout(() => {
        scrollToContact()
      }, 120)
    },
    [scrollToContact]
  )

  const handleUpdateContent = useCallback((next: SiteContent) => {
    setContent(next)
    saveDraftContent(next)
    setHasDraft(true)
  }, [])

  const handleResetDraft = useCallback(() => {
    clearDraftContent()
    setHasDraft(false)
    fetchPublishedContent().then((published) => setContent(published))
  }, [])

  const closePrivacy = useCallback(() => {
    setPrivacyOpen(false)
    if (window.location.hash === '#privacy') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  const closeAdmin = useCallback(() => {
    setAdminOpen(false)
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
        <Header brandName={content.brand.name} onContactClick={scrollToContact} />

        <main>
          <Hero brand={content.brand} onDiscussClick={scrollToContact} />
          <AboutSection brand={content.brand} stats={content.stats} />
          <PortfolioSection
            projects={content.projects}
            onSelectProject={setSelectedProject}
          />
          <CalculatorSection
            config={content.calculator}
            onRequestExactQuote={handleRequestExactQuote}
          />
          <ProcessSection steps={content.process} />
          <ContactFooterSection
            brandName={content.brand.name}
            contacts={content.contacts}
            legal={content.legal}
            integrations={content.integrations}
            hasDraftEdits={hasDraft}
            prefill={formPrefill}
            area={leadArea}
            onAreaChange={setLeadArea}
            onClearPrefill={() => setFormPrefill(null)}
            submitted={leadSubmitted}
            onSubmittedChange={setLeadSubmitted}
            onOpenPrivacy={() => setPrivacyOpen(true)}
            onOpenAdmin={() => setAdminOpen(true)}
          />
        </main>

        <ProjectModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onDiscussProject={handleDiscussProject}
        />

        <Suspense fallback={null}>
          {privacyOpen && (
            <PrivacyPolicyModal
              open={privacyOpen}
              brandName={content.brand.name}
              legal={content.legal}
              onClose={closePrivacy}
            />
          )}

          {adminOpen && (
            <StudioAdminModal
              open={adminOpen}
              content={content}
              hasDraft={hasDraft}
              onUpdateContent={handleUpdateContent}
              onResetDraft={handleResetDraft}
              onClose={closeAdmin}
            />
          )}
        </Suspense>

        <CookieBanner onOpenPrivacy={() => setPrivacyOpen(true)} />
      </div>
    </MotionConfig>
  )
}

export default App
