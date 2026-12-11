import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePlatform } from '../../../context/PlatformContext'
import { userService } from '../../../services/userService'
import { loadRichLesson } from '../../../data/lessons/richLessons'
import type { RichBlock, RichLessonContent } from '../../../data/lessons/richLessonTypes'
import { CalcActivity, ChartActivity, FigureBlock, MatchActivity, OrderActivity, SortActivity } from '../activities/GenericActivities'
import { LAB_STYLES } from '../labs/labFormat'
import { CaseBlock, CardsBlock, FormulaBlock, MoreBlock, MythsBlock, PlanBlock, PreviewBlock, ReinforcementCheck, SimpleCallout, TextBlock, WarningBlock } from './RichBlocks'
import { GlossaryContext } from './richGlossary'
import { RICH_STYLES, RICH_WIDGETS } from './richWidgets'

interface RichLessonProps {
  lessonId: string
  objective: string
  keywords: string[]
  footer: React.ReactNode
  isDone?: boolean
  onOpenWorld?: () => void
}

type StepKind = 'content' | 'check' | 'review' | 'quiz'

interface PlayerStep {
  key: string
  chapter: number
  title: string
  kind: StepKind
  blocks: RichBlock[]
}

interface PlayerChapter {
  id: string
  kicker: string
  title: string
  icon: string
}

interface StoredProgress {
  step: number
  furthest: number
  checks: string[]
  plan: boolean[]
  self: boolean[]
}

const GATED: RichBlock['type'][] = ['widget', 'cards', 'myths', 'case', 'check', 'match', 'sort', 'calc', 'order', 'chart']

const WIDGET_TASKS: Record<string, string> = {
  'salary-flow': 'avanza hasta el último descuento.',
  'inflation-lab': 'abre «Experimenta» y resuelve el reto «Protege tu dinero».',
  'compound-lab': 'abre «Experimenta» y resuelve los dos retos.',
  'isr-lab': 'abre «Experimenta» y calcula el ISR de $25,000.',
  'fintech-map': 'explora las 6 instituciones y autoridades.',
  'fintech-check': 'clasifica las 6 plataformas.',
  'orderbook-lab': 'abre «Experimenta» y resuelve los dos retos.',
  'option-lab': 'mueve el precio y resuelve los dos retos.',
  'candle-lab': 'abre «Experimenta» y construye las dos velas de los retos.',
  'scale-lab': 'cambia a la escala que muestra la caída real.',
  'heikin-lab': 'abre «Experimenta» y cambia al gráfico que filtra el ruido.',
  'ma-lab': 'abre «Experimenta» y resuelve los dos retos.',
  'rsi-lab': 'resuelve los dos retos del RSI.',
  'bollinger-lab': 'encuentra el Squeeze y responde el segundo reto.',
  'fib-lab': 'abre «Experimenta» y resuelve los dos retos.',
}

const BLOCK_TASKS: Partial<Record<RichBlock['type'], string>> = {
  cards: 'voltea todas las tarjetas.',
  myths: 'descubre la realidad de cada mito.',
  case: 'descubre todas las señales de alerta.',
  match: 'une cada concepto con su significado.',
  sort: 'clasifica todos los casos correctamente.',
  calc: 'escribe el resultado correcto.',
  order: 'ordena todos los pasos.',
  chart: 'toca la vela correcta en la gráfica.',
}

const EMPTY: StoredProgress = { step: 0, furthest: 0, checks: [], plan: [], self: [] }

const storageKey = (username: string, lessonId: string) => `clever_lesson_${username || 'guest'}_${lessonId}`

const readProgress = (key: string): StoredProgress => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as Partial<StoredProgress>
    const step = Number.isInteger(parsed.step) ? Number(parsed.step) : 0
    const furthest = Number.isInteger(parsed.furthest) ? Number(parsed.furthest) : 0
    return {
      step: Math.max(0, step),
      furthest: Math.max(0, furthest, step),
      checks: Array.isArray(parsed.checks) ? parsed.checks.filter((item) => typeof item === 'string') : [],
      plan: Array.isArray(parsed.plan) ? parsed.plan.map(Boolean) : [],
      self: Array.isArray(parsed.self) ? parsed.self.map(Boolean) : [],
    }
  } catch {
    return EMPTY
  }
}

const writeProgress = (key: string, value: StoredProgress) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
}

const useRichContent = (lessonId: string) => {
  const [state, setState] = useState<{ id: string; content: RichLessonContent | null; failed: boolean }>({ id: '', content: null, failed: false })
  useEffect(() => {
    let alive = true
    loadRichLesson(lessonId)
      .then((content) => {
        if (alive) setState({ id: lessonId, content, failed: false })
      })
      .catch(() => {
        if (alive) setState({ id: lessonId, content: null, failed: true })
      })
    return () => {
      alive = false
    }
  }, [lessonId])
  return state.id === lessonId ? state : { id: lessonId, content: null, failed: false }
}

const buildPlayer = (content: RichLessonContent) => {
  const chapters: PlayerChapter[] = [{ id: 'inicio', kicker: 'PARA EMPEZAR', title: 'Para empezar', icon: 'fa-solid fa-play' }]
  const steps: PlayerStep[] = [
    {
      key: 'inicio-situacion',
      chapter: 0,
      title: 'Situación inicial',
      kind: 'content',
      blocks: [
        { type: 'text', paragraphs: [content.hook.text] },
        { type: 'preview', text: content.hook.question.prompt },
      ],
    },
  ]
  if (content.hook.widget) steps.push({ key: 'inicio-widget', chapter: 0, title: content.hook.title, kind: 'content', blocks: [{ type: 'widget', widget: content.hook.widget }] })
  steps.push({ key: 'inicio-check', chapter: 0, title: 'Pregunta de refuerzo', kind: 'check', blocks: [{ type: 'check', questions: [content.hook.question] }] })

  content.chapters.forEach((chapter) => {
    const chapterIndex = chapters.length
    chapters.push({ id: chapter.id, kicker: chapter.kicker, title: chapter.title, icon: chapter.icon })
    let current: PlayerStep | null = null
    let count = 0
    chapter.blocks.forEach((block) => {
      if (block.type === 'step') {
        current = { key: `${chapter.id}-${count++}`, chapter: chapterIndex, title: block.title, kind: 'content', blocks: [] }
        steps.push(current)
        return
      }
      if (block.type === 'check') {
        steps.push({ key: `${chapter.id}-check`, chapter: chapterIndex, title: block.title || 'Pregunta de refuerzo', kind: 'check', blocks: [block] })
        current = null
        return
      }
      if (!current) {
        current = { key: `${chapter.id}-${count++}`, chapter: chapterIndex, title: chapter.title, kind: 'content', blocks: [] }
        steps.push(current)
      }
      current.blocks.push(block)
    })
  })

  const finalIndex = chapters.length
  chapters.push({ id: 'final', kicker: 'CIERRE', title: 'Repaso y quiz final', icon: 'fa-solid fa-flag-checkered' })
  steps.push({ key: 'final-repaso', chapter: finalIndex, title: '¿Ya lo dominas?', kind: 'review', blocks: [] })
  steps.push({ key: 'final-quiz', chapter: finalIndex, title: 'Quiz final', kind: 'quiz', blocks: [] })
  return { chapters, steps }
}

export const RichLesson: React.FC<RichLessonProps> = ({ lessonId, objective, keywords, footer, isDone = false, onOpenWorld }) => {
  const { user } = usePlatform()
  const key = storageKey(user.username, lessonId)
  const { content, failed } = useRichContent(lessonId)
  const [progress, setProgress] = useState<{ key: string; value: StoredProgress }>(() => ({ key, value: readProgress(key) }))
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const stored = progress.key === key ? progress.value : readProgress(key)
  const playerRef = useRef<HTMLDivElement>(null)
  const player = useMemo(() => (content ? buildPlayer(content) : null), [content])
  const pendingPayloadRef = useRef<{
    userId: number
    lessonId: string
    payload: {
      step: number
      furthest: number
      total_steps: number
      checks: string[]
      plan: boolean[]
      self: boolean[]
      is_completed: boolean
    }
  } | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flushCheckpoint = (keepalive = false) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    const pending = pendingPayloadRef.current
    if (!pending) return
    pendingPayloadRef.current = null
    userService
      .saveLessonCheckpoint(pending.userId, pending.lessonId, pending.payload, { keepalive })
      .then(() => {
        if (!keepalive) setSaveStatus('saved')
      })
      .catch(() => {
        if (!keepalive) setSaveStatus('idle')
      })
  }

  useEffect(() => {
    if (!user.id || user.isGuest) return
    let alive = true
    const syncRemote = () => {
      userService
        .getLessonCheckpoint(user.id!, lessonId)
        .then((remote) => {
          if (!alive || !remote) return
          const currentLocal = readProgress(key)
          if (remote.furthest > currentLocal.furthest || (currentLocal.step === 0 && remote.step > 0)) {
            const merged: StoredProgress = {
              step: remote.step,
              furthest: Math.max(remote.furthest, currentLocal.furthest),
              checks: Array.from(new Set([...currentLocal.checks, ...(remote.checks || [])])),
              plan: remote.plan?.length ? remote.plan : currentLocal.plan,
              self: remote.self?.length ? remote.self : currentLocal.self,
            }
            writeProgress(key, merged)
            setProgress({ key, value: merged })
            setSaveStatus('saved')
          }
        })
        .catch(() => undefined)
    }
    syncRemote()
    window.addEventListener('clever:checkpoint-sync', syncRemote)
    return () => {
      alive = false
      window.removeEventListener('clever:checkpoint-sync', syncRemote)
    }
  }, [user.id, user.isGuest, lessonId, key])

  useEffect(() => {
    const onPageHide = () => flushCheckpoint(true)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      flushCheckpoint(true)
    }
  }, [])

  const update = (next: StoredProgress) => {
    writeProgress(key, next)
    setProgress({ key, value: next })
    if (user.id && !user.isGuest) {
      const totalSteps = player?.steps.length ?? 0
      pendingPayloadRef.current = {
        userId: user.id,
        lessonId,
        payload: {
          step: next.step,
          furthest: next.furthest,
          total_steps: totalSteps,
          checks: next.checks,
          plan: next.plan,
          self: next.self,
          is_completed: totalSteps > 0 && next.step >= totalSteps - 1,
        },
      }
      setSaveStatus('saving')
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        flushCheckpoint(false)
      }, 350)
    }
  }

  if (failed) {
    return <div className="note-card p-6 text-[15px] text-[var(--text)]">No pudimos cargar el contenido de esta lección. Revisa tu conexión y vuelve a intentarlo.</div>
  }

  if (!content || !player) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando lección">
        {[0, 1].map((item) => (
          <div key={item} className="note-card h-40 animate-pulse bg-[var(--paper)]"></div>
        ))}
      </div>
    )
  }

  const { chapters, steps } = player
  const total = steps.length
  const index = Math.min(stored.step, total - 1)
  const furthest = Math.min(Math.max(stored.furthest, index), total - 1)
  const step = steps[index]
  const chapter = chapters[step.chapter]
  const chapterSteps = steps.filter((item) => item.chapter === step.chapter)
  const partIndex = chapterSteps.indexOf(step)
  const requiredKeys = step.blocks.flatMap((block, blockIndex) => (GATED.includes(block.type) ? [`${step.key}-${blockIndex}`] : []))
  const stepDone = requiredKeys.every((item) => stored.checks.includes(item))
  const selfDone = content.closing.selfCheck.filter((_, itemIndex) => stored.self[itemIndex]).length

  const goTo = (target: number) => {
    const next = Math.max(0, Math.min(total - 1, target))
    update({ ...stored, step: next, furthest: Math.max(furthest, next) })
    window.requestAnimationFrame(() => {
      const box = playerRef.current?.getBoundingClientRect()
      if (box && (box.top < 72 || box.top > window.innerHeight * 0.4)) playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const markDone = (blockKey: string) => {
    if (stored.checks.includes(blockKey)) return
    update({ ...stored, checks: [...stored.checks, blockKey] })
  }

  const toggleList = (list: 'plan' | 'self', itemIndex: number) => {
    const values = [...stored[list]]
    values[itemIndex] = !values[itemIndex]
    update({ ...stored, [list]: values })
  }

  const chapterState = (chapterIndex: number) => {
    const list = steps.map((item, stepIndex) => ({ item, stepIndex })).filter(({ item }) => item.chapter === chapterIndex)
    const first = list[0].stepIndex
    const last = list[list.length - 1].stepIndex
    if (chapterIndex === step.chapter) return 'current'
    if (furthest > last) return 'done'
    if (first <= furthest) return 'open'
    return 'locked'
  }

  const renderBlock = (block: RichBlock, blockIndex: number) => {
    const blockKey = `${step.key}-${blockIndex}`
    const complete = () => markDone(blockKey)
    let body: React.ReactNode = null
    if (block.type === 'simple') body = <SimpleCallout block={block} />
    else if (block.type === 'text') body = <TextBlock block={block} />
    else if (block.type === 'preview') body = <PreviewBlock block={block} />
    else if (block.type === 'cards') body = <CardsBlock block={block} onComplete={complete} />
    else if (block.type === 'formula') body = <FormulaBlock block={block} />
    else if (block.type === 'more') body = <MoreBlock block={block} />
    else if (block.type === 'warning') body = <WarningBlock block={block} />
    else if (block.type === 'myths') body = <MythsBlock block={block} onComplete={complete} />
    else if (block.type === 'case') body = <CaseBlock block={block} onComplete={complete} />
    else if (block.type === 'plan') body = <PlanBlock block={block} checked={stored.plan} onToggle={(item) => toggleList('plan', item)} />
    else if (block.type === 'match') body = <MatchActivity block={block} onComplete={complete} />
    else if (block.type === 'sort') body = <SortActivity block={block} onComplete={complete} />
    else if (block.type === 'calc') body = <CalcActivity block={block} onComplete={complete} />
    else if (block.type === 'order') body = <OrderActivity block={block} onComplete={complete} />
    else if (block.type === 'chart') body = <ChartActivity block={block} onComplete={complete} />
    else if (block.type === 'figure') body = <FigureBlock block={block} />
    else if (block.type === 'check') return <ReinforcementCheck key={blockKey} questions={block.questions} onComplete={complete} />
    else if (block.type === 'widget') {
      const Widget = RICH_WIDGETS[block.widget]
      body = Widget ? <Widget onComplete={complete} /> : null
    }
    if (!GATED.includes(block.type)) return <React.Fragment key={blockKey}>{body}</React.Fragment>
    const done = stored.checks.includes(blockKey)
    const task = (block.type === 'widget' ? WIDGET_TASKS[block.widget] : BLOCK_TASKS[block.type]) || 'resuelve los retos de esta actividad.'
    return (
      <div key={blockKey} className="space-y-2.5">
        <div
          className={`flex items-start gap-2.5 border-l-[3px] px-3.5 py-2.5 text-[14px] font-semibold leading-snug ${done ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))] text-[var(--good)]' : 'border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_6%,var(--surface))] text-[var(--ink)]'}`}
          aria-live="polite"
        >
          <i className={`fa-solid ${done ? 'fa-circle-check' : 'fa-hand-pointer'} mt-0.5 text-[13px]`}></i>
          <span>{done ? 'Actividad completada. Ya puedes continuar.' : `Actividad obligatoria: ${task}`}</span>
        </div>
        {body}
      </div>
    )
  }

  const renderReview = () => (
    <div className="space-y-5">
      <div className="border border-[var(--rule)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-medium text-[var(--text)]">Marca lo que ya podrías explicarle a alguien más.</p>
          <span className="note-num border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-0.5 text-[13px] font-bold text-[var(--ink)]">
            {selfDone} de {content.closing.selfCheck.length}
          </span>
        </div>
        <ul className="mt-3 divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
          {content.closing.selfCheck.map((item, itemIndex) => (
            <li key={item}>
              <label className="flex cursor-pointer items-start gap-3 px-1 py-2.5 transition-colors hover:bg-[var(--paper)]">
                <input type="checkbox" checked={Boolean(stored.self[itemIndex])} onChange={() => toggleList('self', itemIndex)} className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--ink)]" />
                <span className={`text-[15.5px] leading-relaxed ${stored.self[itemIndex] ? 'text-[var(--text-muted)] line-through decoration-[var(--rule)]' : 'text-[var(--text)]'}`}>{item}</span>
              </label>
            </li>
          ))}
        </ul>
        {selfDone < content.closing.selfCheck.length && selfDone > 0 && (
          <p className="mt-2 text-[14px] text-[var(--text-muted)]">Lo que no marcaste, repásalo desde la lista de partes antes del quiz.</p>
        )}
      </div>
      <div className="grid border border-[var(--rule)] md:grid-cols-2 md:divide-x md:divide-[var(--rule)]">
        {content.closing.practice.map((item, idx) => {
          const external = item.url?.startsWith('http')
          const linkClass = 'mt-auto inline-flex items-center gap-2 self-start pt-3 text-[14.5px] font-bold text-[var(--ink)] underline underline-offset-4'
          return (
            <div key={item.title} className={`flex flex-col bg-[var(--surface)] p-5 ${idx > 0 ? 'border-t border-[var(--rule)] md:border-t-0' : ''}`}>
              <div className="text-[11.5px] font-bold text-[var(--ink)]">Práctica por tu cuenta &mdash; opcional</div>
              <div className="ed-title mt-1 text-[17.5px] font-extrabold text-[var(--text)]">{item.title}</div>
              <p className="mt-1 text-[15px] leading-relaxed text-[var(--text)]">{item.text}</p>
              {item.url &&
                (external ? (
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {item.urlLabel || 'Abrir'}
                    <i className="fa-solid fa-arrow-up-right-from-square text-[11px]"></i>
                  </a>
                ) : (
                  <Link to={item.url} className={linkClass}>
                    {item.urlLabel || 'Abrir'}
                    <i className="fa-solid fa-arrow-right text-[11px]"></i>
                  </Link>
                ))}
            </div>
          )
        })}
      </div>
      {content.closing.sources.length > 0 && (
        <details className="border border-[var(--rule)] bg-[var(--paper)] px-5 py-4">
        <summary className="cursor-pointer text-[15px] font-bold text-[var(--text)]">Fuentes confiables de esta lección</summary>
        <ul className="mt-3 space-y-1.5">
          {content.closing.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[var(--text)] underline decoration-[var(--rule)] underline-offset-4 hover:text-[var(--ink)]"
              >
                <i className="fa-solid fa-arrow-up-right-from-square text-[11px] text-[var(--ink)]"></i>
                {source.label}
              </a>
            </li>
          ))}
        </ul>
        </details>
      )}
    </div>
  )

  const nextLabel =
    index === 0
      ? 'Empezar lección'
      : steps[index + 1]?.kind === 'quiz'
        ? 'Ir al quiz final'
        : step.kind === 'check'
          ? 'Continuar'
          : steps[index + 1]?.kind === 'check'
            ? 'Pregunta de refuerzo'
            : 'Continuar'

  const chapterLabel = chapter.kicker ? chapter.kicker.charAt(0) + chapter.kicker.slice(1).toLowerCase() : chapter.title

  return (
    <GlossaryContext.Provider value={content.glossary}>
      <style>{LAB_STYLES + RICH_STYLES}</style>
      <div className="lab-root space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-[13.5px]">
            <span className="min-w-0 truncate font-bold text-[var(--text)]">{step.title}</span>
            <div className="flex shrink-0 items-center gap-3">
              {saveStatus !== 'idle' && (
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-muted)]" aria-live="polite">
                  <i className={`fa-solid ${saveStatus === 'saving' ? 'fa-circle-notch fa-spin' : 'fa-check text-[var(--good)]'} text-[10px]`}></i>
                  {saveStatus === 'saving' ? 'Guardando...' : 'Progreso guardado'}
                </span>
              )}
              <span className="note-num font-bold text-[var(--text-muted)]">
                Paso {index + 1} de {total}
              </span>
            </div>
          </div>
          <div className="flex gap-1" aria-hidden="true">
            {steps.map((item, stepIndex) => (
              <span
                key={item.key}
                className={`h-1.5 flex-1 transition-colors ${stepIndex === index ? 'bg-[var(--text)]' : stepIndex < furthest || stepIndex < index ? 'bg-[var(--ink)]' : 'bg-[var(--paper-2)]'} ${stepIndex > 0 && steps[stepIndex - 1].chapter !== item.chapter ? 'ml-2' : ''}`}
              ></span>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-start">
          <aside className="hidden space-y-6 lg:sticky lg:top-24 lg:block lg:border-r lg:border-[var(--rule)] lg:pr-6">
            <nav aria-label="Partes de la lección">
              <div className="text-[12px] font-bold text-[var(--text-muted)]">Tu recorrido</div>
              <ol className="mt-3 space-y-1">
                {chapters.map((item, chapterIndex) => {
                  const state = chapterState(chapterIndex)
                  const firstStep = steps.findIndex((entry) => entry.chapter === chapterIndex)
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={state === 'locked'}
                        onClick={() => goTo(firstStep)}
                        aria-current={state === 'current' ? 'step' : undefined}
                        className={`flex w-full items-center gap-2.5 border-l-2 py-2 pl-3 pr-2 text-left text-[14px] transition-colors disabled:cursor-not-allowed ${
                          state === 'current'
                            ? 'border-[var(--text)] bg-[var(--paper)] font-bold text-[var(--text)]'
                            : state === 'locked'
                              ? 'border-transparent font-medium text-[var(--text-muted)] opacity-60'
                              : 'border-transparent font-medium text-[var(--text)] hover:border-[var(--ink)] hover:bg-[var(--paper)]'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center border text-[10px] ${
                            state === 'done'
                              ? 'border-[var(--good)] bg-[var(--good)] text-white'
                              : state === 'current'
                                ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                                : 'border-[var(--rule)] text-[var(--ink)]'
                          }`}
                        >
                          <i className={state === 'done' ? 'fa-solid fa-check' : state === 'locked' ? 'fa-solid fa-lock' : item.icon}></i>
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">{item.title}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>

            <div className="border-t border-[var(--rule)] pt-5">
              <div className="text-[12px] font-bold text-[var(--text-muted)]">Palabras clave</div>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-muted)]">
                Las palabras subrayadas en la lección se pueden tocar para ver qué significan.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {keywords.map((keyword) => (
                  <span key={keyword} className="border border-[var(--rule)] bg-[var(--paper)] px-2 py-0.5 text-[12.5px] font-medium text-[var(--text)]">
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          </aside>

          <div ref={playerRef} className="min-w-0 scroll-mt-24">
            <section
              key={step.key}
              className="rich-in border border-[var(--rule)] border-t-2 border-t-[var(--text)] bg-[var(--surface)] p-5 sm:p-7"
              aria-labelledby={step.kind === 'quiz' ? undefined : 'paso-titulo'}
              aria-label={step.kind === 'quiz' ? 'Quiz final' : undefined}
            >
              {step.kind !== 'quiz' && (
                <div className="border-b border-[var(--rule)] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-bold text-[var(--ink)]">
                    <span className="flex items-center gap-2">
                      <i className={`${step.kind === 'check' ? 'fa-solid fa-circle-check' : chapter.icon} text-[12px]`}></i>
                      {step.kind === 'check'
                        ? `${chapterLabel} / Pregunta de refuerzo`
                        : step.kind === 'review'
                          ? chapter.title
                          : `${chapterLabel} / Parte ${partIndex + 1} de ${chapterSteps.filter((item) => item.kind === 'content').length}`}
                    </span>
                    <span className="note-num text-[var(--text-muted)]">
                      {index + 1} / {total}
                    </span>
                  </div>
                  <h2 id="paso-titulo" className="ed-title mt-2 text-[clamp(1.4rem,2.9vw,1.9rem)] font-black leading-tight text-[var(--text)]">
                    {step.kind === 'check' ? 'Pon a prueba lo que acabas de ver' : step.title}
                  </h2>
                </div>
              )}

              {index === 0 && (
                <p className="mt-4 flex gap-2.5 border-l-[3px] border-[var(--ink)] bg-[var(--paper)] px-4 py-3 text-[15px] leading-relaxed text-[var(--text)]">
                  <i className="fa-solid fa-bullseye mt-1 text-[13px] text-[var(--ink)]"></i>
                  <span>
                    <strong>Objetivo: </strong>
                    {objective}.
                  </span>
                </p>
              )}

              <div className={step.kind === 'quiz' ? 'space-y-5' : 'mt-5 space-y-6'}>{step.kind === 'review' ? renderReview() : step.kind === 'quiz' ? footer : step.blocks.map(renderBlock)}</div>

              {step.kind !== 'quiz' && (
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-5">
                  {index > 0 ? (
                    <button type="button" onClick={() => goTo(index - 1)} className="ed-btn ed-btn-line">
                      <i className="fa-solid fa-arrow-left text-[12px]"></i>
                      Anterior
                    </button>
                  ) : (
                    <span></span>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    {!stepDone && (
                      <span className="text-[13.5px] font-semibold text-[var(--text-muted)]">{step.kind === 'check' ? 'Responde bien para continuar' : 'Completa la actividad para continuar'}</span>
                    )}
                    <button type="button" onClick={() => goTo(index + 1)} disabled={!stepDone} className="ed-btn ed-btn-primary disabled:cursor-not-allowed disabled:opacity-45">
                      {nextLabel}
                      <i className="fa-solid fa-arrow-right text-[12px]"></i>
                    </button>
                  </div>
                </div>
              )}
              {step.kind === 'quiz' && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-5">
                  <button type="button" onClick={() => goTo(index - 1)} className="ed-btn ed-btn-line">
                    <i className="fa-solid fa-arrow-left text-[12px]"></i>
                    Volver al repaso
                  </button>
                  {onOpenWorld && (
                    <button type="button" onClick={onOpenWorld} className={`ed-btn ${isDone ? 'ed-btn-primary' : 'ed-btn-line'}`}>
                      <i className="fa-solid fa-earth-americas text-[13px]"></i>
                      Volver al mundo
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </GlossaryContext.Provider>
  )
}
