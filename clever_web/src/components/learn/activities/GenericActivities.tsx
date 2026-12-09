import React, { useId, useState } from 'react'
import type { RichBlock } from '../../../data/lessons/richLessonTypes'
import { createRandom } from '../../../data/quiz/quizEngine'
import { MathText } from '../labs/MathText'
import { Calculator } from './Calculator'
import { CandleChart } from './CandleChart'

type BlockOf<T extends RichBlock['type']> = Extract<RichBlock, { type: T }>

interface ActivityProps<T extends RichBlock['type']> {
  block: BlockOf<T>
  onComplete: () => void
}

const shuffled = <T,>(items: T[], seed: string) => {
  const random = createRandom(seed)
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

const Frame: React.FC<{ icon: string; title: string; prompt: string; children: React.ReactNode }> = ({ icon, title, prompt, children }) => (
  <div className="border-[1.5px] border-[var(--text)] bg-[var(--surface)]">
    <div className="flex items-start gap-3 border-b border-[var(--rule)] bg-[var(--paper)] p-4 sm:p-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--text)] text-[15px] text-[var(--bg)]">
        <i className={icon}></i>
      </span>
      <div className="min-w-0">
        <div className="ed-title text-[17px] font-extrabold text-[var(--text)]">{title}</div>
        <p className="mt-0.5 text-[15px] leading-relaxed text-[var(--text)]">{prompt}</p>
      </div>
    </div>
    <div className="@container p-4 sm:p-5">{children}</div>
  </div>
)

export const MatchActivity: React.FC<ActivityProps<'match'>> = ({ block, onComplete }) => {
  const [rights] = useState(() =>
    shuffled(
      block.pairs.map((pair, index) => ({ text: pair.right, index })),
      block.prompt,
    ),
  )
  const [selected, setSelected] = useState<number | null>(null)
  const [solved, setSolved] = useState<number[]>([])
  const [wrong, setWrong] = useState<number | null>(null)

  const pick = (rightIndex: number) => {
    if (selected === null || solved.includes(rightIndex)) return
    if (rightIndex === selected) {
      const next = [...solved, rightIndex]
      setSolved(next)
      setSelected(null)
      setWrong(null)
      if (next.length === block.pairs.length) onComplete()
      return
    }
    setWrong(rightIndex)
  }

  return (
    <Frame icon="fa-solid fa-link" title={block.title || 'Une cada concepto'} prompt={block.prompt}>
      <p className="mb-3 text-[13.5px] font-semibold text-[var(--text-muted)]">
        Toca un concepto y luego su significado. Unidos: {solved.length} de {block.pairs.length}.
      </p>
      <div className="grid gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="grid content-start gap-2">
          {block.pairs.map((pair, index) => {
            const done = solved.includes(index)
            const active = selected === index
            return (
              <button
                key={pair.left}
                type="button"
                disabled={done}
                onClick={() => {
                  setSelected(index)
                  setWrong(null)
                }}
                aria-pressed={active}
                className={` border-[1.5px] px-4 py-3 text-left text-[15px] font-bold transition-colors ${done ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))] text-[var(--good)]' : active ? 'border-[var(--ink)] bg-[var(--text)] text-[var(--bg)]' : 'border-[var(--rule)] text-[var(--text)] hover:border-[var(--ink)]'}`}
              >
                {done && <i className="fa-solid fa-check mr-2 text-[12px]"></i>}
                {pair.left}
              </button>
            )
          })}
        </div>
        <div className="grid content-start gap-2">
          {rights.map((item) => {
            const done = solved.includes(item.index)
            const isWrong = wrong === item.index
            return (
              <button
                key={item.text}
                type="button"
                disabled={done || selected === null}
                onClick={() => pick(item.index)}
                className={` border-[1.5px] px-4 py-3 text-left text-[14.5px] leading-snug transition-colors disabled:cursor-default ${done ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))] text-[var(--text-muted)]' : isWrong ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_8%,var(--surface))] text-[var(--text)]' : selected === null ? 'border-[var(--rule)] text-[var(--text-muted)]' : 'border-[var(--rule)] text-[var(--text)] hover:border-[var(--ink)]'}`}
              >
                {item.text}
              </button>
            )
          })}
        </div>
      </div>
      {wrong !== null && (
        <p className="mt-3 text-[14px] font-semibold text-[var(--bad)]" aria-live="polite">
          Esa no corresponde. Vuelve a leer el concepto e intenta con otra.
        </p>
      )}
    </Frame>
  )
}

export const SortActivity: React.FC<ActivityProps<'sort'>> = ({ block, onComplete }) => {
  const [items] = useState(() => shuffled(block.items, block.prompt))
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const finished = index >= items.length
  const item = items[Math.min(index, items.length - 1)]

  const choose = (bin: string) => {
    if (solved || wrong.includes(bin)) return
    if (bin === item.bin) {
      setSolved(true)
      if (index === items.length - 1) onComplete()
      return
    }
    setWrong((list) => [...list, bin])
  }

  const next = () => {
    setIndex((value) => value + 1)
    setWrong([])
    setSolved(false)
  }

  return (
    <Frame icon="fa-solid fa-layer-group" title={block.title || 'Clasifica cada caso'} prompt={block.prompt}>
      {finished ? (
        <p className="flex items-center gap-2 bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))] px-4 py-3 text-[15px] font-bold text-[var(--good)]">
          <i className="fa-solid fa-circle-check"></i>
          Clasificaste los {items.length} casos correctamente.
        </p>
      ) : (
        <div>
          <div className="mb-2 flex items-center justify-between text-[13px] font-bold text-[var(--text-muted)]">
            <span>
              Caso {index + 1} de {items.length}
            </span>
          </div>
          <p key={item.text} className="rich-in ed-title bg-[var(--paper)] px-4 py-3.5 text-[17px] font-bold leading-snug text-[var(--text)]">
            {item.text}
          </p>
          <div className={`mt-3 grid gap-2.5 ${block.bins.length === 2 ? 'grid-cols-2' : block.bins.length === 3 ? 'sm:grid-cols-3' : 'grid-cols-2'}`}>
            {block.bins.map((bin) => {
              const isWrong = wrong.includes(bin.id)
              const isRight = solved && bin.id === item.bin
              return (
                <button
                  key={bin.id}
                  type="button"
                  disabled={solved || isWrong}
                  onClick={() => choose(bin.id)}
                  className={`flex items-center justify-center gap-2 border-[1.5px] px-3 py-3 text-center text-[14.5px] font-bold transition-colors ${isRight ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_12%,var(--surface))] text-[var(--good)]' : isWrong ? 'border-[var(--bad)] text-[var(--bad)] opacity-70' : 'border-[var(--rule)] text-[var(--text)] hover:border-[var(--ink)]'}`}
                >
                  <i className={`${bin.icon} text-[13px]`}></i>
                  {bin.label}
                </button>
              )
            })}
          </div>
          {(solved || wrong.length > 0) && (
            <div className="rich-in mt-3 flex flex-wrap items-end justify-between gap-3" aria-live="polite">
              <p className="max-w-[58ch] text-[14.5px] leading-relaxed text-[var(--text)]">
                <strong className={solved ? 'text-[var(--good)]' : 'text-[var(--bad)]'}>{solved ? 'Correcto. ' : 'Todavía no. '}</strong>
                {solved ? item.why : 'Piensa en lo que acabas de leer y elige otra opción.'}
              </p>
              {solved && (
                <button type="button" onClick={next} className="ed-btn ed-btn-line">
                  {index === items.length - 1 ? 'Terminar' : 'Siguiente caso'}
                  <i className="fa-solid fa-arrow-right text-[12px]"></i>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Frame>
  )
}

const withCommas = (raw: string) => {
  const negative = /^[-−]/.test(raw.trim())
  const clean = raw.replace(/[^\d.]/g, '')
  const [whole, ...rest] = clean.split('.')
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${negative ? '-' : ''}${rest.length ? `${grouped}.${rest.join('').slice(0, 4)}` : grouped}`
}

export const CalcActivity: React.FC<ActivityProps<'calc'>> = ({ block, onComplete }) => {
  const id = useId()
  const [raw, setRaw] = useState('')
  const [status, setStatus] = useState<'idle' | 'right' | 'wrong'>('idle')
  const [fails, setFails] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const tolerance = block.tolerance ?? Math.max(0.01, Math.abs(block.answer) * 0.005)

  const check = () => {
    const value = Number.parseFloat(raw.replace(/−/g, '-').replace(/[$,%\s]/g, ''))
    const right = Number.isFinite(value) && Math.abs(value - block.answer) <= tolerance
    setStatus(right ? 'right' : 'wrong')
    if (right) onComplete()
    else setFails((count) => count + 1)
  }

  return (
    <Frame icon="fa-solid fa-calculator" title={block.title || 'Calcula'} prompt={block.prompt}>
      <div className={status === 'right' ? '' : 'grid gap-5 @2xl:grid-cols-[minmax(0,1fr)_minmax(280px,320px)] @2xl:items-start'}>
        <div className="min-w-0">
          {block.data && (
            <ul className="mb-4 space-y-1.5 bg-[var(--paper)] px-4 py-3">
              {block.data.map((line) => (
                <li key={line} className="flex gap-2.5 text-[15px] leading-relaxed text-[var(--text)]">
                  <i className="fa-solid fa-angle-right mt-1.5 text-[11px] text-[var(--ink)]"></i>
                  <MathText text={line} />
                </li>
              ))}
            </ul>
          )}
          {status === 'right' ? (
            <div className="rich-in bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))] px-4 py-3">
              <div className="flex items-center gap-2 text-[15px] font-bold text-[var(--good)]">
                <i className="fa-solid fa-circle-check"></i>
                Correcto
              </div>
              <ol className="mt-2 space-y-1">
                {block.solution.map((line, index) => (
                  <li key={line} className="lab-math flex gap-2.5 text-[15px] leading-relaxed text-[var(--text)]">
                    <span className="note-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-[var(--rule)] text-[10.5px] font-bold text-[var(--ink)]">{index + 1}</span>
                    <MathText text={line} />
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                check()
              }}
            >
              <div className="min-w-[200px] flex-1">
                <label htmlFor={id} className="text-[13.5px] font-semibold text-[var(--text)]">
                  Tu resultado
                </label>
                <div className="mt-1 flex items-center border-[1.5px] border-[var(--rule)] bg-[var(--surface)] px-3 focus-within:border-[var(--ink)]">
                  {block.prefix && <span className="text-[var(--text-muted)]">{block.prefix}</span>}
                  <input
                    id={id}
                    inputMode={block.answer < 0 ? 'text' : 'decimal'}
                    value={raw}
                    onChange={(event) => {
                      setRaw(withCommas(event.target.value))
                      setStatus('idle')
                    }}
                    placeholder="0"
                    className="note-num h-11 w-full bg-transparent px-2 text-[16px] font-bold text-[var(--text)] outline-none"
                  />
                  {block.suffix && <span className="text-[var(--text-muted)]">{block.suffix}</span>}
                </div>
              </div>
              <button type="submit" disabled={!raw.trim()} className="ed-btn ed-btn-primary disabled:opacity-50">
                Revisar
              </button>
              {status === 'wrong' && (
                <p className="w-full text-[14px] text-[var(--bad)]" aria-live="polite">
                  Todavía no. {fails >= 2 ? 'Abre la pista para ver por dónde empezar.' : 'Revisa tus operaciones e inténtalo otra vez.'}
                </p>
              )}
              <div className="w-full">
                {showHint ? (
                  <p className="rich-in border border-dashed border-[var(--rule)] px-4 py-2.5 text-[14.5px] leading-relaxed text-[var(--text)]">
                    <i className="fa-regular fa-lightbulb mr-2 text-[var(--ink)]"></i>
                    <MathText text={block.hint} />
                  </p>
                ) : (
                  <button type="button" onClick={() => setShowHint(true)} className="text-[14px] font-bold text-[var(--ink)] underline-offset-4 hover:underline">
                    <i className="fa-regular fa-lightbulb mr-1.5"></i>
                    Ver una pista
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
        {status !== 'right' && (
          <Calculator
            onUse={(value) => {
              setRaw(withCommas(String(Math.round(value * 10000) / 10000)))
              setStatus('idle')
            }}
          />
        )}
      </div>
    </Frame>
  )
}

export const OrderActivity: React.FC<ActivityProps<'order'>> = ({ block, onComplete }) => {
  const [options] = useState(() =>
    shuffled(
      block.steps.map((text, index) => ({ text, index })),
      block.prompt,
    ),
  )
  const [placed, setPlaced] = useState<number[]>([])
  const [wrong, setWrong] = useState<number | null>(null)
  const done = placed.length === block.steps.length

  const pick = (index: number) => {
    if (done || placed.includes(index)) return
    if (index === placed.length) {
      const next = [...placed, index]
      setPlaced(next)
      setWrong(null)
      if (next.length === block.steps.length) onComplete()
      return
    }
    setWrong(index)
  }

  return (
    <Frame icon="fa-solid fa-list-ol" title={block.title || 'Ordena los pasos'} prompt={block.prompt}>
      {placed.length > 0 && (
        <ol className="mb-3 space-y-2">
          {placed.map((index, position) => (
            <li key={index} className="rich-in flex gap-3 border-[1.5px] border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_8%,var(--surface))] px-4 py-2.5 text-[15px] text-[var(--text)]">
              <span className="note-num flex h-6 w-6 shrink-0 items-center justify-center bg-[var(--good)] text-[12px] font-bold text-white">{position + 1}</span>
              {block.steps[index]}
            </li>
          ))}
        </ol>
      )}
      {!done && (
        <>
          <p className="mb-2 text-[13.5px] font-semibold text-[var(--text-muted)]">Toca el paso número {placed.length + 1}:</p>
          <div className="grid gap-2">
            {options
              .filter((option) => !placed.includes(option.index))
              .map((option) => (
                <button
                  key={option.text}
                  type="button"
                  onClick={() => pick(option.index)}
                  className={` border-[1.5px] px-4 py-2.5 text-left text-[15px] transition-colors ${wrong === option.index ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_8%,var(--surface))] text-[var(--text)]' : 'border-[var(--rule)] text-[var(--text)] hover:border-[var(--ink)]'}`}
                >
                  {option.text}
                </button>
              ))}
          </div>
          {wrong !== null && (
            <p className="mt-2 text-[14px] font-semibold text-[var(--bad)]" aria-live="polite">
              Ese paso va más adelante. Piensa qué tiene que pasar primero.
            </p>
          )}
        </>
      )}
    </Frame>
  )
}

export const ChartActivity: React.FC<ActivityProps<'chart'>> = ({ block, onComplete }) => {
  const [marks, setMarks] = useState<Record<number, 'good' | 'bad' | 'pick'>>({})
  const [solved, setSolved] = useState(false)
  const [fails, setFails] = useState(0)

  const pick = (index: number) => {
    if (solved) return
    if (block.answer.includes(index)) {
      setMarks((current) => {
        const next: Record<number, 'good' | 'bad' | 'pick'> = { ...current, [index]: 'good' }
        block.answer.forEach((item) => {
          next[item] = 'good'
        })
        return next
      })
      setSolved(true)
      onComplete()
      return
    }
    setMarks((current) => ({ ...current, [index]: 'bad' }))
    setFails((count) => count + 1)
  }

  return (
    <Frame icon="fa-solid fa-hand-pointer" title={block.title || 'Encuéntralo en la gráfica'} prompt={block.prompt}>
      <div className="border border-[var(--rule)] bg-[var(--paper)] p-2 sm:p-3">
        <CandleChart chart={block.chart} onPick={pick} marks={marks} ariaLabel={block.prompt} />
      </div>
      <p className="mt-2 text-[13px] font-semibold text-[var(--text-muted)]">Toca directamente la vela en la gráfica.</p>
      {(solved || fails > 0) && (
        <p className="rich-in mt-3 text-[14.5px] leading-relaxed text-[var(--text)]" aria-live="polite">
          <strong className={solved ? 'text-[var(--good)]' : 'text-[var(--bad)]'}>{solved ? 'Correcto. ' : 'Todavía no. '}</strong>
          {solved ? block.explanation : fails >= 2 && block.hint ? block.hint : 'Observa otra vez la forma de las velas e intenta con otra.'}
        </p>
      )}
    </Frame>
  )
}

export const FigureBlock: React.FC<{ block: BlockOf<'figure'> }> = ({ block }) => (
  <figure className="m-0 border border-[var(--rule)] bg-[var(--paper)] p-3 sm:p-4">
    <CandleChart chart={block.chart} ariaLabel={block.caption} />
    <figcaption className="mt-2 text-[14px] leading-relaxed text-[var(--text-muted)]">{block.caption}</figcaption>
  </figure>
)
