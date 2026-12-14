import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Copy,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  getActiveMetrikaId,
  getRecentAnalyticsEvents,
  isValidMetrikaId,
} from '../services/analytics'
import {
  clearStoredLeads,
  exportLeadsCsv,
  hasLiveIntegrations,
  loadStoredLeads,
  submitLead,
} from '../services/leadService'
import type { ProjectItem, SiteContent, StoredLead } from '../types/cms'

interface StudioAdminModalProps {
  open: boolean
  content: SiteContent
  hasDraft: boolean
  onUpdateContent: (next: SiteContent) => void
  onResetDraft: () => void
  onClose: () => void
}

type AdminTab = 'projects' | 'calculator' | 'contacts' | 'integrations' | 'leads'

function createBlankProject(count: number): ProjectItem {
  const isWide = count % 2 === 0
  return {
    id: `project-${Date.now()}`,
    title: 'Новый проект',
    category: 'Квартира',
    area: 140,
    location: 'Москва',
    year: new Date().getFullYear(),
    image: 'images/p1-main.jpg',
    imageAlt: 'Минималистичный интерьер нового проекта',
    aspectClass: isWide ? 'aspect-[16/10]' : 'aspect-[4/5]',
    colSpanClass: isWide ? 'lg:col-span-7' : 'lg:col-span-5',
    summary: 'Краткое описание концепции и архитектуры проекта.',
    challenge: 'Основная задача заказчика и особенности объекта.',
    solution: 'Ключевое планировочное и материальное решение студии.',
    materials: ['Травертин', 'Массив дуба', 'Черненая сталь'],
    duration: '9 месяцев',
    gallery: [
      {
        url: 'images/p1-main.jpg',
        caption: 'Основное пространство',
        alt: 'Основное пространство проекта',
      },
    ],
    floorPlan: {
      url: 'images/plans/plan-prechistenka.svg',
      caption: 'Архитектурная планировка (140 м²)',
      specs: 'Гостиная · Кухня · Спальня · Ванная',
    },
  }
}

export function StudioAdminModal({
  open,
  content,
  hasDraft,
  onUpdateContent,
  onResetDraft,
  onClose,
}: StudioAdminModalProps) {
  const [unlocked, setUnlocked] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')
  const [activeTab, setActiveTab] = useState<AdminTab>('projects')
  const [selectedProjectIdx, setSelectedProjectIdx] = useState(0)
  const [copiedJson, setCopiedJson] = useState(false)
  const [leads, setLeads] = useState<StoredLead[]>([])
  const [testStatus, setTestStatus] = useState<string | null>(null)
  const [testingDelivery, setTestingDelivery] = useState(false)

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const openLeadsTab = () => {
    setLeads(loadStoredLeads())
    setActiveTab('leads')
  }

  const handlePinSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const expected = (content.integrations.adminPin || '2026').trim()
    if (pinInput.trim() === expected) {
      setUnlocked(true)
      setPinError('')
      setLeads(loadStoredLeads())
    } else {
      setPinError('Неверный PIN-код. По умолчанию используется 2026.')
    }
  }

  const safeProjectIdx = Math.min(
    selectedProjectIdx,
    Math.max(0, content.projects.length - 1)
  )
  const activeProject = content.projects[safeProjectIdx]

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    const nextProjects = content.projects.map((proj, i) =>
      i === idx ? { ...proj, ...patch } : proj
    )
    onUpdateContent({ ...content, projects: nextProjects })
  }

  const handleAddProject = () => {
    const fresh = createBlankProject(content.projects.length)
    const nextProjects = [...content.projects, fresh]
    onUpdateContent({ ...content, projects: nextProjects })
    setSelectedProjectIdx(nextProjects.length - 1)
  }

  const handleDeleteProject = (idx: number) => {
    if (content.projects.length <= 1) return
    const nextProjects = content.projects.filter((_, i) => i !== idx)
    onUpdateContent({ ...content, projects: nextProjects })
    setSelectedProjectIdx(Math.max(0, idx - 1))
  }

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'content.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(content, null, 2))
      setCopiedJson(true)
      window.setTimeout(() => setCopiedJson(false), 2200)
    } catch {
      // Clipboard API unavailable
    }
  }

  const handleDownloadLeadsCsv = () => {
    const csv = exportLeadsCsv(leads)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `monolith-leads-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleTestIntegrations = async () => {
    setTestingDelivery(true)
    setTestStatus(null)
    try {
      const result = await submitLead(
        {
          name: 'Тест CMS MONOLITH',
          contact: '@test_monolith',
          area: '180',
          consentAccepted: true,
          note: 'Тестовая проверка доставки из Панели управления',
        },
        content.integrations
      )
      setLeads(loadStoredLeads())
      setTestStatus(
        result.deliveryMode === 'live'
          ? `Успешно доставлено: ${result.deliveredChannels.join(', ')}`
          : 'Сохранено в локальный журнал (Telegram Bot / Webhook пока не заполнены).'
      )
    } catch (error) {
      setTestStatus(
        error instanceof Error ? error.message : 'Ошибка тестовой отправки.'
      )
    } finally {
      setTestingDelivery(false)
    }
  }

  const inputClass =
    'type-sm mt-1.5 block min-h-[42px] w-full border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 py-2 text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:outline-none'

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cms-admin-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/75 p-3 backdrop-blur-xs sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-ink)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-5 py-4 sm:px-8">
              <div>
                <h2 id="cms-admin-title" className="type-body font-medium text-[var(--color-ink)]">
                  Панель управления контентом (Runtime CMS)
                </h2>
                <p className="type-sm text-[var(--color-muted)]">
                  Редактирование проектов, тарифов, контактов, 152-ФЗ и интеграций без пересборки кода
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть панель управления"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors duration-150 hover:bg-[var(--color-surface)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!unlocked ? (
              <form
                onSubmit={handlePinSubmit}
                className="mx-auto my-12 w-full max-w-sm space-y-5 px-5"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="type-body font-medium text-[var(--color-ink)]">
                    Вход в панель студии
                  </h3>
                  <p className="type-sm mt-1 text-[var(--color-muted)]">
                    Введите PIN-код администратора (демо-код по умолчанию: <strong className="tabular-nums text-[var(--color-ink)]">2026</strong>).
                  </p>
                </div>
                <div>
                  <label htmlFor="admin-pin-input" className="type-sm block font-medium">
                    PIN-код
                  </label>
                  <input
                    id="admin-pin-input"
                    type="password"
                    inputMode="numeric"
                    autoFocus
                    value={pinInput}
                    onChange={(event) => {
                      setPinInput(event.target.value)
                      setPinError('')
                    }}
                    placeholder="2026"
                    className={inputClass}
                  />
                  {pinError && (
                    <p role="alert" className="type-sm mt-2 text-[var(--color-error)]">
                      {pinError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="type-sm inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full bg-[var(--color-ink)] px-6 font-medium text-[var(--color-on-dark)] transition-colors duration-150 hover:bg-[var(--color-ink-hover)]"
                >
                  Войти в CMS
                </button>
              </form>
            ) : (
              <>
                {/* Tab Bar */}
                <div
                  role="tablist"
                  aria-label="Разделы CMS"
                  className="flex shrink-0 overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-5 sm:px-8"
                >
                  {(
                    [
                      ['projects', `Проекты (${content.projects.length})`],
                      ['calculator', 'Тарифы'],
                      ['contacts', 'Контакты и 152-ФЗ'],
                      ['integrations', 'Интеграции и Метрика'],
                      ['leads', `Заявки (${leads.length})`],
                    ] as const
                  ).map(([tabId, label]) => (
                    <button
                      key={tabId}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tabId}
                      onClick={() =>
                        tabId === 'leads' ? openLeadsTab() : setActiveTab(tabId)
                      }
                      className={`type-sm min-h-[48px] shrink-0 cursor-pointer border-b-2 px-4 font-medium transition-colors duration-150 ${
                        activeTab === tabId
                          ? 'border-[var(--color-ink)] text-[var(--color-ink)]'
                          : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Tab Body */}
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
                  {activeTab === 'projects' && activeProject && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      {/* Project list */}
                      <div className="space-y-2 lg:col-span-4">
                        <div className="flex items-center justify-between pb-2">
                          <span className="type-sm font-medium text-[var(--color-ink)]">
                            Список кейсов
                          </span>
                          <button
                            type="button"
                            onClick={handleAddProject}
                            className="type-sm inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-[var(--color-border-strong)] px-3 font-medium transition-colors hover:bg-[var(--color-surface)]"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Добавить</span>
                          </button>
                        </div>

                        {content.projects.map((proj, idx) => (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => setSelectedProjectIdx(idx)}
                            className={`flex w-full cursor-pointer items-center justify-between border px-3.5 py-3 text-left transition-colors ${
                              idx === safeProjectIdx
                                ? 'border-[var(--color-ink)] bg-[var(--color-surface)]'
                                : 'border-[var(--color-border)] hover:bg-[var(--color-surface)]/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="type-sm truncate font-medium text-[var(--color-ink)]">
                                {proj.title}
                              </p>
                              <p className="type-sm tabular-nums text-[var(--color-muted)]">
                                {proj.area} м² · {proj.location} · {proj.year}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Selected Project Editor */}
                      <div className="space-y-4 border-t border-[var(--color-border)] pt-5 lg:col-span-8 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                        <div className="flex items-center justify-between">
                          <h3 className="type-body font-medium">
                            Редактирование: {activeProject.title}
                          </h3>
                          {content.projects.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(safeProjectIdx)}
                              className="type-sm inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-2.5 text-[var(--color-error)] hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Удалить проект</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="type-sm block font-medium">
                            Название проекта
                            <input
                              type="text"
                              value={activeProject.title}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, { title: e.target.value })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Категория
                            <input
                              type="text"
                              value={activeProject.category}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  category: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Площадь, м²
                            <input
                              type="number"
                              value={activeProject.area}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  area: Number(e.target.value) || 0,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Локация
                            <input
                              type="text"
                              value={activeProject.location}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  location: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Год реализации
                            <input
                              type="number"
                              value={activeProject.year}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  year: Number(e.target.value) || 2026,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Срок работы
                            <input
                              type="text"
                              value={activeProject.duration}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  duration: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                        </div>

                        <label className="type-sm block font-medium">
                          Обложка (путь `images/...` или URL)
                          <input
                            type="text"
                            value={activeProject.image}
                            onChange={(e) =>
                              updateProject(safeProjectIdx, { image: e.target.value })
                            }
                            className={inputClass}
                          />
                        </label>

                        <label className="type-sm block font-medium">
                          Краткое описание
                          <textarea
                            rows={2}
                            value={activeProject.summary}
                            onChange={(e) =>
                              updateProject(safeProjectIdx, { summary: e.target.value })
                            }
                            className={inputClass}
                          />
                        </label>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="type-sm block font-medium">
                            Задача
                            <textarea
                              rows={3}
                              value={activeProject.challenge}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  challenge: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Архитектурное решение
                            <textarea
                              rows={3}
                              value={activeProject.solution}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  solution: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                        </div>

                        <label className="type-sm block font-medium">
                          Ключевые материалы (через запятую)
                          <input
                            type="text"
                            value={activeProject.materials.join(', ')}
                            onChange={(e) =>
                              updateProject(safeProjectIdx, {
                                materials: e.target.value
                                  .split(',')
                                  .map((item) => item.trim())
                                  .filter(Boolean),
                              })
                            }
                            className={inputClass}
                          />
                        </label>

                        {/* Gallery items */}
                        <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
                          <div className="flex items-center justify-between">
                            <span className="type-sm font-medium">
                              Галерея интерьеров ({activeProject.gallery.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateProject(safeProjectIdx, {
                                  gallery: [
                                    ...activeProject.gallery,
                                    {
                                      url: 'images/p1-kitchen.jpg',
                                      caption: 'Новый ракурс',
                                      alt: activeProject.title,
                                    },
                                  ],
                                })
                              }
                              className="type-sm inline-flex min-h-[34px] cursor-pointer items-center gap-1 border border-[var(--color-border-strong)] px-2.5"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Добавить фото</span>
                            </button>
                          </div>

                          {activeProject.gallery.map((media, mediaIdx) => (
                            <div
                              key={mediaIdx}
                              className="grid grid-cols-1 gap-2 border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 sm:grid-cols-12"
                            >
                              <input
                                type="text"
                                aria-label="URL фотографии"
                                value={media.url}
                                onChange={(e) => {
                                  const nextGallery = activeProject.gallery.map(
                                    (g, gi) =>
                                      gi === mediaIdx
                                        ? { ...g, url: e.target.value }
                                        : g
                                  )
                                  updateProject(safeProjectIdx, {
                                    gallery: nextGallery,
                                  })
                                }}
                                placeholder="images/..."
                                className={`${inputClass} mt-0 sm:col-span-5`}
                              />
                              <input
                                type="text"
                                aria-label="Подпись к фото"
                                value={media.caption}
                                onChange={(e) => {
                                  const nextGallery = activeProject.gallery.map(
                                    (g, gi) =>
                                      gi === mediaIdx
                                        ? { ...g, caption: e.target.value }
                                        : g
                                  )
                                  updateProject(safeProjectIdx, {
                                    gallery: nextGallery,
                                  })
                                }}
                                placeholder="Подпись ракурса"
                                className={`${inputClass} mt-0 sm:col-span-6`}
                              />
                              <button
                                type="button"
                                disabled={activeProject.gallery.length <= 1}
                                onClick={() => {
                                  const nextGallery = activeProject.gallery.filter(
                                    (_, gi) => gi !== mediaIdx
                                  )
                                  updateProject(safeProjectIdx, {
                                    gallery: nextGallery,
                                  })
                                }}
                                aria-label="Удалить фото из галереи"
                                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center text-[var(--color-error)] disabled:opacity-35 sm:col-span-1"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Floor plan editor */}
                        <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
                          <span className="type-sm block font-medium">
                            Архитектурная планировка (2D)
                          </span>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label className="type-sm block">
                              Файл / URL планировки
                              <input
                                type="text"
                                value={activeProject.floorPlan.url}
                                onChange={(e) =>
                                  updateProject(safeProjectIdx, {
                                    floorPlan: {
                                      ...activeProject.floorPlan,
                                      url: e.target.value,
                                    },
                                  })
                                }
                                className={inputClass}
                              />
                            </label>
                            <label className="type-sm block">
                              Заголовок чертежа
                              <input
                                type="text"
                                value={activeProject.floorPlan.caption}
                                onChange={(e) =>
                                  updateProject(safeProjectIdx, {
                                    floorPlan: {
                                      ...activeProject.floorPlan,
                                      caption: e.target.value,
                                    },
                                  })
                                }
                                className={inputClass}
                              />
                            </label>
                          </div>
                          <label className="type-sm block">
                            Экспликация помещений
                            <input
                              type="text"
                              value={activeProject.floorPlan.specs}
                              onChange={(e) =>
                                updateProject(safeProjectIdx, {
                                  floorPlan: {
                                    ...activeProject.floorPlan,
                                    specs: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'calculator' && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="type-body font-medium">
                          Базовые ставки пакетов (₽ / м²)
                        </h3>
                        <div className="mt-4 space-y-4">
                          {content.calculator.packages.map((pkg, idx) => (
                            <div
                              key={pkg.id}
                              className="grid grid-cols-1 gap-4 border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 sm:grid-cols-12"
                            >
                              <label className="type-sm block font-medium sm:col-span-4">
                                Название пакета
                                <input
                                  type="text"
                                  value={pkg.label}
                                  onChange={(e) => {
                                    const packages = content.calculator.packages.map(
                                      (p, pi) =>
                                        pi === idx
                                          ? { ...p, label: e.target.value }
                                          : p
                                    )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        packages,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                              <label className="type-sm block font-medium sm:col-span-3">
                                Ставка, ₽ / м²
                                <input
                                  type="number"
                                  step={100}
                                  value={pkg.baseRatePerSqm}
                                  onChange={(e) => {
                                    const packages = content.calculator.packages.map(
                                      (p, pi) =>
                                        pi === idx
                                          ? {
                                              ...p,
                                              baseRatePerSqm:
                                                Number(e.target.value) || 0,
                                            }
                                          : p
                                    )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        packages,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                              <label className="type-sm block font-medium sm:col-span-2">
                                Баз. недель
                                <input
                                  type="number"
                                  value={pkg.baseWeeks}
                                  onChange={(e) => {
                                    const packages = content.calculator.packages.map(
                                      (p, pi) =>
                                        pi === idx
                                          ? {
                                              ...p,
                                              baseWeeks: Number(e.target.value) || 1,
                                            }
                                          : p
                                    )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        packages,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                              <label className="type-sm block font-medium sm:col-span-3">
                                + нед. на 100 м²
                                <input
                                  type="number"
                                  step={0.1}
                                  value={pkg.weeksPer100Sqm}
                                  onChange={(e) => {
                                    const packages = content.calculator.packages.map(
                                      (p, pi) =>
                                        pi === idx
                                          ? {
                                              ...p,
                                              weeksPer100Sqm:
                                                Number(e.target.value) || 0,
                                            }
                                          : p
                                    )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        packages,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                              <label className="type-sm block font-medium sm:col-span-12">
                                Описание пакета
                                <input
                                  type="text"
                                  value={pkg.description}
                                  onChange={(e) => {
                                    const packages = content.calculator.packages.map(
                                      (p, pi) =>
                                        pi === idx
                                          ? { ...p, description: e.target.value }
                                          : p
                                    )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        packages,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[var(--color-border)] pt-6">
                        <h3 className="type-body font-medium">
                          Коэффициенты по типам объектов
                        </h3>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                          {content.calculator.objectTypes.map((type, idx) => (
                            <div
                              key={type.id}
                              className="space-y-3 border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                            >
                              <p className="type-sm font-medium">{type.label}</p>
                              <label className="type-sm block">
                                Множитель цены
                                <input
                                  type="number"
                                  step={0.05}
                                  value={type.multiplier}
                                  onChange={(e) => {
                                    const objectTypes =
                                      content.calculator.objectTypes.map((o, oi) =>
                                        oi === idx
                                          ? {
                                              ...o,
                                              multiplier:
                                                Number(e.target.value) || 1,
                                            }
                                          : o
                                      )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        objectTypes,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                              <label className="type-sm block">
                                Множитель срока
                                <input
                                  type="number"
                                  step={0.05}
                                  value={type.timeFactor}
                                  onChange={(e) => {
                                    const objectTypes =
                                      content.calculator.objectTypes.map((o, oi) =>
                                        oi === idx
                                          ? {
                                              ...o,
                                              timeFactor:
                                                Number(e.target.value) || 1,
                                            }
                                          : o
                                      )
                                    onUpdateContent({
                                      ...content,
                                      calculator: {
                                        ...content.calculator,
                                        objectTypes,
                                      },
                                    })
                                  }}
                                  className={inputClass}
                                />
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'contacts' && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="type-body font-medium">Контакты студии и соцсети</h3>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="type-sm block font-medium">
                            Телефон (отображаемый)
                            <input
                              type="text"
                              value={content.contacts.phone}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    phone: e.target.value,
                                    phoneHref: e.target.value.replace(/[^\d+]/g, ''),
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Email студии
                            <input
                              type="email"
                              value={content.contacts.email}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    email: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Город / заголовок адреса
                            <input
                              type="text"
                              value={content.contacts.city}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    city: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Адрес офиса
                            <input
                              type="text"
                              value={content.contacts.address}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    address: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium sm:col-span-2">
                            Режим работы
                            <input
                              type="text"
                              value={content.contacts.workingHours}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    workingHours: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Telegram URL
                            <input
                              type="url"
                              value={content.contacts.socials.telegram}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    socials: {
                                      ...content.contacts.socials,
                                      telegram: e.target.value,
                                    },
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            WhatsApp URL
                            <input
                              type="url"
                              value={content.contacts.socials.whatsapp}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    socials: {
                                      ...content.contacts.socials,
                                      whatsapp: e.target.value,
                                    },
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Pinterest URL
                            <input
                              type="url"
                              value={content.contacts.socials.pinterest}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    socials: {
                                      ...content.contacts.socials,
                                      pinterest: e.target.value,
                                    },
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Behance URL
                            <input
                              type="url"
                              value={content.contacts.socials.behance}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  contacts: {
                                    ...content.contacts,
                                    socials: {
                                      ...content.contacts.socials,
                                      behance: e.target.value,
                                    },
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="border-t border-[var(--color-border)] pt-6">
                        <h3 className="type-body font-medium">
                          Юридические реквизиты и 152-ФЗ
                        </h3>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="type-sm block font-medium sm:col-span-2">
                            Наименование юридического лица / ИП
                            <input
                              type="text"
                              value={content.legal.entityName}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: {
                                    ...content.legal,
                                    entityName: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            ИНН
                            <input
                              type="text"
                              placeholder="Укажите реальный ИНН юрлица / ИП"
                              value={content.legal.inn}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: { ...content.legal, inn: e.target.value },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            ОГРН / ОГРНИП
                            <input
                              type="text"
                              placeholder="Укажите реальный ОГРН / ОГРНИП"
                              value={content.legal.ogrn}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: { ...content.legal, ogrn: e.target.value },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium sm:col-span-2">
                            Юридический адрес
                            <input
                              type="text"
                              placeholder="119034, г. Москва, ..."
                              value={content.legal.legalAddress}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: {
                                    ...content.legal,
                                    legalAddress: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium sm:col-span-2">
                            Подпись в футере, пока ИНН/ОГРН не заполнены
                            <input
                              type="text"
                              value={content.legal.showcaseNotice ?? ''}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: {
                                    ...content.legal,
                                    showcaseNotice: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Email по вопросам 152-ФЗ
                            <input
                              type="email"
                              value={content.legal.privacyEmail}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: {
                                    ...content.legal,
                                    privacyEmail: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="type-sm block font-medium">
                            Дата редакции Политики
                            <input
                              type="text"
                              value={content.legal.policyUpdatedDate}
                              onChange={(e) =>
                                onUpdateContent({
                                  ...content,
                                  legal: {
                                    ...content.legal,
                                    policyUpdatedDate: e.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'integrations' && (
                    <div className="space-y-8">
                      <div className="border border-[var(--color-border)] bg-[var(--color-canvas)] p-4">
                        <p className="type-sm text-[var(--color-ink)]">
                          Статус доставки заявок:{' '}
                          <strong>
                            {hasLiveIntegrations(content.integrations)
                              ? 'Активна сетевая отправка'
                              : 'Локальный журнал CMS (укажите Telegram-бота или Webhook ниже)'}
                          </strong>
                        </p>
                        <p className="type-sm mt-1 text-[var(--color-muted)]">
                          Яндекс.Метрика:{' '}
                          {getActiveMetrikaId()
                            ? `активен счетчик № ${getActiveMetrikaId()}`
                            : isValidMetrikaId(content.integrations.yandexMetrikaId)
                              ? `будет подключен счетчик № ${content.integrations.yandexMetrikaId}`
                              : 'не подключена (укажите ID счетчика)'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="type-sm block font-medium">
                          Telegram Bot Token (@BotFather)
                          <input
                            type="text"
                            placeholder="123456789:ABCdef..."
                            value={content.integrations.telegramBotToken}
                            onChange={(e) =>
                              onUpdateContent({
                                ...content,
                                integrations: {
                                  ...content.integrations,
                                  telegramBotToken: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className="type-sm block font-medium">
                          Telegram Chat ID (личный или группы)
                          <input
                            type="text"
                            placeholder="-1001234567890"
                            value={content.integrations.telegramChatId}
                            onChange={(e) =>
                              onUpdateContent({
                                ...content,
                                integrations: {
                                  ...content.integrations,
                                  telegramChatId: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className="type-sm block font-medium sm:col-span-2">
                          Telegram Proxy URL (опционально: Cloudflare Worker / сервер для скрытия токена)
                          <input
                            type="url"
                            placeholder="https://leads.your-domain.ru/telegram"
                            value={content.integrations.telegramProxyUrl}
                            onChange={(e) =>
                              onUpdateContent({
                                ...content,
                                integrations: {
                                  ...content.integrations,
                                  telegramProxyUrl: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className="type-sm block font-medium sm:col-span-2">
                          Webhook / Email / CRM URL (Formspree, Web3Forms, Bitrix24, amoCRM, Make, n8n)
                          <input
                            type="url"
                            placeholder="https://formspree.io/f/xxxxxxx"
                            value={content.integrations.webhookUrl}
                            onChange={(e) =>
                              onUpdateContent({
                                ...content,
                                integrations: {
                                  ...content.integrations,
                                  webhookUrl: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className="type-sm block font-medium">
                          ID счетчика Яндекс.Метрики
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="98765432"
                            value={content.integrations.yandexMetrikaId}
                            onChange={(e) =>
                              onUpdateContent({
                                ...content,
                                integrations: {
                                  ...content.integrations,
                                  yandexMetrikaId: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className="type-sm block font-medium">
                          PIN-код Панели управления
                          <input
                            type="text"
                            value={content.integrations.adminPin}
                            onChange={(e) =>
                              onUpdateContent({
                                ...content,
                                integrations: {
                                  ...content.integrations,
                                  adminPin: e.target.value,
                                },
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 border-t border-[var(--color-border)] pt-5">
                        <button
                          type="button"
                          disabled={testingDelivery}
                          onClick={handleTestIntegrations}
                          className="type-sm inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[var(--color-ink)] px-5 font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-ink)] hover:text-[var(--color-on-dark)] disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {testingDelivery
                              ? 'Проверяем...'
                              : 'Отправить тестовую заявку'}
                          </span>
                        </button>
                        {testStatus && (
                          <p className="type-sm text-[var(--color-ink)]">{testStatus}</p>
                        )}
                      </div>

                      {/* Recent analytics goals */}
                      <div className="border-t border-[var(--color-border)] pt-5">
                        <h4 className="type-sm font-medium text-[var(--color-ink)]">
                          Отслеживаемые цели Яндекс.Метрики (последние события сессии)
                        </h4>
                        <div className="mt-2.5 max-h-40 overflow-y-auto border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
                          {getRecentAnalyticsEvents().length === 0 ? (
                            <p className="type-sm text-[var(--color-muted)]">
                              События еще не срабатывали в этой сессии.
                            </p>
                          ) : (
                            <ul className="space-y-1.5">
                              {getRecentAnalyticsEvents().map((ev, idx) => (
                                <li
                                  key={`${ev.timestamp}-${idx}`}
                                  className="type-sm flex justify-between gap-4 tabular-nums text-[var(--color-muted)]"
                                >
                                  <span className="font-medium text-[var(--color-ink)]">
                                    {ev.goal}
                                  </span>
                                  <span>
                                    {new Date(ev.timestamp).toLocaleTimeString('ru-RU')}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'leads' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="type-body font-medium">
                          Журнал заявок ({leads.length})
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {leads.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={handleDownloadLeadsCsv}
                                className="type-sm inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 border border-[var(--color-border-strong)] px-3.5 font-medium hover:bg-[var(--color-surface)]"
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Экспорт CSV</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  clearStoredLeads()
                                  setLeads([])
                                }}
                                className="type-sm inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 border border-[var(--color-border)] px-3.5 text-[var(--color-error)] hover:bg-[var(--color-surface)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Очистить</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {leads.length === 0 ? (
                        <p className="type-sm border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 text-[var(--color-muted)]">
                          Заявок пока нет. Все обращения с сайта автоматически сохраняются здесь и отправляются в настроенные каналы (Telegram / Webhook).
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {leads.map((lead) => (
                            <div
                              key={lead.id}
                              className="border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="type-body font-medium text-[var(--color-ink)]">
                                  {lead.name} · {lead.contact} · {lead.area} м²
                                </p>
                                <span className="type-sm tabular-nums text-[var(--color-muted)]">
                                  {new Date(lead.createdAt).toLocaleString('ru-RU')}
                                </span>
                              </div>
                              {(lead.quoteSummary || lead.note) && (
                                <p className="type-sm mt-1.5 text-[var(--color-muted-surface)]">
                                  {[lead.quoteSummary, lead.note]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                              <p className="type-sm mt-2 text-[var(--color-muted)]">
                                Каналы: {lead.channels.join(', ')} · 152-ФЗ:{' '}
                                {lead.consentAccepted ? 'подтверждено' : 'нет'}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Sticky Footer Publish Bar */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 sm:px-8">
                  <p className="type-sm text-[var(--color-muted-surface)]">
                    Изменения применяются сразу в предпросмотре. Для публикации всем посетителям замените{' '}
                    <code className="text-[var(--color-ink)]">content.json</code> на сервере или в ветке{' '}
                    <code className="text-[var(--color-ink)]">gh-pages</code>.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {hasDraft && (
                      <button
                        type="button"
                        onClick={onResetDraft}
                        className="type-sm inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-[var(--color-border-strong)] px-4 font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-canvas)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Сбросить</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="type-sm inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-[var(--color-border-strong)] px-4 font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-canvas)]"
                    >
                      {copiedJson ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Копировать JSON</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadJson}
                      className="type-sm inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-5 font-medium text-[var(--color-on-dark)] transition-colors hover:bg-[var(--color-ink-hover)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Скачать content.json</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
