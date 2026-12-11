import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { CleverkorMascot3D } from './CleverkorMascot3D'
import { usePlatform } from '../context/PlatformContext'
import { userService } from '../services/userService'

type TutorialPage = 'home' | 'learn' | 'homeGuest' | 'learnGuest'

interface TutorialStep {
  title: string
  text: string
  target: string
}

interface SafeInsets {
  rawTop: number
  rawLeft: number
  rawBottom: number
  top: number
  left: number
  right: number
  bottom: number
}

interface HighlightRect {
  top: number
  left: number
  width: number
  height: number
  clippedTop: boolean
  clippedBottom: boolean
}

interface PanelPlacement {
  style: React.CSSProperties
  compact: boolean
}

const TUTORIALS: Record<TutorialPage, { label: string; steps: TutorialStep[] }> = {
  home: {
    label: 'Inicio',
    steps: [
      {
        title: 'Tu punto de partida',
        text: 'Aquí ves tu siguiente lección, tu avance general del curso y el botón para continuar justo donde te quedaste.',
        target: '[data-tour="home-lesson"]',
      },
      {
        title: 'Temas del curso',
        text: 'Revisa cuánto llevas de cada uno de los seis temas y entra al mapa completo cuando quieras.',
        target: '[data-tour="home-topics"]',
      },
      {
        title: 'Ficha de tu lección',
        text: 'Consulta el objetivo, el nivel y los conceptos clave de la lección que sigue antes de abrirla.',
        target: '[data-tour="home-details"]',
      },
      {
        title: 'Hazlo tuyo',
        text: 'Desde aquí puedes personalizar tu inicio, elegir temas visuales y ajustar la plataforma a tu estilo.',
        target: '[data-tour="home-customize"]',
      },
    ],
  },
  homeGuest: {
    label: 'Inicio',
    steps: [
      {
        title: 'Bienvenido a CleverKor',
        text: 'Aquí aprendes trading, blockchain y finanzas digitales con un curso de 6 temas y 25 lecciones junto a Kor.',
        target: '[data-tour="home-guest-hero"]',
      },
      {
        title: 'Empieza por la primera lección',
        text: 'El Tema 1 abre el camino con los fundamentos. Desde aquí puedes ir directo al mapa de aprendizaje.',
        target: '[data-tour="home-guest-first-lesson"]',
      },
      {
        title: 'El temario completo',
        text: 'Revisa los seis temas y todas las lecciones que vas a dominar antes de empezar.',
        target: '[data-tour="home-topics"]',
      },
      {
        title: 'Crea tu cuenta gratis',
        text: 'Con tu cuenta guardas tu avance lección por lección y puedes personalizar toda la plataforma.',
        target: '[data-tour="home-guest-cta"]',
      },
    ],
  },
  learn: {
    label: 'Aprender',
    steps: [
      {
        title: 'Tu curso y avance',
        text: 'Aquí ves el resumen del curso, cuántas lecciones llevas completadas y el botón para continuar donde te quedaste.',
        target: '[data-tour="learn-hero"]',
      },
      {
        title: 'Tu mapa de mundos',
        text: 'Cada tema es un mundo. Mueve a Kor con las flechas o haciendo clic, entra con Enter y sal con Esc. La flecha amarilla marca dónde te toca.',
        target: '[data-tour="learn-map"]',
      },
      {
        title: 'Tu progreso general',
        text: 'Sigue tu porcentaje completado y revisa cuál es exactamente la siguiente lección en tu camino.',
        target: '[data-tour="learn-progress"]',
      },
      {
        title: 'Tema por tema',
        text: 'En esta lista ves cuánto llevas avanzado en cada uno de los seis temas del curso.',
        target: '[data-tour="learn-topics"]',
      },
    ],
  },
  learnGuest: {
    label: 'Aprender',
    steps: [
      {
        title: 'El curso completo',
        text: 'Aquí ves cuántos temas y lecciones tiene el curso y por dónde empieza tu recorrido.',
        target: '[data-tour="learn-hero"]',
      },
      {
        title: 'El mapa de mundos',
        text: 'Pasea con Kor por los mundos del curso. Para jugar una lección y guardar tu avance necesitas una cuenta gratis.',
        target: '[data-tour="learn-map"]',
      },
      {
        title: 'Los seis temas',
        text: 'Consulta el orden completo del temario, desde economía y mercados hasta finanzas descentralizadas.',
        target: '[data-tour="learn-topics"]',
      },
    ],
  },
}

const PATHS: Record<string, 'home' | 'learn'> = {
  '/': 'home',
  '/aprender': 'learn',
}

const SPOTLIGHT_PADDING = 8
const VIEWPORT_MARGIN = 12
const PANEL_GAP = 16
const MIN_SIDE_PANEL_WIDTH = 290

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const getSafeInsets = (): SafeInsets => {
  let rawTop = 0
  let rawLeft = 0
  let rawBottom = 0

  const header = document.querySelector<HTMLElement>('header.nav-shell')
  if (header) {
    const rect = header.getBoundingClientRect()
    if (rect.height > 0 && rect.bottom > 0) rawTop = Math.ceil(rect.bottom)
  }

  const rail = document.querySelector<HTMLElement>('aside.nav-rail')
  if (rail) {
    const rect = rail.getBoundingClientRect()
    if (rect.width > 0 && rect.right > 0) rawLeft = Math.ceil(rect.right)
  }

  const mobileNav = document.querySelector<HTMLElement>('.nav-shell nav[aria-label="Navegación principal"]')
  if (mobileNav) {
    const style = window.getComputedStyle(mobileNav)
    if (style.position === 'fixed') {
      const rect = mobileNav.getBoundingClientRect()
      if (rect.height > 0 && rect.top < window.innerHeight) {
        rawBottom = Math.ceil(window.innerHeight - rect.top)
      }
    }
  }

  return {
    rawTop,
    rawLeft,
    rawBottom,
    top: rawTop + VIEWPORT_MARGIN,
    left: rawLeft + VIEWPORT_MARGIN,
    right: VIEWPORT_MARGIN,
    bottom: rawBottom + VIEWPORT_MARGIN,
  }
}

const findVisibleElement = (selector: string): HTMLElement | null => {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) return null
  const rect = element.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return null
  return element
}

const computeHighlightRect = (element: HTMLElement, insets: SafeInsets): HighlightRect | null => {
  const rect = element.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (rect.width === 0 && rect.height === 0) return null

  const minTop = insets.rawTop + 6
  const maxBottom = vh - insets.rawBottom - 6
  const minLeft = insets.rawLeft + 6
  const maxRight = vw - 6

  if (rect.bottom <= minTop || rect.top >= maxBottom || rect.right <= minLeft || rect.left >= maxRight) {
    return null
  }

  const rawTop = rect.top - SPOTLIGHT_PADDING
  const rawBottom = rect.bottom + SPOTLIGHT_PADDING
  const rawLeft = rect.left - SPOTLIGHT_PADDING
  const rawRight = rect.right + SPOTLIGHT_PADDING

  const top = clamp(rawTop, minTop, maxBottom)
  const bottom = clamp(rawBottom, top + 16, maxBottom)
  const left = clamp(rawLeft, minLeft, maxRight)
  const right = clamp(rawRight, left + 16, maxRight)

  return {
    top,
    left,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
    clippedTop: rawTop < minTop,
    clippedBottom: rawBottom > maxBottom,
  }
}

const computePanelPlacement = (
  highlight: HighlightRect | null,
  insets: SafeInsets,
  measuredHeight: number,
): PanelPlacement => {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const usableWidth = Math.max(260, vw - insets.left - insets.right)
  const defaultWidth = Math.min(440, usableWidth)
  const maxTop = Math.max(insets.top, vh - insets.bottom - measuredHeight)

  if (!highlight) {
    const maxLeft = Math.max(insets.left, vw - insets.right - defaultWidth)
    return {
      compact: defaultWidth < 360,
      style: {
        top: clamp(insets.top + (vh - insets.top - insets.bottom - measuredHeight) / 2, insets.top, maxTop),
        left: clamp(insets.left + (usableWidth - defaultWidth) / 2, insets.left, maxLeft),
        width: defaultWidth,
      },
    }
  }

  const highlightCenterX = highlight.left + highlight.width / 2
  const highlightCenterY = highlight.top + highlight.height / 2

  const availRight = vw - insets.right - (highlight.left + highlight.width + PANEL_GAP)
  const availLeft = highlight.left - PANEL_GAP - insets.left
  const availBelow = vh - insets.bottom - (highlight.top + highlight.height + PANEL_GAP)
  const availAbove = highlight.top - PANEL_GAP - insets.top

  if (availRight >= MIN_SIDE_PANEL_WIDTH) {
    const width = Math.min(420, availRight)
    return {
      compact: width < 360,
      style: {
        top: clamp(highlightCenterY - measuredHeight / 2, insets.top, maxTop),
        left: highlight.left + highlight.width + PANEL_GAP,
        width,
      },
    }
  }

  if (availLeft >= MIN_SIDE_PANEL_WIDTH) {
    const width = Math.min(420, availLeft)
    return {
      compact: width < 360,
      style: {
        top: clamp(highlightCenterY - measuredHeight / 2, insets.top, maxTop),
        left: highlight.left - PANEL_GAP - width,
        width,
      },
    }
  }

  if (availBelow >= measuredHeight) {
    const maxLeft = Math.max(insets.left, vw - insets.right - defaultWidth)
    return {
      compact: defaultWidth < 360,
      style: {
        top: highlight.top + highlight.height + PANEL_GAP,
        left: clamp(highlightCenterX - defaultWidth / 2, insets.left, maxLeft),
        width: defaultWidth,
      },
    }
  }

  if (availAbove >= measuredHeight) {
    const maxLeft = Math.max(insets.left, vw - insets.right - defaultWidth)
    return {
      compact: defaultWidth < 360,
      style: {
        top: highlight.top - PANEL_GAP - measuredHeight,
        left: clamp(highlightCenterX - defaultWidth / 2, insets.left, maxLeft),
        width: defaultWidth,
      },
    }
  }

  const cornerWidth = Math.min(360, usableWidth)
  const cornerLeft = Math.max(insets.left, vw - insets.right - cornerWidth)
  const cornerTop = Math.max(insets.top, vh - insets.bottom - measuredHeight)
  return {
    compact: true,
    style: {
      top: cornerTop,
      left: cornerLeft,
      width: cornerWidth,
    },
  }
}

const scrollTargetIntoView = (element: HTMLElement, insets: SafeInsets) => {
  const rect = element.getBoundingClientRect()
  const availableHeight = Math.max(200, window.innerHeight - insets.top - insets.bottom)
  const elementTop = window.scrollY + rect.top
  const panelReserve = 190

  const targetScrollY =
    rect.height + PANEL_GAP + panelReserve <= availableHeight
      ? Math.max(0, elementTop - insets.top - 8)
      : Math.max(0, elementTop - insets.top - 4)

  window.scrollTo({ top: targetScrollY, behavior: 'smooth' })
}

export const PageTutorial: React.FC = () => {
  const location = useLocation()
  const { user, isGuest } = usePlatform()
  const maskId = useId().replace(/:/g, '')

  const page = useMemo<TutorialPage | undefined>(() => {
    const params = new URLSearchParams(location.search)
    if (location.pathname === '/aprender' && params.get('view') === 'lesson') return undefined
    const base = PATHS[location.pathname]
    if (!base) return undefined
    return isGuest ? (`${base}Guest` as TutorialPage) : base
  }, [location.pathname, location.search, isGuest])

  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [activeSteps, setActiveSteps] = useState<TutorialStep[]>([])
  const [insets, setInsets] = useState<SafeInsets>(() => ({
    rawTop: 0,
    rawLeft: 0,
    rawBottom: 0,
    top: 12,
    left: 12,
    right: 12,
    bottom: 12,
  }))
  const [highlight, setHighlight] = useState<HighlightRect | null>(null)
  const [placement, setPlacement] = useState<PanelPlacement>({
    compact: false,
    style: { top: 120, left: 16, width: 420 },
  })
  const panelRef = useRef<HTMLElement>(null)

  const close = useCallback(() => {
    if (page) {
      localStorage.setItem(`clever_tutorial_${page}`, 'done')
      if (user.id && !isGuest) {
        userService.completeTutorial(user.id, page).catch(() => undefined)
      }
    }
    setIsOpen(false)
    setHighlight(null)
  }, [page, user.id, isGuest])

  const start = useCallback(() => {
    if (!page) return
    const configured = TUTORIALS[page].steps
    const available = configured.filter((item) => findVisibleElement(item.target) !== null)
    const nextSteps = available.length > 0 ? available : configured
    setActiveSteps(nextSteps)
    setStep(0)
    setIsOpen(true)
  }, [page])

  useEffect(() => {
    setIsOpen(false)
    setHighlight(null)
    if (!page || page !== 'learn') return
    if (localStorage.getItem(`clever_tutorial_${page}`) !== 'done') {
      const timer = window.setTimeout(start, 650)
      return () => window.clearTimeout(timer)
    }
  }, [page, location.key, start])

  const currentStep = activeSteps[step]

  const syncGeometry = useCallback(() => {
    if (!isOpen || !currentStep) return
    const nextInsets = getSafeInsets()
    setInsets(nextInsets)

    const targetElement = findVisibleElement(currentStep.target)
    const nextHighlight = targetElement ? computeHighlightRect(targetElement, nextInsets) : null
    setHighlight(nextHighlight)

    const measuredHeight = panelRef.current?.getBoundingClientRect().height || (window.innerWidth < 640 ? 188 : 168)
    setPlacement(computePanelPlacement(nextHighlight, nextInsets, measuredHeight))
  }, [isOpen, currentStep])

  useEffect(() => {
    if (!isOpen || !currentStep) return
    const nextInsets = getSafeInsets()
    const targetElement = findVisibleElement(currentStep.target)
    if (targetElement) scrollTargetIntoView(targetElement, nextInsets)
  }, [isOpen, currentStep, step])

  useLayoutEffect(() => {
    if (!isOpen || !currentStep) return
    syncGeometry()
    const raf = window.requestAnimationFrame(syncGeometry)
    const settleTimer = window.setTimeout(syncGeometry, 420)

    const onUpdate = () => syncGeometry()
    window.addEventListener('resize', onUpdate)
    window.addEventListener('scroll', onUpdate, true)

    const targetElement = findVisibleElement(currentStep.target)
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onUpdate) : null
    if (observer && targetElement) observer.observe(targetElement)
    if (observer && panelRef.current) observer.observe(panelRef.current)

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(settleTimer)
      window.removeEventListener('resize', onUpdate)
      window.removeEventListener('scroll', onUpdate, true)
      observer?.disconnect()
    }
  }, [isOpen, currentStep, step, syncGeometry])

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
      } else if (event.key === 'ArrowRight') {
        setStep((current) => Math.min(current + 1, Math.max(0, activeSteps.length - 1)))
      } else if (event.key === 'ArrowLeft') {
        setStep((current) => Math.max(0, current - 1))
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [close, isOpen, activeSteps.length])

  if (!page) return null
  const tutorial = TUTORIALS[page]

  const overlay =
    isOpen && currentStep && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed z-[35] pointer-events-none"
            style={{
              top: insets.rawTop,
              left: insets.rawLeft,
              right: 0,
              bottom: insets.rawBottom,
            }}
            role="presentation"
          >
            <style>{`@keyframes tutorial-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes tutorial-ring-pulse{0%,100%{box-shadow:0 0 0 3px color-mix(in srgb,var(--primary) 28%,transparent),0 0 22px color-mix(in srgb,var(--primary) 50%,transparent)}50%{box-shadow:0 0 0 6px color-mix(in srgb,var(--primary) 40%,transparent),0 0 30px color-mix(in srgb,var(--primary) 68%,transparent)}}@media(prefers-reduced-motion:reduce){.tutorial-highlight-ring,.tutorial-mascot-bob{animation:none!important}}`}</style>

            <svg className="pointer-events-auto absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <mask id={`tutorial-mask-${maskId}`}>
                  <rect width="100%" height="100%" fill="white" />
                  {highlight && (
                    <rect
                      x={highlight.left - insets.rawLeft}
                      y={highlight.top - insets.rawTop}
                      width={highlight.width}
                      height={highlight.height}
                      rx={16}
                      ry={16}
                      fill="black"
                    />
                  )}
                </mask>
              </defs>
              <rect
                width="100%"
                height="100%"
                fill="rgba(5, 10, 20, 0.56)"
                mask={`url(#tutorial-mask-${maskId})`}
              />
            </svg>

            {highlight && (
              <div
                aria-hidden="true"
                className="tutorial-highlight-ring pointer-events-none absolute border-[3px]"
                style={{
                  top: highlight.top - insets.rawTop,
                  left: highlight.left - insets.rawLeft,
                  width: highlight.width,
                  height: highlight.height,
                  borderColor: 'var(--primary)',
                  borderTopWidth: highlight.clippedTop ? 0 : 3,
                  borderBottomWidth: highlight.clippedBottom ? 0 : 3,
                  borderTopLeftRadius: highlight.clippedTop ? 0 : 16,
                  borderTopRightRadius: highlight.clippedTop ? 0 : 16,
                  borderBottomLeftRadius: highlight.clippedBottom ? 0 : 16,
                  borderBottomRightRadius: highlight.clippedBottom ? 0 : 16,
                  animation: 'tutorial-ring-pulse 1.8s ease-in-out infinite',
                }}
              />
            )}

            <section
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={`Tutorial de ${tutorial.label}: ${currentStep.title}`}
              style={{
                ...placement.style,
                borderColor: 'var(--primary)',
                backgroundColor: 'var(--surface)',
                boxShadow:
                  '0 0 0 4px color-mix(in srgb,var(--primary) 45%,transparent),0 0 30px color-mix(in srgb,var(--primary) 65%,transparent),0 18px 60px rgba(0,0,0,.55)',
              }}
              className={`pointer-events-auto fixed z-[1] flex items-center rounded-2xl border-2 ${
                placement.compact ? 'gap-2.5 p-3' : 'gap-3 p-4'
              }`}
            >
              <div
                className={`tutorial-mascot-bob shrink-0 animate-[tutorial-bob_2s_ease-in-out_infinite] ${
                  placement.compact ? 'h-20 w-16' : 'h-24 w-20 sm:h-28 sm:w-24'
                }`}
              >
                <CleverkorMascot3D height="100%" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                    {tutorial.label} · {step + 1} de {activeSteps.length}
                  </span>
                  <button
                    type="button"
                    onClick={close}
                    className="cursor-pointer rounded px-2 py-1 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
                  >
                    Omitir
                  </button>
                </div>
                <h2 className="text-sm font-bold text-[var(--text)]">{currentStep.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{currentStep.text}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setStep((value) => Math.max(0, value - 1))}
                    disabled={step === 0}
                    className="cursor-pointer rounded px-2 py-1 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <i className="fa-solid fa-arrow-left mr-1"></i>Anterior
                  </button>
                  <div className="flex gap-1">
                    {activeSteps.map((_, index) => (
                      <span
                        key={index}
                        className={`h-1.5 rounded-full transition-colors ${
                          placement.compact ? 'w-3' : 'w-4'
                        } ${index === step ? 'bg-[var(--primary)]' : 'bg-[var(--border)]'}`}
                      ></span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => (step === activeSteps.length - 1 ? close() : setStep((value) => value + 1))}
                    className="platform-btn-primary px-3 py-1.5 text-xs"
                  >
                    {step === activeSteps.length - 1 ? 'Terminar' : 'Siguiente'}
                    <i className="fa-solid fa-arrow-right ml-1"></i>
                  </button>
                </div>
              </div>
            </section>
          </div>,
          document.body,
        )
      : null

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          data-tutorial-launcher="true"
          onClick={start}
          className="fixed bottom-20 right-4 z-30 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] shadow-md transition hover:border-[var(--primary)] hover:text-[var(--primary)] md:bottom-6 md:right-6"
          aria-label={`Reproducir tutorial de ${tutorial.label}`}
        >
          <i className="fa-regular fa-circle-question text-[var(--primary)]"></i>
          <span>Tutorial</span>
        </button>
      )}
      {overlay}
    </>
  )
}
