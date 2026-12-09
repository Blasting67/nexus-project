import React, { useEffect, useId, useRef, useState } from 'react'
import { SketchBoard } from './FormulaSketch'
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
  renderFormula?: (state: S, stepIndex: number) => React.ReactNode
}

const SPEEDS = [
  { label: 'Lento', ms: 3200 },
  { label: 'Normal', ms: 2200 },
  { label: 'Rápido', ms: 1300 },
]

export function StepPlayer<S>({ steps, code, codeTitle = 'Cálculo paso a paso', render, renderFormula }: StepPlayerProps<S>) {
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
      <div className="border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">{render(step.state, safeIndex)}</div>
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="min-w-0 space-y-4">
          <div key={safeIndex} className="lab-pop border-y border-r border-l-[3px] border-[var(--rule)] border-l-[var(--ink)] bg-[var(--paper)] p-4">
            <div className="note-num text-[11.5px] font-bold text-[var(--ink)]">
              Paso {safeIndex + 1} de {steps.length}
            </div>
            <div className="mt-1 text-[18px] font-extrabold leading-snug text-[var(--text)]">{step.title}</div>
            <p className="mt-1 text-[15px] leading-relaxed text-[var(--text)]">{step.text}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => go(safeIndex - 1)}
              disabled={safeIndex === 0}
              aria-label="Paso anterior"
              className="flex h-10 w-10 items-center justify-center border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--text)] hover:bg-[var(--paper)] disabled:opacity-40"
            >
              <i className="fa-solid fa-backward-step"></i>
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex h-10 items-center justify-center gap-2 border-[1.5px] border-[var(--text)] bg-[var(--text)] px-4 text-[14.5px] font-bold text-[var(--bg)] transition-colors hover:bg-[var(--ink)] hover:border-[var(--ink)]"
            >
              <i className={`fa-solid ${playing ? 'fa-pause' : safeIndex >= steps.length - 1 ? 'fa-rotate-left' : 'fa-play'} text-xs`}></i>
              {playing ? 'Pausar' : safeIndex >= steps.length - 1 ? 'Repetir' : 'Reproducir'}
            </button>
            <button
              type="button"
              onClick={() => go(safeIndex + 1)}
              disabled={safeIndex >= steps.length - 1}
              aria-label="Paso siguiente"
              className="flex h-10 w-10 items-center justify-center border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--text)] hover:bg-[var(--paper)] disabled:opacity-40"
            >
              <i className="fa-solid fa-forward-step"></i>
            </button>
            <div className="flex divide-x divide-[var(--rule)] border border-[var(--rule)] bg-[var(--surface)]" role="group" aria-label="Velocidad">
              {SPEEDS.map((item, itemIndex) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={speed === itemIndex}
                  onClick={() => setSpeed(itemIndex)}
                  className={`px-3 py-2 text-[12.5px] font-semibold transition-colors ${speed === itemIndex ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'}`}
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
                className={`h-1.5 flex-1 transition-colors ${stepIndex <= safeIndex ? 'bg-[var(--ink)]' : 'bg-[var(--paper-2)]'}`}
              ></button>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          {renderFormula ? (
            renderFormula(step.state, safeIndex)
          ) : (
            <SketchBoard title={codeTitle}>
              <ol className="space-y-1.5 text-[15.5px] leading-relaxed">
                {code.map((line, lineIndex) => {
                  const active = lineIndex === step.line
                  const done = lineIndex < step.line
                  return (
                    <li
                      key={line}
                      className={`lab-line flex items-center gap-3 border-[1.5px] px-3 py-2 ${active ? 'border-[var(--text)] bg-[var(--surface)] font-semibold text-[var(--text)]' : done ? 'border-transparent text-[var(--text)]' : 'border-transparent text-[var(--text-muted)]'}`}
                    >
                      <span className={`note-num flex h-6 w-6 shrink-0 items-center justify-center border text-[11.5px] font-bold ${active ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]' : 'border-[var(--rule)] text-[var(--ink)]'}`}>
                        {lineIndex + 1}
                      </span>
                      <MathText text={line} className="lab-math min-w-0 break-words" />
                    </li>
                  )
                })}
              </ol>
            </SketchBoard>
          )}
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
        <span className="note-num text-[16px] font-extrabold text-[var(--ink)]">{display}</span>
      </div>
      <input id={id} type="range" className="lab-range mt-2" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      {hint && <div className="mt-1 text-[12.5px] text-[var(--text-muted)]">{hint}</div>}
    </div>
  )
}

export const LabStat: React.FC<{ label: string; value: string; tone?: 'good' | 'bad' | 'warn' | 'ink'; sub?: string }> = ({ label, value, tone = 'ink', sub }) => (
  <div className="border border-[var(--rule)] border-t-2 bg-[var(--surface)] px-4 py-3" style={{ borderTopColor: `var(--${tone === 'ink' ? 'ink' : tone})` }}>
    <div className="text-[12.5px] font-medium text-[var(--text-muted)]">{label}</div>
    <div className="note-num lab-anim mt-0.5 text-[22px] font-black leading-tight" style={{ color: `var(--${tone === 'ink' ? 'ink' : tone})` }}>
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
    className={`lab-anim flex gap-3 border-y border-r border-l-[4px] p-4 ${solved ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))]' : 'border-[var(--rule)] border-l-[var(--ink)] bg-[var(--paper)]'}`}
    aria-live="polite"
  >
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center border ${solved ? 'border-[var(--good)] bg-[var(--good)] text-white' : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)]'}`}>
      <i className={`fa-solid ${solved ? 'fa-check' : 'fa-bullseye'} text-[14px]`}></i>
    </span>
    <div>
      <div className="text-[11.5px] font-bold text-[var(--ink)]">Reto</div>
      <div className="text-[16px] font-extrabold text-[var(--text)]">{title}</div>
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
    <article className="lab-root border-[1.5px] border-[var(--text)] bg-[var(--surface)]">
      <style>{LAB_STYLES}</style>
      <header className="flex flex-wrap items-start gap-4 border-b border-[var(--rule)] bg-[var(--paper)] p-5 sm:p-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--text)] text-[17px] text-[var(--bg)]">
          <i className={icon}></i>
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[20px] font-black leading-tight text-[var(--text)]">{title}</h3>
          <p className="mt-1 text-[15px] leading-relaxed text-[var(--text-muted)]">{text}</p>
        </div>
        {steps && (
          <div className="flex w-full divide-x divide-[var(--rule)] border border-[var(--text)] bg-[var(--surface)] sm:w-auto" role="tablist" aria-label="Modo del laboratorio">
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
                className={`flex flex-1 items-center justify-center gap-2 px-4 py-2 text-[13.5px] font-bold transition-colors sm:flex-none ${mode === id ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'}`}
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
    <div className="relative h-36 w-20 overflow-hidden border-2 border-[var(--rule)] bg-[var(--paper)]">
      <div className="lab-anim absolute inset-x-0 bottom-0" style={{ height: `${Math.max(4, Math.min(100, level * 100))}%`, background: color }}>
        <div className="absolute inset-x-0 top-0 h-2 bg-white/25"></div>
      </div>
      {delta && (
        <span
          key={delta}
          className="lab-pop absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap border border-[var(--rule)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold"
          style={{ color: `var(--${deltaTone || 'ink'})` }}
        >
          {delta}
        </span>
      )}
    </div>
    <div className="text-center">
      <div className="note-num text-[15px] font-extrabold text-[var(--text)]">{amount}</div>
      <div className="text-[12px] font-semibold text-[var(--text-muted)]">{label}</div>
    </div>
  </div>
)
