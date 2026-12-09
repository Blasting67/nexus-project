import React, { useEffect } from 'react'
import type { CourseLessonEntry } from '../../data/course'
import { CleverkorMascot3D } from '../CleverkorMascot3D'
import { Rosette } from '../note/NoteKit'

interface LessonDoneModalProps {
  lesson: CourseLessonEntry
  nextLesson: CourseLessonEntry | null
  score: number
  total: number
  attempt: number
  topicNumber: number
  topicDone: number
  topicTotal: number
  onStay: () => void
  onNext: () => void
}

const verdict = (score: number, total: number) => {
  if (score === total) return 'Dominio total'
  if (score >= total * 0.9) return 'Excelente dominio'
  if (score >= total * 0.8) return 'Muy buen dominio'
  return 'Buen dominio'
}

export const LessonDoneModal: React.FC<LessonDoneModalProps> = ({ lesson, nextLesson, score, total, attempt, topicNumber, topicDone, topicTotal, onStay, onNext }) => {
  const result = verdict(score, total)
  const percent = Math.round((topicDone / Math.max(1, topicTotal)) * 100)
  const closesTopic = !nextLesson || nextLesson.topicNumber !== topicNumber

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onStay()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onStay])

  return (
    <div className="note-home fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(5,10,20,0.55)] p-4 backdrop-blur-[3px]" role="presentation" onClick={onStay}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="leccion-superada-titulo"
        onClick={(event) => event.stopPropagation()}
        className="note-paper lesson-done relative isolate max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-[var(--bg-alt)] p-7 text-center sm:p-8"
      >
        <style>
          {
            '.lesson-done{animation:lesson-done .45s cubic-bezier(.23,1,.32,1) both}@keyframes lesson-done{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.lesson-done{animation:none}}'
          }
        </style>
        <Rosette className="pointer-events-none absolute left-1/2 top-0 -z-10 h-80 w-80 -translate-x-1/2 -translate-y-1/3 opacity-70" />
        <button
          type="button"
          onClick={onStay}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--paper-2)]"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>
        <div className="mx-auto -mt-2 h-[150px] w-[150px]" aria-hidden="true">
          <CleverkorMascot3D height="150px" waveTrigger={1} />
        </div>
        <div className="mt-1 inline-flex items-center gap-2 rounded-full border border-[var(--ink)] px-3.5 py-1 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--ink)]">
          <i className="fa-solid fa-crown text-[11px]"></i>
          Lección {lesson.id} superada
        </div>
        <h2 id="leccion-superada-titulo" className="note-display mt-3 text-[clamp(1.9rem,6vw,2.4rem)] font-black leading-tight text-[var(--text)]">
          {result}
        </h2>
        <p className="mx-auto mt-1.5 max-w-[34ch] text-[15.5px] leading-snug text-[var(--text-muted)]">{lesson.title}</p>

        <div className="mx-auto mt-5 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border-[1.5px] border-[var(--rule)] bg-[var(--surface)] px-4 py-2 text-[14.5px]">
          <span className="note-num font-extrabold text-[var(--ink)]">
            {score}/{total} correctas
          </span>
          <span className="h-4 w-px bg-[var(--rule)]"></span>
          <span className="font-semibold text-[var(--text)]">{attempt === 1 ? 'al primer intento' : `en el intento ${attempt}`}</span>
        </div>

        <div className="mt-6 text-left">
          <div className="flex items-center justify-between gap-3 text-[13.5px]">
            <span className="font-bold text-[var(--text)]">
              Tema {topicNumber} ({topicDone} de {topicTotal} lecciones)
            </span>
            <span className="note-num font-bold text-[var(--ink)]">{percent}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--paper-2)]">
            <div className="h-full rounded-full bg-[var(--ink)]" style={{ width: `${percent}%` }}></div>
          </div>
        </div>

        <p className="mt-5 rounded-2xl border border-[var(--rule)] bg-[var(--surface)] px-4 py-3 text-[14.5px] leading-relaxed text-[var(--text)]">
          {closesTopic
            ? `Con esta lección completas el recorrido del Tema ${topicNumber}.`
            : `En la Lección ${nextLesson.id} verás: ${nextLesson.title.charAt(0).toLowerCase()}${nextLesson.title.slice(1)}.`}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={onStay} className="note-btn note-btn-line w-full !text-[15px]">
            Seguir revisando aquí
          </button>
          <button type="button" onClick={onNext} className="note-btn note-btn-ink w-full !text-[15px]">
            {closesTopic ? 'Cerrar el tema' : 'Siguiente lección'}
            <i className="fa-solid fa-arrow-right text-sm"></i>
          </button>
        </div>
      </section>
    </div>
  )
}
