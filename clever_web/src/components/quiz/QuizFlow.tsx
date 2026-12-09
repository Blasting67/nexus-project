import React, { useRef, useState } from 'react'
import { usePlatform } from '../../context/PlatformContext'
import { buildQuiz, emptyQuizProgress, markSeen, recordAttempt } from '../../data/quiz/quizEngine'
import type { BankQuestion, QuizAnswer, QuizItem, QuizKind, QuizPassResult } from '../../data/quiz/quizTypes'
import { KIND_ICONS, KIND_LABELS } from '../../data/quiz/quizTypes'
import { SmallRosette } from '../note/NoteKit'
import { QUIZ_STYLES, QuizRunner } from './QuizRunner'
import { QuizResults } from './QuizResults'

interface QuizFlowProps {
  scope: 'lesson' | 'topic'
  recordKey: string
  title: string
  heading: string
  text: string
  size: number
  pass: number
  feedback: 'instant' | 'end'
  loadPool: () => Promise<BankQuestion[]>
  lessonTitles: Record<string, string>
  continueLabel: string
  onPassed: (result: QuizPassResult) => void
  onContinue: () => void
  onReview: (lessonId: string) => void
}

type Stage = 'intro' | 'loading' | 'running' | 'results'

const QUIZ_MIX: QuizKind[] = ['concept', 'choice', 'truefalse', 'case']

export const QuizFlow: React.FC<QuizFlowProps> = ({ scope, recordKey, title, heading, text, size, pass, feedback, loadPool, lessonTitles, continueLabel, onPassed, onContinue, onReview }) => {
  const { user, updateUserProfile, showToast } = usePlatform()
  const progress = user.quizProgress || emptyQuizProgress()
  const bucket = scope === 'lesson' ? progress.lessons : progress.topics
  const record = bucket[recordKey]
  const [stage, setStage] = useState<Stage>('intro')
  const [items, setItems] = useState<QuizItem[]>([])
  const [answers, setAnswers] = useState<QuizAnswer[]>([])
  const [passedBefore, setPassedBefore] = useState(Boolean(record?.passed))
  const rootRef = useRef<HTMLDivElement>(null)
  const reveal = () => window.requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))

  const start = async () => {
    setStage('loading')
    try {
      const pool = await loadPool()
      if (!pool.length) throw new Error('empty')
      const latest = user.quizProgress || emptyQuizProgress()
      const attempt = (scope === 'lesson' ? latest.lessons : latest.topics)[recordKey]?.attempts || 0
      const built = buildQuiz(pool, size, latest.seen, `${user.username || 'clever'}:${recordKey}`, attempt)
      updateUserProfile({ quizProgress: { ...latest, seen: markSeen(latest.seen, built) } })
      setItems(built)
      setAnswers([])
      setPassedBefore(Boolean((scope === 'lesson' ? latest.lessons : latest.topics)[recordKey]?.passed))
      setStage('running')
      reveal()
    } catch {
      showToast('No pudimos cargar las preguntas. Intenta de nuevo.', 'error')
      setStage('intro')
    }
  }

  const finish = (result: QuizAnswer[]) => {
    const latest = user.quizProgress || emptyQuizProgress()
    const key = scope === 'lesson' ? 'lessons' : 'topics'
    const nextRecord = recordAttempt(latest[key][recordKey], result, pass)
    updateUserProfile({ quizProgress: { ...latest, [key]: { ...latest[key], [recordKey]: nextRecord } } })
    setAnswers(result)
    setStage('results')
    reveal()
    const score = result.filter((answer) => answer.correct).length
    if (score >= pass) onPassed({ score, total: result.length, attempt: nextRecord.attempts })
  }

  if (stage === 'running') {
    return (
      <div ref={rootRef} className="scroll-mt-28">
        <QuizRunner items={items} feedback={feedback} heading={title} onFinish={finish} onExit={() => setStage('intro')} />
      </div>
    )
  }

  if (stage === 'results') {
    return (
      <div ref={rootRef} className="scroll-mt-28">
        <QuizResults
          items={items}
          answers={answers}
          pass={pass}
          title={title}
          lessonTitles={lessonTitles}
          alreadyPassed={passedBefore}
          continueLabel={continueLabel}
          onContinue={onContinue}
          onRetry={start}
          onReview={onReview}
        />
      </div>
    )
  }

  return (
    <section ref={rootRef} className="quiz-root note-bill relative scroll-mt-28 isolate overflow-hidden rounded-[28px] border-[1.5px] border-[var(--ink)] bg-[var(--surface)] p-6 sm:p-9">
      <style>{QUIZ_STYLES}</style>
      <SmallRosette className="pointer-events-none absolute -right-16 -top-16 -z-10 h-64 w-64 opacity-60" />
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink)] text-[19px] text-[var(--bg)]">
          <i className={scope === 'lesson' ? 'fa-solid fa-clipboard-question' : 'fa-solid fa-graduation-cap'}></i>
        </span>
        <div>
          <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">{title.toUpperCase()}</div>
          <h2 className="note-display text-[clamp(1.6rem,3vw,2.2rem)] font-black leading-tight text-[var(--text)]">{heading}</h2>
        </div>
        {record?.passed && (
          <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--good)_14%,var(--surface))] px-3 py-1.5 text-[13px] font-bold text-[var(--good)]">
            <i className="fa-solid fa-circle-check"></i>
            Aprobado
          </span>
        )}
      </div>
      <p className="mt-4 max-w-[60ch] text-[16px] leading-relaxed text-[var(--text-muted)]">{text}</p>

      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          ['Preguntas', String(size)],
          ['Para aprobar', `${pass} de ${size}`],
          ['Tu mejor', record ? `${record.best} de ${record.total}` : 'Sin intentos'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[var(--rule)] bg-[var(--paper)] px-4 py-3">
            <div className="text-[12.5px] font-medium text-[var(--text-muted)]">{label}</div>
            <div className="note-display note-num mt-0.5 text-[19px] font-black text-[var(--text)]">{value}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {QUIZ_MIX.map((kind) => (
          <span key={kind} className="inline-flex items-center gap-2 rounded-full border border-[var(--rule)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text)]">
            <i className={`${KIND_ICONS[kind]} text-[11px] text-[var(--ink)]`}></i>
            {KIND_LABELS[kind]}
          </span>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <button type="button" onClick={start} disabled={stage === 'loading'} className="note-btn note-btn-ink disabled:opacity-60">
          {stage === 'loading' ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-play text-sm"></i>}
          {record ? 'Intentar de nuevo' : 'Comenzar'}
        </button>
        <span className="text-[14px] text-[var(--text-muted)]">
          {feedback === 'instant' ? 'Verás si acertaste después de cada pregunta.' : 'Verás tus resultados al final. Puedes regresar a cambiar respuestas.'}
          {record ? ` Intentos: ${record.attempts}.` : ''}
        </span>
      </div>
    </section>
  )
}
