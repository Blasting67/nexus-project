import React, { useEffect, useId, useRef, useState } from 'react'
import { LAB_STYLES } from './labFormat'
import { MathText } from './MathText'

export interface LabStep<S> {
  title: string
  text: string
  line: number
  state: S
}

interface StepPlayerProps<S> {
  steps: LabStep<S>[]
  code: string[]
  codeTitle?: string
  render: (state: S, stepIndex: number) => React.ReactNode
}

const SPEEDS = [
  { label: 'Lento', ms: 3200 },
  { label: 'Normal', ms: 2200 },
  { label: 'Rápido', ms: 1300 },
]

export function StepPlayer<S>({ steps, code, codeTitle = 'Cálculo paso a paso', render }: StepPlayerProps<S>) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const timer = useRef<number | null>(null)
  const safeIndex = Math.min(index, steps.length - 1)
  const step = steps[safeIndex]

  useEffect(() => {
    if (!playing) return
    timer.current = window.setTimeout(() => {
      if (safeIndex >= steps.length - 1) setPlaying(false)
      else setIndex(safeIndex + 1)
    }, SPEEDS[speed].ms)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [playing, safeIndex, speed, steps.length])

  const go = (next: number) => {
    setPlaying(false)
    setIndex(Math.max(0, Math.min(steps.length - 1, next)))
  }

  const togglePlay = () => {
    if (safeIndex >= steps.length - 1) {
      setIndex(0)
      setPlaying(true)
      return
    }
    setPlaying((value) => !value)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">{render(step.state, safeIndex)}</div>
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div key={safeIndex} className="lab-pop rounded-[18px] border border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_6%,var(--surface))] p-4">
            <div className="note-num note-wide text-[10px] font-extrabold text-[var(--ink)]">
              PASO {safeIndex + 1} DE {steps.length}
            </div>
            <div className="note-display mt-1 text-[18px] font-extrabold leading-snug text-[var(--text)]">{step.title}</div>
            <p className="mt-1 text-[15px] leading-relaxed text-[var(--text)]">{step.text}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => go(safeIndex - 1)}
              disabled={safeIndex === 0}
              aria-label="Paso anterior"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)] transition-colors hover:bg-[var(--paper)] disabled:opacity-40"
            >
              <i className="fa-solid fa-backward-step"></i>
            </button>
            <button type="button" onClick={togglePlay} className="note-btn note-btn-ink !h-11 !px-5 text-[15px]">
              <i className={`fa-solid ${playing ? 'fa-pause' : safeIndex >= steps.length - 1 ? 'fa-rotate-left' : 'fa-play'} text-sm`}></i>
              {playing ? 'Pausar' : safeIndex >= steps.length - 1 ? 'Repetir' : 'Reproducir'}
            </button>
            <button
              type="button"
              onClick={() => go(safeIndex + 1)}
              disabled={safeIndex >= steps.length - 1}
              aria-label="Paso siguiente"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)] transition-colors hover:bg-[var(--paper)] disabled:opacity-40"
            >
              <i className="fa-solid fa-forward-step"></i>
            </button>
            <div className="flex overflow-hidden rounded-full border border-[var(--rule)]" role="group" aria-label="Velocidad">
              {SPEEDS.map((item, itemIndex) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={speed === itemIndex}
                  onClick={() => setSpeed(itemIndex)}
                  className={`px-3 py-2 text-[13px] font-semibold transition-colors ${speed === itemIndex ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-1" aria-hidden="true">
            {steps.map((item, stepIndex) => (
              <button
                key={item.title + stepIndex}
                type="button"
                tabIndex={-1}
                onClick={() => go(stepIndex)}
                className={`h-1.5 flex-1 rounded-full transition-colors ${stepIndex <= safeIndex ? 'bg-[var(--ink)]' : 'bg-[var(--paper-2)]'}`}
              ></button>
            ))}
          </div>
        </div>
        <div className="rounded-[18px] border-[1.5px] border-[var(--rule)] bg-[var(--paper)] p-4">
          <div className="mb-3 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
            <i className="fa-solid fa-square-root-variable text-[12px]"></i>
            {codeTitle}
          </div>
          <ol className="space-y-1.5 text-[15.5px] leading-relaxed">
            {code.map((line, lineIndex) => {
              const active = lineIndex === step.line
              const done = lineIndex < step.line
              return (
                <li
                  key={line}
                  className={`lab-line flex gap-3 rounded-xl border-[1.5px] px-3 py-2 ${active ? 'border-[var(--ink)] bg-[var(--surface)] font-semibold text-[var(--text)] shadow-[0_8px_18px_-14px_rgba(10,20,40,.5)]' : done ? 'border-transparent text-[var(--text)]' : 'border-transparent text-[var(--text-muted)]'}`}
                >
                  <span className={`note-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold ${active ? 'bg-[var(--ink)] text-[var(--bg)]' : 'border border-[var(--rule)] text-[var(--ink)]'}`}>{lineIndex + 1}</span>
                  <MathText text={line} className="lab-math min-w-0 break-words" />
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </div>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  display: string
  hint?: string
}

export const LabSlider: React.FC<SliderProps> = ({ label, value, min, max, step = 1, onChange, display, hint }) => {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold text-[var(--text)]">
          {label}
        </label>
        <span className="note-num note-display text-[16px] font-extrabold text-[var(--ink)]">{display}</span>
      </div>
      <input id={id} type="range" className="lab-range mt-2" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      {hint && <div className="mt-1 text-[12.5px] text-[var(--text-muted)]">{hint}</div>}
    </div>
  )
}

export const LabStat: React.FC<{ label: string; value: string; tone?: 'good' | 'bad' | 'warn' | 'ink'; sub?: string }> = ({ label, value, tone = 'ink', sub }) => (
  <div className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] px-4 py-3">
    <div className="text-[12.5px] font-medium text-[var(--text-muted)]">{label}</div>
    <div className="note-display note-num lab-anim mt-0.5 text-[22px] font-black leading-tight" style={{ color: `var(--${tone === 'ink' ? 'ink' : tone})` }}>
      {value}
    </div>
    {sub && <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">{sub}</div>}
  </div>
)

interface ChallengeProps {
  title: string
  text: string
  solved: boolean
  successText: string
}

export const LabChallenge: React.FC<ChallengeProps> = ({ title, text, solved, successText }) => (
  <div
    className={`lab-anim flex gap-3 rounded-2xl border-[1.5px] p-4 ${solved ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))]' : 'border-dashed border-[var(--rule)] bg-[var(--paper)]'}`}
    aria-live="polite"
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${solved ? 'bg-[var(--good)] text-white' : 'border border-[var(--rule)] text-[var(--ink)]'}`}>
      <i className={`fa-solid ${solved ? 'fa-check' : 'fa-bullseye'}`}></i>
    </span>
    <div>
      <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">RETO</div>
      <div className="note-display text-[16px] font-extrabold text-[var(--text)]">{title}</div>
      <p className="mt-0.5 text-[14.5px] leading-relaxed text-[var(--text)]">{solved ? successText : text}</p>
    </div>
  </div>
)

type LabMode = 'steps' | 'free'

interface LabShellProps {
  icon: string
  title: string
  text: string
  steps?: React.ReactNode
  free: React.ReactNode
}

export const LabShell: React.FC<LabShellProps> = ({ icon, title, text, steps, free }) => {
  const [mode, setMode] = useState<LabMode>(steps ? 'steps' : 'free')
  return (
    <article className="lab-root note-card overflow-hidden">
      <style>{LAB_STYLES}</style>
      <header className="flex flex-wrap items-start gap-4 border-b border-[var(--rule)] p-5 sm:p-6">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--ink)] text-[18px] text-[var(--bg)]">
          <i className={icon}></i>
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="note-display text-[21px] font-black leading-tight text-[var(--text)]">{title}</h3>
          <p className="mt-1 text-[15px] leading-relaxed text-[var(--text-muted)]">{text}</p>
        </div>
        {steps && (
          <div className="flex w-full overflow-hidden rounded-full border border-[var(--rule)] sm:w-auto" role="tablist" aria-label="Modo del laboratorio">
            {(
              [
                ['steps', 'Paso a paso', 'fa-solid fa-person-chalkboard'],
                ['free', 'Experimenta', 'fa-solid fa-sliders'],
              ] as [LabMode, string, string][]
            ).map(([id, label, glyph]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
                className={`flex flex-1 items-center justify-center gap-2 px-4 py-2.5 text-[14px] font-bold transition-colors sm:flex-none ${mode === id ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
              >
                <i className={`${glyph} text-[12px]`}></i>
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className="@container p-4 sm:p-6">{mode === 'steps' && steps ? steps : free}</div>
    </article>
  )
}

export const Tank: React.FC<{ label: string; amount: string; level: number; color: string; delta?: string; deltaTone?: 'good' | 'bad' }> = ({ label, amount, level, color, delta, deltaTone }) => (
  <div className="flex flex-col items-center gap-2">
    <div className="relative h-36 w-20 overflow-hidden rounded-[18px] border-2 border-[var(--rule)] bg-[var(--paper)]">
      <div className="lab-anim absolute inset-x-0 bottom-0" style={{ height: `${Math.max(4, Math.min(100, level * 100))}%`, background: color }}>
        <div className="absolute inset-x-0 top-0 h-2 bg-white/25"></div>
      </div>
      {delta && (
        <span
          key={delta}
          className="lab-pop absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold shadow"
          style={{ color: `var(--${deltaTone || 'ink'})` }}
        >
          {delta}
        </span>
      )}
    </div>
    <div className="text-center">
      <div className="note-num note-display text-[15px] font-extrabold text-[var(--text)]">{amount}</div>
      <div className="text-[12px] font-semibold text-[var(--text-muted)]">{label}</div>
    </div>
  </div>
)
