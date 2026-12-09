import React, { useState } from 'react'
import type { QuizAnswer, QuizItem, QuizKind } from '../../data/quiz/quizTypes'
import { KIND_ICONS, KIND_LABELS } from '../../data/quiz/quizTypes'
import { QUIZ_STYLES } from './QuizRunner'

interface QuizResultsProps {
  items: QuizItem[]
  answers: QuizAnswer[]
  pass: number
  title: string
  lessonTitles: Record<string, string>
  alreadyPassed: boolean
  continueLabel: string
  onContinue: () => void
  onRetry: () => void
  onReview: (lessonId: string) => void
}

const ScoreRing: React.FC<{ score: number; total: number; pass: number; passed: boolean }> = ({ score, total, pass, passed }) => {
  const r = 70
  const c = 2 * Math.PI * r
  const ratio = total ? score / total : 0
  const passAngle = (pass / total) * 360 - 90
  const px = 90 + r * Math.cos((passAngle * Math.PI) / 180)
  const py = 90 + r * Math.sin((passAngle * Math.PI) / 180)
  return (
    <svg viewBox="0 0 180 180" className="h-44 w-44" role="img" aria-label={`${score} de ${total} correctas`}>
      <circle cx="90" cy="90" r={r} stroke="var(--paper-2)" strokeWidth="14" fill="none" />
      <circle
        cx="90"
        cy="90"
        r={r}
        stroke={passed ? 'var(--good)' : 'var(--bad)'}
        strokeWidth="14"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - ratio)}
        transform="rotate(-90 90 90)"
        className="quiz-ring"
      />
      <circle cx={px} cy={py} r="6" fill="var(--surface)" stroke="var(--text)" strokeWidth="2.5" />
      <text x="90" y="92" textAnchor="middle" fontSize="40" fontWeight="900" fill="var(--text)" style={{ fontFamily: 'var(--font-display)' }}>
        {score}
      </text>
      <text x="90" y="116" textAnchor="middle" fontSize="14" fill="var(--text-muted)">
        de {total}
      </text>
    </svg>
  )
}

export const QuizResults: React.FC<QuizResultsProps> = ({ items, answers, pass, title, lessonTitles, alreadyPassed, continueLabel, onContinue, onRetry, onReview }) => {
  const [open, setOpen] = useState<string | null>(null)
  const score = answers.filter((answer) => answer.correct).length
  const total = answers.length
  const passed = score >= pass
  const kinds = (['concept', 'choice', 'truefalse', 'case'] as QuizKind[])
    .map((kind) => ({ kind, total: answers.filter((answer) => answer.kind === kind).length, ok: answers.filter((answer) => answer.kind === kind && answer.correct).length }))
    .filter((entry) => entry.total > 0)
  const lessons = Array.from(new Set(answers.map((answer) => answer.lessonId)))
    .sort()
    .map((lessonId) => ({
      lessonId,
      total: answers.filter((answer) => answer.lessonId === lessonId).length,
      ok: answers.filter((answer) => answer.lessonId === lessonId && answer.correct).length,
    }))
  const missed = items.map((item, index) => ({ item, answer: answers[index] })).filter((entry) => !entry.answer.correct)
  const weakest = [...lessons].sort((a, b) => a.ok / a.total - b.ok / b.total)[0]

  return (
    <div className="quiz-root space-y-6">
      <style>{QUIZ_STYLES}</style>
      <section className="note-bill note-paper quiz-in relative isolate overflow-hidden rounded-[28px] p-6 sm:p-9">
        <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex justify-center">
            <ScoreRing score={score} total={total} pass={pass} passed={passed} />
          </div>
          <div>
            <div className="note-wide text-[11px] font-extrabold text-[var(--ink)]">{title.toUpperCase()}</div>
            <h2 className="note-display mt-2 text-[clamp(1.8rem,3.6vw,2.6rem)] font-black leading-tight text-[var(--text)]">
              {passed ? (score === total ? 'Puntaje perfecto' : 'Aprobado') : score >= pass - 2 ? 'Te faltó poco' : 'Sigue practicando'}
            </h2>
            <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-[var(--text-muted)]">
              {passed
                ? `Tuviste ${score} de ${total} correctas. El mínimo era ${pass}.`
                : `Tuviste ${score} de ${total} y necesitas ${pass}. Repasa lo que fallaste y vuelve a intentarlo: tendrás preguntas distintas.`}
              {!passed && alreadyPassed && ' Esta evaluación ya la habías aprobado antes, así que tu avance se conserva.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {passed || alreadyPassed ? (
                <>
                  <button type="button" onClick={onContinue} className="note-btn note-btn-ink">
                    {continueLabel}
                    <i className="fa-solid fa-arrow-right text-sm"></i>
                  </button>
                  <button type="button" onClick={onRetry} className="note-btn note-btn-line">
                    <i className="fa-solid fa-rotate-right text-sm"></i>
                    Practicar con otras preguntas
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={onRetry} className="note-btn note-btn-ink">
                    <i className="fa-solid fa-rotate-right text-sm"></i>
                    Volver a intentarlo
                  </button>
                  {weakest && (
                    <button type="button" onClick={() => onReview(weakest.lessonId)} className="note-btn note-btn-line">
                      <i className="fa-solid fa-book-open text-sm"></i>
                      Repasar la lección {weakest.lessonId}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className={`grid gap-4 ${lessons.length > 1 ? 'lg:grid-cols-2' : ''}`}>
        <section className="note-card p-5 sm:p-6">
          <h3 className="note-display text-lg font-extrabold text-[var(--text)]">Por tipo de pregunta</h3>
          <ul className="mt-4 space-y-3">
            {kinds.map((entry) => (
              <li key={entry.kind} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rule)] text-[13px] text-[var(--ink)]">
                  <i className={KIND_ICONS[entry.kind]}></i>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between text-[14.5px] font-semibold text-[var(--text)]">
                    {KIND_LABELS[entry.kind]}
                    <span className="note-num text-[var(--text-muted)]">
                      {entry.ok}/{entry.total}
                    </span>
                  </span>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--paper-2)]">
                    <span
                      className="block h-full rounded-full transition-[width] duration-700"
                      style={{ width: `${(entry.ok / entry.total) * 100}%`, background: entry.ok / entry.total >= 0.7 ? 'var(--good)' : 'var(--bad)' }}
                    ></span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        {lessons.length > 1 && (
          <section className="note-card p-5 sm:p-6">
            <h3 className="note-display text-lg font-extrabold text-[var(--text)]">Por lección</h3>
            <ul className="mt-4 space-y-3">
              {lessons.map((entry) => (
                <li key={entry.lessonId} className="flex items-center gap-3">
                  <span className="note-num note-display flex h-9 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--rule)] text-[13px] font-extrabold text-[var(--ink)]">
                    {entry.lessonId}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-3 text-[14.5px] font-semibold text-[var(--text)]">
                      <span className="truncate">{lessonTitles[entry.lessonId]}</span>
                      <span className="note-num shrink-0 text-[var(--text-muted)]">
                        {entry.ok}/{entry.total}
                      </span>
                    </span>
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--paper-2)]">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${(entry.ok / entry.total) * 100}%`, background: entry.ok / entry.total >= 0.7 ? 'var(--good)' : 'var(--bad)' }}
                      ></span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onReview(entry.lessonId)}
                    aria-label={`Repasar la lección ${entry.lessonId}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)] transition-colors hover:bg-[var(--paper)]"
                  >
                    <i className="fa-solid fa-book-open text-[12px]"></i>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {missed.length > 0 && (
        <section className="note-card p-5 sm:p-6">
          <h3 className="note-display text-lg font-extrabold text-[var(--text)]">Repasa lo que fallaste</h3>
          <p className="mt-1 text-[14.5px] text-[var(--text-muted)]">Toca cada pregunta para ver la respuesta correcta y por qué.</p>
          <ul className="mt-4 space-y-2.5">
            {missed.map(({ item, answer }) => {
              const isOpen = open === item.question.id
              return (
                <li key={item.question.id} className="overflow-hidden rounded-2xl border border-[var(--rule)]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : item.question.id)}
                    className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-[var(--paper)]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--bad)_14%,var(--surface))] text-[12px] text-[var(--bad)]">
                      <i className="fa-solid fa-xmark"></i>
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-[var(--text)]">{item.question.prompt}</span>
                    <i className={`fa-solid fa-chevron-down text-[12px] text-[var(--text-muted)] transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
                  </button>
                  {isOpen && (
                    <div className="quiz-in space-y-2 border-t border-[var(--rule)] bg-[var(--paper)] p-4 text-[14.5px] leading-relaxed">
                      <p className="text-[var(--text)]">
                        <span className="font-bold text-[var(--bad)]">Tu respuesta: </span>
                        {answer.chosen >= 0 ? item.options[answer.chosen] : 'Sin responder'}
                      </p>
                      <p className="text-[var(--text)]">
                        <span className="font-bold text-[var(--good)]">Correcta: </span>
                        {item.options[item.answer]}
                      </p>
                      {item.question.explanation && <p className="text-[var(--text-muted)]">{item.question.explanation}</p>}
                      <button type="button" onClick={() => onReview(item.question.lessonId)} className="inline-flex items-center gap-2 pt-1 text-[14px] font-bold text-[var(--ink)]">
                        Repasar la lección {item.question.lessonId}
                        <i className="fa-solid fa-arrow-right text-[11px]"></i>
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
