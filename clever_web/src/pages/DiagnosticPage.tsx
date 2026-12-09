import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlatform } from '../context/PlatformContext'
import { COURSE_LESSONS, COURSE_TOPICS } from '../data/course'
import { PLACEMENT_QUESTIONS } from '../data/diagnosticQuestions'
import type { DiagnosticVisual, PlacementQuestion } from '../data/diagnosticQuestions'
import { createRandom } from '../data/quiz/quizEngine'
import type { DiagnosticResult } from '../types/platform'
import { NOTE_STYLES, Rosette, SmallRosette } from '../components/note/NoteKit'
import { QUIZ_STYLES } from '../components/quiz/QuizRunner'

const UNKNOWN = -2
const LETTERS = ['A', 'B', 'C', 'D']
const LEVEL_LABELS = ['', 'Básica', 'Intermedia', 'Avanzada']

interface PreparedQuestion extends PlacementQuestion {
  shuffled: string[]
  correct: number
}

const prepare = (seed: string): PreparedQuestion[] => {
  const random = createRandom(seed)
  return PLACEMENT_QUESTIONS.map((question) => {
    const order = question.options.map((_, index) => index).sort(() => random() - 0.5)
    return { ...question, shuffled: order.map((index) => question.options[index]), correct: order.indexOf(question.answer) }
  })
}

const CandleArt: React.FC = () => (
  <svg viewBox="0 0 220 150" className="mx-auto h-36 w-auto" aria-hidden="true">
    <line x1="80" y1="14" x2="80" y2="136" stroke="var(--good)" strokeWidth="3" />
    <rect x="62" y="40" width="36" height="66" rx="4" fill="var(--good)" />
    {[
      [14, 'máximo'],
      [40, '?'],
      [106, '?'],
      [136, 'mínimo'],
    ].map(([y, label]) => (
      <g key={String(y)}>
        <line x1="104" y1={Number(y)} x2="132" y2={Number(y)} stroke="var(--rule)" strokeDasharray="3 3" />
        <text x="138" y={Number(y) + 4} fontSize="13" fontWeight="700" fill="var(--text-muted)">
          {String(label)}
        </text>
      </g>
    ))}
  </svg>
)

const TrendArt: React.FC = () => (
  <svg viewBox="0 0 260 130" className="mx-auto h-32 w-auto" aria-hidden="true">
    <polyline points="10,112 50,80 75,96 120,58 145,74 195,34 220,50 250,16" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
    {[
      [50, 80],
      [120, 58],
      [195, 34],
    ].map(([x, y]) => (
      <circle key={x} cx={x} cy={y} r="5" fill="var(--good)" />
    ))}
    {[
      [75, 96],
      [145, 74],
      [220, 50],
    ].map(([x, y]) => (
      <circle key={x} cx={x} cy={y} r="5" fill="var(--warn)" />
    ))}
  </svg>
)

const DrawdownArt: React.FC = () => (
  <div className="flex items-end justify-center gap-6">
    {[
      ['Inicio', 100, '$10,000'],
      ['Después de −50%', 50, '$5,000'],
      ['Meta', 100, '$10,000'],
    ].map(([label, height, amount], index) => (
      <div key={String(label)} className="flex flex-col items-center gap-1.5">
        <span className="note-num text-[13px] font-bold text-[var(--text)]">{String(amount)}</span>
        <div
          className={`w-14 rounded-xl ${index === 1 ? 'bg-[var(--bad)]' : index === 2 ? 'border-2 border-dashed border-[var(--ink)] bg-transparent' : 'bg-[var(--ink)]'}`}
          style={{ height: `${Number(height)}px` }}
        ></div>
        <span className="text-[12px] font-semibold text-[var(--text-muted)]">{String(label)}</span>
      </div>
    ))}
  </div>
)

const PoolArt: React.FC = () => (
  <div className="flex items-center justify-center gap-5">
    {[
      ['100', 'ETH', 'linear-gradient(180deg,#8ea2ff,#5b6ee1)'],
      ['200,000', 'USDC', 'linear-gradient(180deg,#6fc3ff,#2775ca)'],
    ].map(([amount, label, color]) => (
      <div key={label} className="flex items-center gap-2.5">
        <div className="relative h-16 w-11 overflow-hidden rounded-xl border-2 border-[var(--rule)] bg-[var(--paper)]">
          <div className="absolute inset-x-0 bottom-0 h-[72%]" style={{ background: color }}></div>
        </div>
        <div>
          <div className="note-num note-display text-[18px] font-extrabold text-[var(--text)]">{amount}</div>
          <div className="text-[12px] font-bold text-[var(--text-muted)]">{label}</div>
        </div>
      </div>
    ))}
  </div>
)

const LoanArt: React.FC = () => (
  <div className="mx-auto grid max-w-sm gap-2">
    {[
      ['Colateral', 100, '$10,000', 'linear-gradient(90deg,#8ea2ff,#5b6ee1)'],
      ['Deuda', 60, '$6,000', 'linear-gradient(90deg,#fda4af,#e11d48)'],
    ].map(([label, width, amount, color]) => (
      <div key={String(label)} className="flex items-center gap-3">
        <span className="w-20 text-right text-[12.5px] font-bold text-[var(--text-muted)]">{String(label)}</span>
        <div className="relative h-5 flex-1 overflow-hidden rounded-full bg-[var(--paper-2)]">
          <div className="h-full rounded-full" style={{ width: `${Number(width)}%`, background: String(color) }}></div>
          {label === 'Colateral' && <div className="absolute inset-y-0 left-[80%] w-0.5 bg-[var(--text)]"></div>}
        </div>
        <span className="note-num w-16 text-[13px] font-extrabold text-[var(--text)]">{String(amount)}</span>
      </div>
    ))}
  </div>
)

const VISUALS: Record<DiagnosticVisual, React.FC> = { candle: CandleArt, trend: TrendArt, drawdown: DrawdownArt, pool: PoolArt, loan: LoanArt }

const bandOf = (ratio: number) =>
  ratio >= 0.67
    ? { label: 'Dominado', tone: 'var(--good)', icon: 'fa-solid fa-circle-check' }
    : ratio >= 0.34
      ? { label: 'En camino', tone: 'var(--warn)', icon: 'fa-solid fa-circle-half-stroke' }
      : { label: 'Por aprender', tone: 'var(--text-muted)', icon: 'fa-regular fa-circle' }

export const DiagnosticPage: React.FC = () => {
  const { user, isGuest, saveDiagnostic } = usePlatform()
  const navigate = useNavigate()
  const questions = useMemo(() => prepare(`${user.username || 'invitado'}:diagnostico`), [user.username])
  const [stage, setStage] = useState<'intro' | 'quiz' | 'result'>('intro')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1))
  const [result, setResult] = useState<DiagnosticResult | null>(null)

  const question = questions[index]
  const Visual = question.visual ? VISUALS[question.visual] : null
  const topic = COURSE_TOPICS.find((item) => item.number === question.topic) || COURSE_TOPICS[0]

  const finish = (final: number[], finishedAt: number) => {
    const weights = questions.reduce((sum, item) => sum + item.level, 0)
    const earned = questions.reduce((sum, item, itemIndex) => sum + (final[itemIndex] === item.correct ? item.level : 0), 0)
    const ratio = earned / weights
    const correctCount = questions.filter((item, itemIndex) => final[itemIndex] === item.correct).length
    const unknown = final.filter((value) => value === UNKNOWN).length
    const topics = COURSE_TOPICS.map((item) => ({
      topic: item.number,
      total: questions.filter((entry) => entry.topic === item.number).length,
      correct: questions.filter((entry, entryIndex) => entry.topic === item.number && final[entryIndex] === entry.correct).length,
    }))
    const firstGap = topics.find((item) => item.correct / item.total < 0.67)
    const startLesson = firstGap ? COURSE_LESSONS.findIndex((lesson) => lesson.topicNumber === firstGap.topic) : 0
    const level: DiagnosticResult['level'] = ratio >= 0.7 ? 'Avanzado' : ratio >= 0.35 ? 'Intermedio' : 'Principiante'
    const profile =
      level === 'Avanzado'
        ? 'Ya manejas buena parte del temario. Úsalo para repasar a buen ritmo y profundizar en los temas que te costaron.'
        : level === 'Intermedio'
          ? 'Tienes bases sólidas en algunos temas. El curso te ayudará a conectar lo que sabes y a cubrir los huecos.'
          : 'Estás empezando, y es el mejor momento: el curso va de lo básico a lo avanzado, un tema a la vez.'
    const next: DiagnosticResult = {
      category: 'curso',
      knowledge: Math.round(ratio * 100),
      decisionMaking: Math.round((topics.filter((item) => item.topic >= 5).reduce((sum, item) => sum + item.correct / item.total, 0) / 2) * 100),
      analyticalThinking: Math.round((topics.filter((item) => item.topic === 2 || item.topic === 3).reduce((sum, item) => sum + item.correct / item.total, 0) / 2) * 100),
      level,
      date: finishedAt,
      score: correctCount,
      total: questions.length,
      unknown,
      topics,
      startLesson: Math.max(0, startLesson),
      profile,
    }
    if (!isGuest) saveDiagnostic(next)
    setResult(next)
    setStage('result')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const choose = (value: number) => {
    const updated = answers.map((item, itemIndex) => (itemIndex === index ? value : item))
    setAnswers(updated)
    window.setTimeout(() => {
      if (index < questions.length - 1) setIndex(index + 1)
      else finish(updated, Date.now())
    }, 260)
  }

  if (stage === 'intro') {
    return (
      <div className="note-home mx-auto max-w-3xl py-8">
        <style>{NOTE_STYLES}</style>
        <section className="note-bill note-paper note-enter relative isolate overflow-hidden rounded-[28px] p-7 sm:p-10">
          <Rosette className="pointer-events-none absolute -right-32 -top-40 -z-10 h-[420px] w-[420px] opacity-80" />
          <div className="note-wide text-xs font-extrabold text-[var(--ink)]">DIAGNÓSTICO INICIAL</div>
          <h1 className="note-display mt-3 text-[clamp(2.1rem,5vw,3.4rem)] font-black leading-[1.02] text-[var(--text)]">Descubramos desde dónde empiezas</h1>
          <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-[var(--text-muted)]">
            {questions.length} preguntas de los 6 temas del curso, de básicas a avanzadas. No cuenta para tu calificación: sirve para darte un mapa de lo que ya dominas y lo que vas a aprender.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {[
              ['fa-solid fa-map', 'Tu mapa por tema', 'Qué dominas y qué te falta en cada tema.'],
              ['fa-regular fa-lightbulb', 'Conceptos clave', 'Lo que no sabías, explicado en una línea.'],
              ['fa-solid fa-route', 'Por dónde empezar', 'Las lecciones donde debes poner más atención.'],
            ].map(([icon, title, text]) => (
              <div key={title} className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-4">
                <i className={`${icon} text-[var(--ink)]`}></i>
                <div className="note-display mt-2 text-[16px] font-extrabold text-[var(--text)]">{title}</div>
                <p className="mt-1 text-[14px] leading-relaxed text-[var(--text-muted)]">{text}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-3 rounded-2xl bg-[var(--surface)] p-4 text-[15px] leading-relaxed text-[var(--text)]">
            <i className="fa-regular fa-hand mt-1 text-[var(--ink)]"></i>
            Si no sabes una respuesta, elige «No lo sé». Adivinar hace que el diagnóstico sea menos preciso.
          </p>
          <button type="button" onClick={() => setStage('quiz')} className="note-btn note-btn-ink mt-7">
            Comenzar diagnóstico
            <i className="fa-solid fa-arrow-right text-sm"></i>
          </button>
        </section>
      </div>
    )
  }

  if (stage === 'result' && result) {
    const missed = questions.filter((item, itemIndex) => answers[itemIndex] !== item.correct)
    const strong = (result.topics || []).filter((item) => item.correct / item.total >= 0.67)
    const start = COURSE_LESSONS[result.startLesson || 0]
    const ring = 2 * Math.PI * 62
    return (
      <div className="note-home quiz-root mx-auto max-w-5xl space-y-6 py-8">
        <style>{NOTE_STYLES}</style>
        <style>{QUIZ_STYLES}</style>
        <section className="note-bill note-paper quiz-in relative isolate overflow-hidden rounded-[28px] p-7 sm:p-10">
          <Rosette className="pointer-events-none absolute -right-32 -top-40 -z-10 h-[420px] w-[420px] opacity-70" />
          <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
            <svg viewBox="0 0 160 160" className="mx-auto h-44 w-44" role="img" aria-label={`Dominio ${result.knowledge}%`}>
              <circle cx="80" cy="80" r="62" stroke="var(--paper-2)" strokeWidth="14" fill="none" />
              <circle
                cx="80"
                cy="80"
                r="62"
                stroke="var(--ink)"
                strokeWidth="14"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={ring}
                strokeDashoffset={ring * (1 - result.knowledge / 100)}
                transform="rotate(-90 80 80)"
                className="quiz-ring"
              />
              <text x="80" y="84" textAnchor="middle" fontSize="34" fontWeight="900" fill="var(--text)" style={{ fontFamily: 'var(--font-display)' }}>
                {result.knowledge}%
              </text>
              <text x="80" y="106" textAnchor="middle" fontSize="12.5" fill="var(--text-muted)">
                dominio
              </text>
            </svg>
            <div>
              <div className="note-wide text-xs font-extrabold text-[var(--ink)]">TU NIVEL</div>
              <h1 className="note-display mt-1 text-[clamp(2.2rem,5vw,3.4rem)] font-black leading-none text-[var(--text)]">{result.level}</h1>
              <p className="mt-3 max-w-[56ch] text-[16.5px] leading-relaxed text-[var(--text-muted)]">{result.profile}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-[13.5px] font-semibold">
                <span className="note-num rounded-full bg-[var(--surface)] px-3 py-1.5 text-[var(--text)]">
                  {result.score} de {result.total} correctas
                </span>
                <span className="rounded-full bg-[var(--surface)] px-3 py-1.5 text-[var(--text)]">El puntaje pesa más las preguntas avanzadas</span>
                {(result.unknown || 0) > 0 && (
                  <span className="note-num rounded-full bg-[var(--surface)] px-3 py-1.5 text-[var(--text)]">
                    <i className="fa-regular fa-hand mr-1.5 text-[var(--ink)]"></i>
                    {result.unknown} veces dijiste «No lo sé»: gracias por la honestidad
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="note-card p-6">
            <h2 className="note-display text-xl font-extrabold text-[var(--text)]">Tu mapa por tema</h2>
            <ul className="mt-5 space-y-4">
              {(result.topics || []).map((item) => {
                const info = COURSE_TOPICS.find((entry) => entry.number === item.topic)
                const band = bandOf(item.correct / item.total)
                return (
                  <li key={item.topic} className="flex items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)]">
                      <i className={info?.icon}></i>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="truncate text-[15.5px] font-bold text-[var(--text)]">
                          {item.topic}. {info?.shortTitle}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: band.tone }}>
                          <i className={`${band.icon} text-[11px]`}></i>
                          {band.label}
                        </span>
                      </span>
                      <span className="mt-2 flex gap-1">
                        {Array.from({ length: item.total }).map((_, dot) => (
                          <span key={dot} className="h-2.5 flex-1 rounded-full" style={{ background: dot < item.correct ? band.tone : 'var(--paper-2)' }}></span>
                        ))}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>

          <aside className="space-y-4">
            <section className="note-paper relative isolate overflow-hidden rounded-[22px] p-6">
              <SmallRosette className="pointer-events-none absolute -bottom-10 -right-10 -z-10 h-36 w-36 opacity-50" />
              <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">PON ATENCIÓN DESDE</div>
              <div className="note-display mt-1 text-[22px] font-black leading-tight text-[var(--text)]">Lección {start.id}</div>
              <p className="mt-1 text-[15px] leading-relaxed text-[var(--text)]">{start.title}</p>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--text-muted)]">
                {strong.length
                  ? `Ya dominas ${strong.length === 1 ? 'un tema' : `${strong.length} temas`}: podrás avanzar más rápido en ${strong.length === 1 ? 'él' : 'ellos'}.`
                  : 'Te conviene recorrer el curso en orden desde el principio.'}
              </p>
              <button type="button" onClick={() => navigate('/aprender')} className="note-btn note-btn-ink mt-5 w-full">
                Ir a mi camino
                <i className="fa-solid fa-arrow-right text-sm"></i>
              </button>
            </section>
          </aside>
        </div>

        {missed.length > 0 && (
          <section className="note-card p-6">
            <h2 className="note-display text-xl font-extrabold text-[var(--text)]">Lo que vas a aprender</h2>
            <p className="mt-1 text-[15px] text-[var(--text-muted)]">Las ideas de las preguntas que fallaste o no sabías, en una línea cada una.</p>
            <ul className="mt-5 grid gap-3 md:grid-cols-2">
              {missed.map((item) => (
                <li key={item.id} className="rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--ink)]">Lección {item.lessonId}</span>
                    <span className="text-[12px] font-semibold text-[var(--text-muted)]">Dificultad {LEVEL_LABELS[item.level].toLowerCase()}</span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--text)]">{item.learn}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="note-home quiz-root mx-auto max-w-3xl space-y-5 py-8">
      <style>{NOTE_STYLES}</style>
      <style>{QUIZ_STYLES}</style>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">DIAGNÓSTICO INICIAL</div>
          <div className="note-num text-[14px] font-semibold text-[var(--text-muted)]">
            Pregunta {index + 1} de {questions.length}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIndex(Math.max(0, index - 1))}
          disabled={index === 0}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--rule)] px-4 py-2 text-[13.5px] font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--ink)] disabled:opacity-40"
        >
          <i className="fa-solid fa-arrow-left text-[12px]"></i>
          Anterior
        </button>
      </div>
      <div className="flex gap-2" aria-hidden="true">
        {COURSE_TOPICS.map((item) => {
          const group = questions.map((entry, entryIndex) => ({ entry, entryIndex })).filter(({ entry }) => entry.topic === item.number)
          return (
            <div key={item.number} className="flex flex-1 gap-[3px]">
              {group.map(({ entryIndex }) => (
                <span
                  key={entryIndex}
                  className={`h-2 flex-1 rounded-full transition-colors ${answers[entryIndex] !== -1 ? 'bg-[var(--ink)]' : entryIndex === index ? 'bg-[color-mix(in_srgb,var(--ink)_45%,var(--paper-2))]' : 'bg-[var(--paper-2)]'}`}
                ></span>
              ))}
            </div>
          )
        })}
      </div>
      <section key={question.id} className="quiz-in note-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-3 py-1 text-[12.5px] font-bold text-[var(--bg)]">
            <i className={`${topic.icon} text-[11px]`}></i>
            Tema {topic.number} · {topic.shortTitle}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full border border-[var(--rule)] px-3 py-1 text-[12.5px] font-semibold text-[var(--text-muted)]"
            aria-label={`Dificultad ${LEVEL_LABELS[question.level]}`}
          >
            {[1, 2, 3].map((dot) => (
              <span key={dot} className={`h-1.5 w-1.5 rounded-full ${dot <= question.level ? 'bg-[var(--ink)]' : 'bg-[var(--paper-2)]'}`}></span>
            ))}
            <span className="ml-1">{LEVEL_LABELS[question.level]}</span>
          </span>
        </div>
        <h1 className="note-display mt-4 text-[clamp(1.3rem,2.6vw,1.75rem)] font-extrabold leading-snug text-[var(--text)]">{question.prompt}</h1>
        {Visual && (
          <div className="mt-5 rounded-2xl border border-dashed border-[var(--rule)] bg-[var(--paper)] p-4">
            <Visual />
          </div>
        )}
        <div className="mt-6 grid gap-3">
          {question.shuffled.map((option, optionIndex) => {
            const selected = answers[index] === optionIndex
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(optionIndex)}
                className={`flex items-center gap-4 rounded-2xl border-[1.5px] p-4 text-left transition-colors ${selected ? 'border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_9%,var(--surface))]' : 'border-[var(--border)] bg-[var(--surface)] hover:border-[color-mix(in_srgb,var(--ink)_45%,var(--border))]'}`}
              >
                <span
                  className={`note-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold ${selected ? 'bg-[var(--ink)] text-[var(--bg)]' : 'border border-[var(--rule)] text-[var(--ink)]'}`}
                >
                  {LETTERS[optionIndex]}
                </span>
                <span className="text-[16px] font-medium leading-snug text-[var(--text)]">{option}</span>
              </button>
            )
          })}
          <button
            type="button"
            aria-pressed={answers[index] === UNKNOWN}
            onClick={() => choose(UNKNOWN)}
            className={`flex items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed p-3.5 text-[15px] font-semibold transition-colors ${answers[index] === UNKNOWN ? 'border-[var(--ink)] text-[var(--ink)]' : 'border-[var(--rule)] text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
          >
            <i className="fa-regular fa-hand text-[14px]"></i>
            No lo sé
          </button>
        </div>
      </section>
    </div>
  )
}
