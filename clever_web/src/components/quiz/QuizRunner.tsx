import React, { useEffect, useState } from 'react'
import type { QuizAnswer, QuizItem } from '../../data/quiz/quizTypes'
import { KIND_ICONS, KIND_LABELS } from '../../data/quiz/quizTypes'
import { Calculator } from '../learn/activities/Calculator'
import { QuestionVisual } from './QuestionVisual'

export const QUIZ_STYLES = `
.quiz-root{--good:color-mix(in srgb,#15803d 82%,var(--text));--bad:color-mix(in srgb,#be123c 88%,var(--text));--warn:color-mix(in srgb,#b45309 85%,var(--text))}
:root:is([data-theme="dark"],[data-theme="terminal"],[data-theme="aurora"],[data-theme="neon"],[data-theme="sunset"],[data-theme="ocean"]) .quiz-root{--good:#4ade80;--bad:#fb7185;--warn:#fbbf24}
.quiz-in{animation:quiz-in .45s cubic-bezier(.23,1,.32,1) both}
@keyframes quiz-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.quiz-shake{animation:quiz-shake .4s cubic-bezier(.36,.07,.19,.97) both}
@keyframes quiz-shake{10%,90%{transform:translateX(-1px)}20%,80%{transform:translateX(3px)}30%,50%,70%{transform:translateX(-5px)}40%,60%{transform:translateX(5px)}}
.quiz-pop{animation:quiz-pop .5s cubic-bezier(.23,1,.32,1) both}
@keyframes quiz-pop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}
.quiz-ring{transition:stroke-dashoffset 1.2s cubic-bezier(.23,1,.32,1)}
@media (prefers-reduced-motion:reduce){.quiz-in,.quiz-shake,.quiz-pop{animation:none}.quiz-ring{transition:none}}
`

interface QuizRunnerProps {
  items: QuizItem[]
  feedback: 'instant' | 'end'
  heading: string
  onFinish: (answers: QuizAnswer[]) => void
  onExit: () => void
}

const LETTERS = ['A', 'B', 'C', 'D', 'E']

export const QuizRunner: React.FC<QuizRunnerProps> = ({ items, feedback, heading, onFinish, onExit }) => {
  const [index, setIndex] = useState(0)
  const [showCalc, setShowCalc] = useState(false)
  const [chosen, setChosen] = useState<(number | null)[]>(() => items.map(() => null))
  const [locked, setLocked] = useState<boolean[]>(() => items.map(() => false))
  const item = items[index]
  const pick = chosen[index]
  const isLocked = locked[index]
  const instant = feedback === 'instant'
  const answered = chosen.filter((value) => value !== null).length
  const correctSoFar = items.filter((entry, entryIndex) => locked[entryIndex] && chosen[entryIndex] === entry.answer).length
  const isLast = index === items.length - 1

  const choose = (option: number) => {
    if (instant && isLocked) return
    setChosen((list) => list.map((value, listIndex) => (listIndex === index ? option : value)))
    if (instant) setLocked((list) => list.map((value, listIndex) => (listIndex === index ? true : value)))
  }

  const finish = () => {
    onFinish(
      items.map((entry, entryIndex) => ({
        questionId: entry.question.id,
        lessonId: entry.question.lessonId,
        kind: entry.question.kind,
        chosen: chosen[entryIndex] ?? -1,
        correct: chosen[entryIndex] === entry.answer,
      })),
    )
  }

  const next = () => {
    if (isLast) {
      if (!instant && answered < items.length) {
        const firstEmpty = chosen.findIndex((value) => value === null)
        setIndex(firstEmpty)
        return
      }
      finish()
      return
    }
    setIndex(index + 1)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.target instanceof HTMLElement && event.target.closest('[data-calculator]')) return
      const key = event.key.toUpperCase()
      const letter = LETTERS.indexOf(key)
      const digit = Number.parseInt(event.key, 10) - 1
      const option = letter >= 0 && letter < item.options.length ? letter : digit >= 0 && digit < item.options.length ? digit : -1
      if (option >= 0) {
        choose(option)
        return
      }
      if (event.key === 'Enter' && pick !== null && (!instant || isLocked)) next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const isTf = item.question.kind === 'truefalse'
  const numeric = /\d/.test(item.question.prompt)
  const canAdvance = pick !== null && (!instant || isLocked)
  const wasRight = isLocked && pick === item.answer

  return (
    <div className="quiz-root space-y-5">
      <style>{QUIZ_STYLES}</style>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">{heading.toUpperCase()}</div>
          <div className="note-num mt-0.5 text-[14px] font-semibold text-[var(--text-muted)]">
            Pregunta {index + 1} de {items.length}
            {instant ? ` · ${correctSoFar} correctas` : ` · ${answered} respondidas`}
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--rule)] px-4 py-2 text-[13.5px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--ink)]"
        >
          <i className="fa-solid fa-xmark text-[12px]"></i>
          Salir
        </button>
      </div>

      <div className="flex gap-1" role="list" aria-label="Avance del cuestionario">
        {items.map((entry, entryIndex) => {
          const done = locked[entryIndex]
          const good = done && chosen[entryIndex] === entry.answer
          const tone = instant
            ? done
              ? good
                ? 'bg-[var(--good)]'
                : 'bg-[var(--bad)]'
              : entryIndex === index
                ? 'bg-[var(--ink)]'
                : 'bg-[var(--paper-2)]'
            : chosen[entryIndex] !== null
              ? 'bg-[var(--ink)]'
              : entryIndex === index
                ? 'bg-[color-mix(in_srgb,var(--ink)_45%,var(--paper-2))]'
                : 'bg-[var(--paper-2)]'
          return (
            <button
              key={entry.question.id}
              type="button"
              role="listitem"
              aria-label={`Ir a la pregunta ${entryIndex + 1}`}
              disabled={instant}
              onClick={() => setIndex(entryIndex)}
              className={`h-2.5 flex-1 rounded-full transition-colors ${tone} ${entryIndex === index ? 'ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--bg)]' : ''}`}
            ></button>
          )
        })}
      </div>

      <section key={item.question.id} className={`quiz-in note-card p-5 sm:p-8 ${isLocked && !wasRight ? 'quiz-shake' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          {numeric && (
            <button
              type="button"
              aria-expanded={showCalc}
              onClick={() => setShowCalc((open) => !open)}
              className="order-last ml-auto inline-flex items-center gap-2 border-[1.5px] border-[var(--text)] px-3 py-1.5 text-[13px] font-bold text-[var(--text)] transition-colors hover:bg-[var(--paper)]"
            >
              <i className="fa-solid fa-calculator text-[12px]"></i>
              {showCalc ? 'Ocultar calculadora' : 'Calculadora'}
            </button>
          )}
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-3 py-1 text-[12.5px] font-bold text-[var(--bg)]">
            <i className={`${KIND_ICONS[item.question.kind]} text-[11px]`}></i>
            {KIND_LABELS[item.question.kind]}
          </span>
          <span className="rounded-full border border-[var(--rule)] px-3 py-1 text-[12.5px] font-semibold text-[var(--text-muted)]">Lección {item.question.lessonId}</span>
        </div>
        <h2 className="note-display mt-4 text-[clamp(1.25rem,2.4vw,1.7rem)] font-extrabold leading-snug text-[var(--text)]">{item.question.prompt}</h2>
        <QuestionVisual prompt={item.question.prompt} />

        <div className={numeric && showCalc ? 'mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,320px)]' : ''}>
        <div className={`${numeric && showCalc ? '' : 'mt-6 '}grid gap-3 ${isTf ? 'sm:grid-cols-2' : ''}`}>
          {item.options.map((option, optionIndex) => {
            const selected = pick === optionIndex
            const showRight = instant && isLocked && optionIndex === item.answer
            const showWrong = instant && isLocked && selected && optionIndex !== item.answer
            const tone = showRight
              ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_12%,var(--surface))]'
              : showWrong
                ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_10%,var(--surface))]'
                : selected
                  ? 'border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_9%,var(--surface))]'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:border-[color-mix(in_srgb,var(--ink)_45%,var(--border))]'
            const badge = showRight
              ? 'bg-[var(--good)] text-white'
              : showWrong
                ? 'bg-[var(--bad)] text-white'
                : selected
                  ? 'bg-[var(--ink)] text-[var(--bg)]'
                  : 'border border-[var(--rule)] text-[var(--ink)]'
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                disabled={instant && isLocked}
                onClick={() => choose(optionIndex)}
                className={`flex items-center gap-4 rounded-2xl border-[1.5px] p-4 text-left transition-colors disabled:cursor-default ${tone} ${isTf ? 'justify-center py-6' : ''}`}
              >
                {isTf ? (
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[17px] ${badge}`}>
                    <i className={`fa-solid ${optionIndex === 0 ? 'fa-check' : 'fa-xmark'}`}></i>
                  </span>
                ) : (
                  <span className={`note-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold ${badge}`}>
                    {showRight ? <i className="fa-solid fa-check quiz-pop"></i> : showWrong ? <i className="fa-solid fa-xmark quiz-pop"></i> : LETTERS[optionIndex]}
                  </span>
                )}
                <span className={`font-medium text-[var(--text)] ${isTf ? 'note-display text-[19px] font-extrabold' : 'text-[16px] leading-snug'}`}>{option}</span>
              </button>
            )
          })}
        </div>
        {numeric && showCalc && <Calculator />}
        </div>

        {instant && isLocked && (
          <div
            className={`quiz-in mt-5 flex gap-4 rounded-2xl p-4 sm:p-5 ${wasRight ? 'bg-[color-mix(in_srgb,var(--good)_11%,var(--surface))]' : 'bg-[color-mix(in_srgb,var(--bad)_9%,var(--surface))]'}`}
            aria-live="polite"
          >
            <span className={`quiz-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${wasRight ? 'bg-[var(--good)]' : 'bg-[var(--bad)]'}`}>
              <i className={`fa-solid ${wasRight ? 'fa-check' : 'fa-lightbulb'}`}></i>
            </span>
            <div>
              <div className="note-display text-[18px] font-extrabold" style={{ color: wasRight ? 'var(--good)' : 'var(--bad)' }}>
                {wasRight ? 'Correcto' : 'No era esa'}
              </div>
              {!wasRight && (
                <p className="mt-0.5 text-[15px] text-[var(--text)]">
                  La respuesta es: <strong>{item.options[item.answer]}</strong>
                </p>
              )}
              {item.question.explanation && <p className="mt-1 text-[15px] leading-relaxed text-[var(--text)]">{item.question.explanation}</p>}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-5">
          {!instant ? (
            <button
              type="button"
              onClick={() => setIndex(Math.max(0, index - 1))}
              disabled={index === 0}
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--ink)] disabled:opacity-40"
            >
              <i className="fa-solid fa-arrow-left text-[12px]"></i>
              Anterior
            </button>
          ) : (
            <span className="hidden text-[13.5px] text-[var(--text-muted)] sm:inline">Puedes responder con las teclas A, B, C, D</span>
          )}
          <button type="button" onClick={next} disabled={!canAdvance && !(isLast && !instant && pick !== null)} className="note-btn note-btn-ink disabled:opacity-40">
            {isLast ? (instant || answered === items.length ? 'Ver resultados' : 'Revisar pendientes') : 'Siguiente'}
            <i className="fa-solid fa-arrow-right text-sm"></i>
          </button>
        </div>
      </section>
    </div>
  )
}
