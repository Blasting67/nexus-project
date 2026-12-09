import React, { useState } from 'react'
import type { BankQuestion } from '../../data/quiz/quizTypes'
import { QUIZ_STYLES } from './QuizRunner'

interface QuickCheckProps {
  questions: BankQuestion[]
  label?: string
}

export const QuickCheck: React.FC<QuickCheckProps> = ({ questions, label = 'Pausa rápida' }) => {
  const [index, setIndex] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [streak, setStreak] = useState(0)
  if (!questions.length) return null
  const question = questions[index % questions.length]
  const right = pick === question.answer

  const choose = (option: number) => {
    if (pick !== null) return
    setPick(option)
    setStreak((value) => (option === question.answer ? value + 1 : 0))
  }

  const another = () => {
    setPick(null)
    setIndex((value) => value + 1)
  }

  return (
    <aside className="quiz-root note-paper relative isolate overflow-hidden rounded-[22px] p-5 sm:p-6" aria-label={label}>
      <style>{QUIZ_STYLES}</style>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[var(--ink)]">
          <i className="fa-solid fa-bolt text-[12px]"></i>
          {label.toUpperCase()}
        </span>
        {streak > 1 && (
          <span key={streak} className="quiz-pop note-num rounded-full bg-[var(--ink)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--bg)]">
            {streak} seguidas
          </span>
        )}
      </div>
      <p key={question.id} className="quiz-in note-display mt-2 text-[19px] font-extrabold leading-snug text-[var(--text)]">
        ¿Verdadero o falso? {question.prompt}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {question.options.map((option, optionIndex) => {
          const isPick = pick === optionIndex
          const isAnswer = pick !== null && optionIndex === question.answer
          const tone = isAnswer
            ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_12%,var(--surface))] text-[var(--good)]'
            : isPick
              ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_10%,var(--surface))] text-[var(--bad)]'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--ink)]'
          return (
            <button
              key={option}
              type="button"
              disabled={pick !== null}
              onClick={() => choose(optionIndex)}
              className={`flex items-center justify-center gap-2 rounded-2xl border-[1.5px] py-3.5 text-[16px] font-bold transition-colors disabled:cursor-default ${tone}`}
            >
              <i className={`fa-solid ${optionIndex === 0 ? 'fa-check' : 'fa-xmark'}`}></i>
              {option}
            </button>
          )
        })}
      </div>
      {pick !== null && (
        <div className="quiz-in mt-4 flex flex-wrap items-end justify-between gap-3" aria-live="polite">
          <p className="max-w-[56ch] text-[15px] leading-relaxed text-[var(--text)]">
            <strong style={{ color: right ? 'var(--good)' : 'var(--bad)' }}>{right ? 'Bien visto. ' : 'Casi. '}</strong>
            {question.explanation || `Es ${question.options[question.answer].toLowerCase()}.`}
          </p>
          <button
            type="button"
            onClick={another}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--rule)] px-4 py-2 text-[14px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--surface)]"
          >
            Otra
            <i className="fa-solid fa-arrow-right text-[11px]"></i>
          </button>
        </div>
      )}
    </aside>
  )
}
