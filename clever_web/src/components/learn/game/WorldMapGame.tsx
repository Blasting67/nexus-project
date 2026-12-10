import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MapEngine, type CourseData, type Direction, type FocusTarget, type MapMode, type MapNodeInfo, type MapSkin, type NodeStatus } from './mapEngine'
import { biomeFor } from './biomes'
import { futureWorldFor } from './futureKit'
import { darkWorldFor } from './darkKit'

export type { MapSkin }

/**
 * Mapa de lecciones jugable, estilo Super Mario 3D World.
 * Kor camina por islas (una por tema) y, dentro de cada una, de lección en lección.
 *  - Flechas / WASD: moverse  ·  Enter / Espacio: entrar  ·  Esc: volver al mapa general
 *  - Clic o toque en un punto: Kor camina hasta ahí; otro clic sobre el mismo punto: entrar
 */

interface GameLesson {
  title: string
  code?: string
  stageIndex: number
}

interface WorldMapGameProps {
  lessons: GameLesson[]
  stages: { title: string }[]
  statusOf: (index: number) => NodeStatus
  onOpenLesson: (index: number) => void
  isCourseDone: boolean
  completedCount: number
  /** Se muestra si el navegador no tiene WebGL */
  fallback?: React.ReactNode
  /**
   * Opcional: qué pasa en la meta de un mundo ya completado (por ejemplo, el examen del tema).
   * Devuelve null para el comportamiento normal (salir por la meta al mapa general).
   */
  topicGoal?: (topicIndex: number) => TopicGoal | null
  /** Aspecto del mapa: 'bosque' (predeterminado), 'futuro' o 'sombras' */
  skin?: MapSkin
}

export interface TopicGoal {
  title: string
  detail: string
  action: string
  onEnter: () => void
}

interface Focus {
  node: MapNodeInfo
  moving: boolean
}

interface SavedSpot {
  topic: number | null
  lesson: number | null
  done: number
  /** Kor estaba en la meta del mundo (p. ej. fue al examen) */
  goal?: boolean
}

const STORAGE_KEY = 'clever:mapa-mundos:v1'

const readSpot = (): SavedSpot | null => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SavedSpot) : null
  } catch {
    return null
  }
}

const writeSpot = (spot: SavedSpot) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(spot))
  } catch {
    // modo privado o storage lleno: no pasa nada, solo no recordamos la posición
  }
}

/** ¿Hay un modal abierto encima (tutorial, registro, tema terminado)? Entonces el mapa no roba las teclas */
const hasOpenDialog = () =>
  [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"], [role="alertdialog"]')].some((el) => {
    if (el.getAttribute('data-open') === 'false' || el.getAttribute('aria-hidden') === 'true') return false
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.05
  })

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

const usePrefersReducedMotion = () => {
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  return reduced
}

/** Ref que siempre apunta al último valor (para callbacks del motor sin re-crearlo) */
const useLatest = <T,>(value: T) => {
  const ref = useRef(value)
  useLayoutEffect(() => {
    ref.current = value
  })
  return ref
}

const hasWebGL = () => {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
  A: 'left',
  D: 'right',
  W: 'up',
  S: 'down',
}

const STATUS_TEXT: Record<NodeStatus, string> = {
  completed: 'Completada',
  current: 'Te toca',
  available: 'Disponible',
  locked: 'Bloqueada',
}

/** Interfaz de piedra y brasa para el reino de las sombras: carbón cálido, texto pergamino y acentos de fuego */
const DARK_UI = `
[data-skin="sombras"] .map-glass{background:rgba(24,22,28,.88)!important;border-color:rgba(214,170,110,.22)!important;color:#efe4cf!important;box-shadow:0 18px 40px -18px rgba(0,0,0,.85)!important}
[data-skin="sombras"] .map-glass [class~="text-[#111827]"]{color:#f3e9d6!important}
[data-skin="sombras"] .map-glass [class~="text-[#64748b]"],[data-skin="sombras"] .map-glass [class~="text-[#475569]"],[data-skin="sombras"] .map-glass [class~="text-[#334155]"]{color:#c9b998!important}
[data-skin="sombras"] .map-glass [class~="bg-[#111827]"]{background:#e8a54a!important;color:#1a1208!important;box-shadow:0 0 18px -4px #ff8a2a!important}
[data-skin="sombras"] .map-glass [class~="bg-[#e2e8f0]"]{background:rgba(255,235,200,.12)!important}
[data-skin="sombras"] .map-glass [class~="border-[#e2e8f0]"]{border-color:rgba(214,170,110,.3)!important;color:#efe4cf!important}
[data-skin="sombras"] .map-glass button:disabled{opacity:.45}
[data-skin="sombras"] .map-key{background:#26222b!important;border-color:#5a4a36!important;color:#efe4cf!important}
[data-skin="sombras"] .map-bubble{background:#1d1a20!important;color:#efe4cf!important;border-color:#e8a54a!important}
[data-skin="sombras"] .map-chip{background:rgba(24,22,28,.88)!important;color:#efe4cf!important;border-color:rgba(214,170,110,.35)!important}
[data-skin="sombras"] .map-chip[data-state="current"]{border-color:#ff9a3c!important;box-shadow:0 0 16px -4px #ff8a2a!important}
[data-skin="sombras"] .map-chip[data-state="completed"]{border-color:#e8a54a!important;color:#ffd79a!important}
[data-skin="sombras"] .map-chip[data-state="locked"]{opacity:.75;border-style:dashed!important}
`

/** Interfaz "cristal oscuro + neón" para la skin futuro (sobrescribe los colores claros) */
const FUTURE_UI = `
[data-skin="futuro"] .map-glass{background:rgba(10,12,36,.82)!important;border-color:rgba(160,180,255,.18)!important;color:#e6ebff!important;box-shadow:0 0 0 1px rgba(120,140,255,.15),0 18px 40px -18px rgba(0,0,0,.8)!important}
[data-skin="futuro"] .map-glass [class~="text-[#111827]"]{color:#f1f4ff!important}
[data-skin="futuro"] .map-glass [class~="text-[#64748b]"],[data-skin="futuro"] .map-glass [class~="text-[#475569]"],[data-skin="futuro"] .map-glass [class~="text-[#334155]"]{color:#a9b4dc!important}
[data-skin="futuro"] .map-glass [class~="bg-[#111827]"]{background:var(--map-accent)!important;color:#05061a!important;box-shadow:0 0 18px -2px var(--map-accent)!important}
[data-skin="futuro"] .map-glass [class~="bg-[#e2e8f0]"]{background:rgba(255,255,255,.12)!important}
[data-skin="futuro"] .map-glass [class~="border-[#e2e8f0]"]{border-color:rgba(160,180,255,.25)!important;color:#e6ebff!important}
[data-skin="futuro"] .map-glass button:disabled{opacity:.45}
[data-skin="futuro"] .map-key{background:#141a3d!important;border-color:#3a4677!important;color:#dfe6ff!important}
[data-skin="futuro"] .map-bubble{background:#0d1030!important;color:#e6ebff!important;border-color:var(--map-accent)!important;box-shadow:0 0 22px -6px var(--map-accent)!important}
[data-skin="futuro"] .map-chip{background:rgba(10,12,36,.85)!important;color:#e6ebff!important;border-color:rgba(160,180,255,.35)!important;backdrop-filter:blur(4px)}
[data-skin="futuro"] .map-chip[data-state="current"]{border-color:#7dd3fc!important;box-shadow:0 0 16px -2px #38bdf8!important}
[data-skin="futuro"] .map-chip[data-state="completed"]{border-color:#ffd23f!important;color:#ffe48a!important}
[data-skin="futuro"] .map-chip[data-state="locked"]{opacity:.7;border-style:dashed!important}
`

const Keycap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="map-key inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-[3px] border-[#cbd5e1] bg-white px-1.5 font-sans text-[11px] font-bold text-[#1f2937]">{children}</kbd>
)

export const WorldMapGame: React.FC<WorldMapGameProps> = ({ lessons, stages, statusOf, onOpenLesson, isCourseDone, completedCount, fallback, topicGoal, skin = 'bosque' }) => {
  const worldFor = skin === 'futuro' ? futureWorldFor : skin === 'sombras' ? darkWorldFor : biomeFor
  const reduced = usePrefersReducedMotion()
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const irisRef = useRef<HTMLDivElement>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<MapEngine | null>(null)
  const busyRef = useRef(false)
  const pendingEnterRef = useRef(false)
  const visibleRef = useRef(true)
  // Las flechas solo mueven a Kor después de que la persona usó el mapa (así no secuestramos el scroll de la página)
  const armedRef = useRef(false)
  const toastTimer = useRef(0)
  // Se lee una sola vez: el motor reescribe la posición en cuanto Kor aparece
  const [savedAtMount] = useState(readSpot)

  const [failed, setFailed] = useState(() => !hasWebGL())
  const [mode, setMode] = useState<MapMode>('overworld')
  const [worldTopic, setWorldTopic] = useState<number | null>(null)
  const [nodes, setNodes] = useState<MapNodeInfo[]>([])
  const [focus, setFocus] = useState<Focus | null>(null)
  const focusIdRef = useLatest<string | null>(focus?.node.id ?? null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // ---------- Datos del curso para el motor ----------
  const statuses = lessons.map((_, i) => statusOf(i))
  const signature = statuses.join(',')

  const course: CourseData = useMemo(() => {
    const topics = stages.map((stage, t) => {
      const own = lessons.map((lesson, i) => ({ lesson, i })).filter((item) => item.lesson.stageIndex === t)
      const st = own.map((item) => statuses[item.i])
      const done = st.filter((s) => s === 'completed').length
      const status: NodeStatus =
        st.length && done === st.length ? 'completed' : st.includes('current') ? 'current' : st.some((s) => s !== 'locked') ? 'available' : 'locked'
      return { title: stage.title, status, done, total: st.length }
    })
    return {
      topics,
      lessons: lessons.map((lesson, i) => ({ title: lesson.title, code: lesson.code || String(i + 1), topicIndex: lesson.stageIndex, status: statuses[i] })),
      isCourseDone,
    }
    // signature resume statuses (statusOf cambia de identidad en cada render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, stages, lessons, isCourseDone])

  const courseRef = useLatest(course)
  const completedRef = useLatest(completedCount)
  const openLessonRef = useLatest(onOpenLesson)
  const topicGoalRef = useLatest(topicGoal)

  // Dónde "te toca": la lección actual; si no hay (p. ej. falta un examen), la siguiente abierta o la última completada
  const resumeIndex = useMemo(() => {
    const list = course.lessons
    const current = list.findIndex((l) => l.status === 'current')
    if (current >= 0) return current
    const available = list.findIndex((l) => l.status === 'available')
    if (available >= 0) return available
    for (let i = list.length - 1; i >= 0; i--) if (list[i].status === 'completed') return i
    return 0
  }, [course])
  const resumeRef = useLatest(resumeIndex)

  const focusFor = useCallback(
    (topic: number): FocusTarget => {
      const c = courseRef.current
      const resume = resumeRef.current
      if (c.lessons[resume]?.topicIndex === topic && c.lessons[resume].status !== 'completed') return { lesson: resume }
      return { kind: 'start' }
    },
    [courseRef, resumeRef],
  )

  const showToast = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  // ---------- Transición de "iris" como en los juegos de plataformas ----------
  const iris = useCallback(
    async (between: () => void) => {
      const engine = engineRef.current
      const el = irisRef.current
      if (!engine) return
      busyRef.current = true
      try {
        if (reduced || !el || typeof el.animate !== 'function') {
          between()
          return
        }
        const place = () => {
          const p = engine.korScreen()
          el.style.left = `${p.x}px`
          el.style.top = `${p.y}px`
        }
        place()
        el.style.display = 'block'
        const big = `${Math.max(window.innerWidth, window.innerHeight) * 2.4}px`
        await el.animate([{ width: big, height: big }, { width: '0px', height: '0px' }], { duration: 520, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished
        between()
        await wait(160)
        place()
        await el.animate([{ width: '0px', height: '0px' }, { width: big, height: big }], { duration: 560, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished
        el.style.display = 'none'
      } finally {
        busyRef.current = false
      }
    },
    [reduced],
  )

  // ---------- Acciones ----------
  const enter = useCallback(async () => {
    const engine = engineRef.current
    if (!engine || busyRef.current) return
    if (engine.isWalking) {
      // Enter mientras camina: entra apenas llegue
      pendingEnterRef.current = true
      return
    }
    const action = engine.enterAction()
    if (action.type === 'blocked') {
      engine.refuse()
      showToast(action.message)
      return
    }
    if (action.type === 'world') {
      await iris(() => engine.showWorld(action.topicIndex, focusFor(action.topicIndex)))
      return
    }
    if (action.type === 'lesson') {
      writeSpot({ topic: engine.currentTopic, lesson: action.lessonIndex, done: completedRef.current })
      engine.cheer()
      if (!reduced) await wait(450)
      openLessonRef.current(action.lessonIndex)
      return
    }
    if (action.type === 'exit') {
      const goal = action.cleared ? topicGoalRef.current?.(action.topicIndex) : null
      if (goal) {
        writeSpot({ topic: engine.currentTopic, lesson: null, done: completedRef.current, goal: true })
        engine.cheer()
        if (!reduced) await wait(450)
        goal.onEnter()
        return
      }
      await iris(() => engine.showOverworld(action.topicIndex))
      if (action.cleared) {
        engine.cheer()
        const next = action.topicIndex + 1
        const c = courseRef.current
        if (c.topics[next] && c.topics[next].status !== 'locked') {
          await wait(reduced ? 200 : 1300)
          engine.walkToId(`world-${next}`)
        }
      }
    }
  }, [iris, reduced, showToast, focusFor, completedRef, courseRef, openLessonRef, topicGoalRef])

  const back = useCallback(async () => {
    const engine = engineRef.current
    if (!engine || busyRef.current || engine.currentMode !== 'world' || engine.currentTopic === null) return
    const topic = engine.currentTopic
    await iris(() => engine.showOverworld(topic))
  }, [iris])

  const clickNode = useCallback(
    (id: string) => {
      const engine = engineRef.current
      if (!engine || busyRef.current) return
      const already = engine.isWalking && focusIdRef.current === id
      pendingEnterRef.current = already
      if (engine.walkToId(id)) enter()
    },
    [enter, focusIdRef],
  )

  const enterRef = useLatest(enter)
  const clickRef = useLatest(clickNode)

  // ---------- Crear el motor ----------
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let engine: MapEngine
    try {
      engine = new MapEngine(
        stage,
        {
          onNodes: (m, topic, list) => {
            setMode(m)
            setWorldTopic(topic)
            setNodes(list)
          },
          onFocus: (node, moving) => {
            setFocus({ node, moving })
            if (!moving) {
              writeSpot({ topic: engine.currentTopic, lesson: node.lessonIndex, done: completedRef.current })
              if (pendingEnterRef.current) {
                pendingEnterRef.current = false
                window.setTimeout(() => enterRef.current(), 220)
              }
            }
          },
          onBlocked: (message) => showToast(message),
          onHover: (id) => setHovered(id),
        },
        reduced,
        skin,
      )
    } catch {
      queueMicrotask(() => setFailed(true))
      return
    }
    engineRef.current = engine
    engine.clickHandler = (id) => clickRef.current(id)
    engine.setKorLabel(bubbleRef.current)
    engine.setCourse(courseRef.current)

    // ¿Dónde aparece Kor? Donde lo dejaste; y si completaste algo, festeja y avanza solo.
    const c = courseRef.current
    const resume = resumeRef.current
    const resumeTopic = c.lessons[resume]?.topicIndex ?? 0
    const saved = savedAtMount
    const progressed = !!saved && completedRef.current > saved.done
    const timers: number[] = []
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, reduced ? Math.min(ms, 250) : ms))

    if (saved && saved.topic !== null && c.topics[saved.topic] && c.topics[saved.topic].status !== 'locked') {
      const topicDone = c.topics[saved.topic].status === 'completed'
      if (progressed && topicDone && resumeTopic !== saved.topic && !c.isCourseDone) {
        // Terminaste el mundo: sales al mapa general y Kor camina al siguiente
        engine.showOverworld(saved.topic)
        later(700, () => engine.cheer())
        if (c.topics[resumeTopic]?.status !== 'locked') {
          if (skin !== 'bosque') {
            // El siguiente mundo se construye frente a ti y luego Kor vuela hacia él
            later(1500, () => {
              const ms = engine.construct(`world-${resumeTopic}`)
              timers.push(window.setTimeout(() => engine.walkToId(`world-${resumeTopic}`), ms + 300))
            })
          } else later(2100, () => engine.walkToId(`world-${resumeTopic}`))
        }
      } else {
        const focusTarget: FocusTarget = saved.lesson !== null ? { lesson: saved.lesson } : saved.goal ? { kind: 'goal' } : focusFor(saved.topic)
        engine.showWorld(saved.topic, focusTarget)
        if (progressed) {
          later(600, () => engine.cheer())
          if (resumeTopic === saved.topic && saved.lesson !== resume) {
            if (skin !== 'bosque') {
              // La siguiente lección se construye: puente de luz + estructura, y Kor vuela hacia ella
              later(1500, () => {
                const ms = engine.construct(`lesson-${resume}`)
                timers.push(window.setTimeout(() => engine.walkToId(`lesson-${resume}`), ms + 300))
              })
            } else later(2000, () => engine.walkToId(`lesson-${resume}`))
          }
        }
      }
    } else {
      engine.showOverworld(c.isCourseDone ? c.topics.length - 1 : resumeTopic)
      if (progressed) later(600, () => engine.cheer())
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t))
      engine.dispose()
      engineRef.current = null
    }
    // Solo al montar: los cambios de progreso se aplican con refresh() abajo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skin])

  // Cambió el progreso con el mapa montado: reconstruye sin mover a Kor
  const firstCourse = useRef(true)
  useEffect(() => {
    if (firstCourse.current) {
      firstCourse.current = false
      return
    }
    const engine = engineRef.current
    if (!engine) return
    engine.setCourse(course)
    engine.refresh()
  }, [course])

  // ---------- Teclado ----------
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new IntersectionObserver(([entry]) => (visibleRef.current = entry.intersectionRatio >= 0.45), { threshold: [0, 0.45, 1] })
    observer.observe(wrap)

    const onKey = (event: KeyboardEvent) => {
      const engine = engineRef.current
      if (!engine || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      if (hasOpenDialog()) return
      const inside = wrap.contains(document.activeElement)
      const free = document.activeElement === document.body || document.activeElement === null
      if (inside) armedRef.current = true
      if (!inside && !(free && visibleRef.current && armedRef.current)) return

      const direction = KEY_DIRECTIONS[event.key]
      if (direction) {
        event.preventDefault()
        pendingEnterRef.current = false
        if (!busyRef.current) engine.move(direction)
        return
      }
      const onControl = target && inside && (target.tagName === 'BUTTON' || target.tagName === 'A')
      if ((event.key === 'Enter' || event.key === ' ') && !onControl) {
        event.preventDefault()
        enterRef.current()
        return
      }
      if (event.key === 'Escape' || event.key === 'Backspace') {
        if (engine.currentMode === 'world') {
          event.preventDefault()
          back()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      observer.disconnect()
      window.removeEventListener('keydown', onKey)
    }
  }, [back, enterRef])

  // ---------- Pantalla completa ----------
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === wrapRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = () => {
    const wrap = wrapRef.current
    if (!wrap) return
    if (document.fullscreenElement) document.exitFullscreen?.()
    else wrap.requestFullscreen?.().catch(() => undefined)
  }

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  if (failed) return <>{fallback ?? null}</>

  // ---------- Textos de la tarjeta ----------
  const focusNode = focus?.node ?? null
  const topicOf = (t: number) => course.topics[t]
  const biome = focusNode ? worldFor(focusNode.topicIndex) : worldFor(0)
  const currentWorld = worldTopic !== null ? worldFor(worldTopic) : null

  let eyebrow = ''
  let title = ''
  let detail = ''
  let action = ''
  let actionDisabled = false
  let progress: { done: number; total: number } | null = null
  if (focusNode) {
    const topic = topicOf(focusNode.topicIndex)
    if (focusNode.kind === 'world') {
      eyebrow = `Mundo ${focusNode.topicIndex + 1} · ${topic?.title ?? ''}`
      title = biome.name
      detail = biome.tagline
      progress = topic ? { done: topic.done, total: topic.total } : null
      actionDisabled = focusNode.status === 'locked'
      action = actionDisabled ? 'Mundo bloqueado' : topic?.status === 'completed' ? 'Volver a entrar' : 'Entrar al mundo'
    } else if (focusNode.kind === 'lesson' && focusNode.lessonIndex !== null) {
      const lesson = course.lessons[focusNode.lessonIndex]
      eyebrow = `Lección ${lesson.code} · ${STATUS_TEXT[focusNode.status]}`
      title = lesson.title
      detail = focusNode.status === 'locked' ? 'Completa las lecciones anteriores para desbloquearla.' : focusNode.status === 'completed' ? 'Ya la superaste. Puedes repasarla cuando quieras.' : 'Lista para jugar.'
      actionDisabled = focusNode.status === 'locked'
      action = actionDisabled ? 'Bloqueada' : focusNode.status === 'completed' ? 'Repasar lección' : 'Jugar lección'
    } else if (focusNode.kind === 'start') {
      eyebrow = 'Salida'
      title = 'Portal al mapa de mundos'
      detail = `Regresa al mapa general para elegir otro mundo.`
      action = 'Ir al mapa'
    } else {
      const remaining = topic ? topic.total - topic.done : 0
      const goal = focusNode.status !== 'locked' ? topicGoal?.(focusNode.topicIndex) : null
      eyebrow = 'Meta del mundo'
      title = goal ? goal.title : `Sello de ${topic?.title ?? 'tema'}`
      detail = focusNode.status === 'locked' ? `Te ${remaining === 1 ? 'falta 1 lección' : `faltan ${remaining} lecciones`} para alcanzar la meta.` : goal ? goal.detail : '¡Superaste este mundo! Sal por la meta para seguir tu aventura.'
      actionDisabled = focusNode.status === 'locked'
      action = actionDisabled ? 'Meta cerrada' : goal ? goal.action : '¡Salir por la meta!'
    }
  }

  const chipFor = (node: MapNodeInfo) => {
    const active = focusNode?.id === node.id || hovered === node.id
    const locked = node.status === 'locked'
    const base = `pointer-events-auto absolute left-0 top-0 before:absolute before:-inset-2 before:content-[''] flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-2.5 py-1 text-[12px] font-extrabold shadow-[0_6px_14px_-6px_rgba(0,0,0,.55)] transition-[box-shadow,background-color] duration-150 will-change-transform focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ffd23f] ${
      active ? 'ring-4 ring-white/70' : ''
    }`
    if (node.kind === 'world') {
      const b = worldFor(node.topicIndex)
      const topic = topicOf(node.topicIndex)
      return {
        className: `${base} ${locked ? 'border-white/70 bg-[#64748b] text-white' : 'border-white bg-white text-[#111827]'}`,
        content: (
          <>
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-black text-white"
              style={{ background: locked ? '#94a3b8' : node.status === 'completed' ? '#e3a92f' : b.ui }}
            >
              {node.status === 'completed' ? <i className="fa-solid fa-star text-[11px]"></i> : locked ? <i className="fa-solid fa-lock text-[10px]"></i> : node.topicIndex + 1}
            </span>
            <span>{b.name}</span>
            {topic && (
              <span className={`text-[11px] font-bold ${locked ? 'text-white/75' : 'text-[#64748b]'}`}>
                {topic.done}/{topic.total}
              </span>
            )}
          </>
        ),
        label: `Mundo ${node.topicIndex + 1}: ${b.name}, ${topic?.title ?? ''}. ${topic ? `${topic.done} de ${topic.total} lecciones.` : ''} ${locked ? 'Bloqueado.' : ''}`,
      }
    }
    if (node.kind === 'lesson' && node.lessonIndex !== null) {
      const lesson = course.lessons[node.lessonIndex]
      const icon = node.status === 'completed' ? 'fa-check' : node.status === 'current' ? 'fa-play' : locked ? 'fa-lock' : 'fa-circle-dot'
      return {
        className: `${base} ${
          locked ? 'border-white/70 bg-[#64748b] text-white' : node.status === 'current' ? 'border-white bg-[#111827] text-white' : node.status === 'completed' ? 'border-white bg-[#ffd23f] text-[#1f2937]' : 'border-white bg-white text-[#111827]'
        }`,
        content: (
          <>
            <i className={`fa-solid ${icon} text-[10px]`}></i>
            <span className="note-num">{lesson.code}</span>
          </>
        ),
        label: `Lección ${lesson.code}: ${lesson.title}. ${STATUS_TEXT[node.status]}.`,
      }
    }
    if (node.kind === 'start') {
      return {
        className: `${base} border-white bg-[#0ea5e9] text-white`,
        content: (
          <>
            <i className="fa-solid fa-map text-[10px]"></i>
            <span>Mapa</span>
          </>
        ),
        label: 'Salida: volver al mapa de mundos.',
      }
    }
    return {
      className: `${base} ${locked ? 'border-white/70 bg-[#64748b] text-white' : 'border-white bg-[#e3a92f] text-[#1f2937]'}`,
      content: (
        <>
          <i className="fa-solid fa-flag-checkered text-[10px]"></i>
          <span>Meta</span>
        </>
      ),
      label: `Meta del mundo. ${locked ? 'Cerrada.' : 'Abierta.'}`,
    }
  }

  const overallDone = course.lessons.filter((l) => l.status === 'completed').length

  return (
    <div
      ref={wrapRef}
      data-skin={skin}
      style={{ ['--map-accent' as string]: biome.ui } as React.CSSProperties}
      className={`relative h-full w-full select-none overflow-hidden ${skin === 'futuro' ? 'bg-[#0a0a24]' : skin === 'sombras' ? 'bg-[#1c2029]' : 'bg-[#a9e4ff]'} ${isFullscreen ? '' : 'rounded-[28px] border border-[var(--rule)]'}`}
      onPointerDown={() => (armedRef.current = true)}
      role="application"
      aria-roledescription="Mapa de mundos"
      aria-label="Mapa del curso. Usa las flechas para mover a Kor, Enter para entrar y Escape para volver."
    >
      <div ref={stageRef} className="absolute inset-0" />
      {skin === 'futuro' && <style>{FUTURE_UI}</style>}
      {skin === 'sombras' && <style>{DARK_UI}</style>}

      {/* Etiquetas de los puntos (se posicionan desde el motor) */}
      <div className="pointer-events-none absolute inset-0">
        {nodes.map((node) => {
          const chip = chipFor(node)
          return (
            <button
              key={node.id}
              ref={(el) => engineRef.current?.setLabel(node.id, el)}
              type="button"
              aria-label={chip.label}
              onClick={() => clickNode(node.id)}
              onMouseEnter={() => setHovered(node.id)}
              onMouseLeave={() => setHovered(null)}
              className={`map-chip ${chip.className}`}
              data-state={node.status}
              style={{ visibility: 'hidden' }}
            >
              {chip.content}
            </button>
          )
        })}
      </div>

      {/* Globo de diálogo de Kor */}
      {/* Anuncio para lectores de pantalla: dónde quedó Kor */}
      <p className="sr-only" aria-live="polite">
        {focusNode && !focus?.moving ? `Kor está en ${eyebrow}: ${title}. ${actionDisabled ? action : `Pulsa Enter para ${action.toLowerCase()}.`}` : ''}
      </p>
      <div ref={bubbleRef} className="pointer-events-none absolute left-0 top-0 z-20" aria-live="polite">
        {toast && (
          <div className="map-bubble mb-2 max-w-[260px] rounded-2xl rounded-bl-sm border-2 border-[#111827] bg-white px-3 py-2 text-[13px] font-bold leading-snug text-[#111827] shadow-[0_8px_18px_-8px_rgba(0,0,0,.5)]">
            {toast}
          </div>
        )}
      </div>

      {/* HUD superior */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-start justify-between gap-3">
        <div className="map-glass pointer-events-auto flex min-w-0 items-center gap-2.5 rounded-2xl bg-white/92 px-3 py-2 shadow-[0_10px_24px_-14px_rgba(0,0,0,.5)] backdrop-blur">
          {mode === 'world' ? (
            <button
              type="button"
              onClick={back}
              className="flex h-9 shrink-0 items-center gap-2 rounded-full bg-[#111827] px-3 text-[13px] font-bold text-white transition-transform active:scale-95"
            >
              <i className="fa-solid fa-arrow-left text-[11px]"></i>
              <span className="hidden sm:inline">Mapa de mundos</span>
            </button>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111827] text-white">
              <i className="fa-solid fa-earth-americas text-sm"></i>
            </span>
          )}
          <div className="min-w-0">
            <div className="truncate text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#64748b]">
              {mode === 'world' && worldTopic !== null ? `Mundo ${worldTopic + 1} de ${course.topics.length}` : 'Mapa de mundos'}
            </div>
            <div className="note-display truncate text-[15px] font-black leading-tight text-[#111827] sm:text-[17px]">
              {mode === 'world' && currentWorld ? currentWorld.name : `${overallDone} de ${course.lessons.length} lecciones`}
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <div className="map-glass hidden items-center gap-2 rounded-2xl bg-white/92 px-3 py-2 text-[12px] font-semibold text-[#334155] shadow-[0_10px_24px_-14px_rgba(0,0,0,.5)] backdrop-blur lg:flex">
            <span className="flex items-center gap-1">
              <Keycap>←</Keycap>
              <Keycap>→</Keycap>
              moverse
            </span>
            <span className="flex items-center gap-1">
              <Keycap>Enter</Keycap>
              entrar
            </span>
            {mode === 'world' && (
              <span className="flex items-center gap-1">
                <Keycap>Esc</Keycap>
                salir
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className="map-glass flex h-10 w-10 items-center justify-center rounded-full bg-white/92 text-[#111827] shadow-[0_10px_24px_-14px_rgba(0,0,0,.5)] transition-transform active:scale-95"
          >
            <i className={`fa-solid ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-sm`}></i>
          </button>
        </div>
      </div>

      {/* Tarjeta del punto donde está Kor */}
      {focusNode && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-center sm:justify-start">
          <section className="map-glass map-card pointer-events-auto w-full max-w-[440px] rounded-[22px] border-[3px] border-white bg-white/95 p-3.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)] backdrop-blur sm:p-4">
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg text-white"
                style={{ background: focusNode.status === 'locked' ? '#94a3b8' : focusNode.status === 'completed' ? '#e3a92f' : biome.ui }}
              >
                <i
                  className={`fa-solid ${
                    focusNode.kind === 'world'
                      ? focusNode.status === 'locked'
                        ? 'fa-lock'
                        : 'fa-earth-americas'
                      : focusNode.kind === 'start'
                        ? 'fa-map'
                        : focusNode.kind === 'goal'
                          ? 'fa-flag-checkered'
                          : focusNode.status === 'completed'
                            ? 'fa-check'
                            : focusNode.status === 'locked'
                              ? 'fa-lock'
                              : 'fa-play'
                  }`}
                ></i>
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#64748b]">
                  {focus?.moving ? `Caminando a · ${eyebrow}` : eyebrow}
                </div>
                <h3 className="note-display mt-0.5 line-clamp-2 text-[16px] font-black leading-snug text-[#111827] sm:text-[18px]">{title}</h3>
                <p className="mt-1 line-clamp-2 hidden text-[13px] leading-snug text-[#475569] sm:block">{detail}</p>
                {progress && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e2e8f0]">
                      <span className="block h-full rounded-full" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%`, background: biome.ui }}></span>
                    </span>
                    <span className="note-num text-[12px] font-bold text-[#475569]">
                      {progress.done}/{progress.total}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.step(-1)}
                aria-label="Punto anterior"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#e2e8f0] text-[#111827] transition-transform active:scale-95"
              >
                <i className="fa-solid fa-chevron-left text-sm"></i>
              </button>
              <button
                type="button"
                onClick={() => enter()}
                disabled={actionDisabled || !!focus?.moving}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#111827] px-4 text-[14px] font-extrabold text-white shadow-[inset_0_-4px_0_rgba(0,0,0,.35)] transition-transform active:scale-[.97] disabled:cursor-not-allowed disabled:bg-[#94a3b8]"
              >
                {action}
                {!actionDisabled && <i className="fa-solid fa-arrow-right text-[12px]"></i>}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.step(1)}
                aria-label="Punto siguiente"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#e2e8f0] text-[#111827] transition-transform active:scale-95"
              >
                <i className="fa-solid fa-chevron-right text-sm"></i>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Iris de transición */}
      <div
        ref={irisRef}
        aria-hidden="true"
        className="pointer-events-none absolute z-40 hidden -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ boxShadow: '0 0 0 400vmax #0b1020' }}
      />
    </div>
  )
}

export default WorldMapGame
