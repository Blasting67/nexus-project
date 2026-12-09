import React, { useState } from 'react'
import type { RichBlock, RichCard, RichCheckQuestion } from '../../../data/lessons/richLessonTypes'
import { MathText } from '../labs/MathText'
import { RichText } from './RichText'

type BlockOf<T extends RichBlock['type']> = Extract<RichBlock, { type: T }>

export const SimpleCallout: React.FC<{ block: BlockOf<'simple'> }> = ({ block }) => (
  <div className="rich-in relative rounded-[22px] border-[1.5px] border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_7%,var(--surface))] p-5 sm:p-6">
    <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.14em] text-[var(--ink)]">
      <i className="fa-solid fa-comment-dots text-[13px]"></i>
      En palabras simples
    </div>
    <p className="note-display mt-2 text-[clamp(1.15rem,2.2vw,1.4rem)] font-extrabold leading-snug text-[var(--text)]">
      <RichText text={block.text} />
    </p>
    {block.example && (
      <p className="mt-3 flex gap-2.5 text-[15.5px] leading-relaxed text-[var(--text)]">
        <i className="fa-regular fa-lightbulb mt-1 text-[14px] text-[var(--ink)]"></i>
        <span>
          <RichText text={block.example} />
        </span>
      </p>
    )}
  </div>
)

export const TextBlock: React.FC<{ block: BlockOf<'text'> }> = ({ block }) => (
  <div className="space-y-3.5">
    {block.paragraphs.map((paragraph) => (
      <p key={paragraph} className="max-w-[68ch] text-[16.5px] leading-[1.7] text-[var(--text)]">
        <RichText text={paragraph} />
      </p>
    ))}
  </div>
)

const FlipCard: React.FC<{ card: RichCard; onFlip: () => void }> = ({ card, onFlip }) => {
  const [flipped, setFlipped] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        setFlipped((value) => !value)
        onFlip()
      }}
      aria-pressed={flipped}
      aria-label={`${card.title}. ${flipped ? card.back : card.front}`}
      className="rich-flip group h-full w-full text-left [perspective:1200px]"
    >
      <span className={`rich-flip-inner grid h-full w-full ${flipped ? 'is-flipped' : ''}`}>
        <span className="rich-face flex min-h-[200px] flex-col rounded-[20px] border [grid-area:1/1] border-[var(--rule)] bg-[var(--surface)] p-5 transition-colors group-hover:border-[var(--ink)]">
          <span className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--paper)] text-[16px] text-[var(--ink)]">
              <i className={card.icon}></i>
            </span>
            {card.tag && <span className="rounded-full border border-[var(--rule)] px-2.5 py-0.5 text-[11.5px] font-bold text-[var(--text-muted)]">{card.tag}</span>}
          </span>
          <span className="note-display mt-3 block text-[18px] font-extrabold text-[var(--text)]">{card.title}</span>
          <span className="mt-1.5 block text-[15px] leading-relaxed text-[var(--text)]">{card.front}</span>
          <span className="mt-auto flex items-center gap-1.5 pt-3 text-[12.5px] font-bold text-[var(--ink)]">
            <i className="fa-solid fa-rotate text-[11px]"></i>
            ¿Cómo me afecta?
          </span>
        </span>
        <span className="rich-face rich-back flex min-h-[200px] flex-col rounded-[20px] bg-[var(--ink)] [grid-area:1/1] p-5 text-[var(--bg)]">
          <span className="text-[12px] font-extrabold uppercase tracking-[0.14em] opacity-80">{card.title} · en tu bolsillo</span>
          <span className="note-display mt-2 block text-[17px] font-bold leading-snug">{card.back}</span>
          <span className="mt-auto flex items-center gap-1.5 pt-3 text-[12.5px] font-bold opacity-80">
            <i className="fa-solid fa-rotate-left text-[11px]"></i>
            Volver
          </span>
        </span>
      </span>
    </button>
  )
}

export const CardsBlock: React.FC<{ block: BlockOf<'cards'>; onComplete?: () => void }> = ({ block, onComplete }) => {
  const [seen, setSeen] = useState<string[]>([])
  const flip = (title: string) => {
    if (seen.includes(title)) return
    const next = [...seen, title]
    setSeen(next)
    if (next.length === block.cards.length) onComplete?.()
  }
  return (
    <div>
      {block.title && <h3 className="note-display text-[20px] font-black text-[var(--text)]">{block.title}</h3>}
      <p className="mt-1 text-[14.5px] text-[var(--text-muted)]">
        {block.hint || 'Toca cada tarjeta.'} Revisadas: {seen.length} de {block.cards.length}.
      </p>
      <div className={`mt-4 grid gap-3 sm:grid-cols-2 ${block.cards.length > 2 ? 'xl:grid-cols-3' : ''}`}>
        {block.cards.map((card) => (
          <FlipCard key={card.title} card={card} onFlip={() => flip(card.title)} />
        ))}
      </div>
    </div>
  )
}

export const FormulaBlock: React.FC<{ block: BlockOf<'formula'> }> = ({ block }) => {
  const [active, setActive] = useState<string | null>(null)
  return (
    <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--surface)]">
      <div className="rounded-t-[19px] border-b border-[var(--rule)] bg-[var(--paper)] px-5 py-5 text-center">
        <div className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[var(--ink)]">Fórmula · {block.title}</div>
        <div className="lab-math mt-2 text-[clamp(1.35rem,3.4vw,1.9rem)] font-semibold text-[var(--text)]">
          <MathText text={block.formula} />
        </div>
      </div>
      <div className="p-4 sm:p-5">
        <div className="text-[13px] font-bold text-[var(--text-muted)]">Toca cada parte para leerla con palabras</div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {block.parts.map((part) => (
            <button
              key={part.symbol}
              type="button"
              onClick={() => setActive((value) => (value === part.symbol ? null : part.symbol))}
              aria-pressed={active === part.symbol}
              className={`lab-math rounded-xl border-[1.5px] px-3 py-1.5 text-[16px] font-bold transition-colors ${active === part.symbol ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]' : 'border-[var(--rule)] text-[var(--ink)] hover:border-[var(--ink)]'}`}
            >
              {part.symbol}
            </button>
          ))}
        </div>
        <p className="mt-3 min-h-[1.6em] text-[15.5px] leading-relaxed text-[var(--text)]" aria-live="polite">
          {active ? (
            <>
              <strong className="lab-math text-[var(--ink)]">{active}</strong> = {block.parts.find((part) => part.symbol === active)?.meaning}
            </>
          ) : (
            <span className="text-[var(--text-muted)]">Elige una parte de la fórmula para ver qué significa.</span>
          )}
        </p>
        {block.note && (
          <p className="mt-3 border-t border-[var(--rule)] pt-3 text-[15px] leading-relaxed text-[var(--text)]">
            <RichText text={block.note} />
          </p>
        )}
      </div>
    </div>
  )
}

export const MoreBlock: React.FC<{ block: BlockOf<'more'> }> = ({ block }) => {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-[20px] border border-dashed border-[var(--rule)] bg-[var(--paper)]">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-left">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rule)] text-[13px] text-[var(--ink)]">
          <i className="fa-solid fa-book-open-reader"></i>
        </span>
        <span className="flex-1 text-[15.5px] font-bold text-[var(--text)]">{block.title}</span>
        <i className={`fa-solid fa-chevron-down text-[12px] text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}></i>
      </button>
      {open && (
        <div className="rich-in space-y-3 px-5 pb-5">
          {block.paragraphs.map((paragraph) => (
            <p key={paragraph} className="max-w-[68ch] text-[15.5px] leading-relaxed text-[var(--text)]">
              <RichText text={paragraph} />
            </p>
          ))}
          {block.table && (
            <div className="overflow-x-auto rounded-2xl border border-[var(--rule)] bg-[var(--surface)]">
              <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="bg-[var(--ink)] text-[var(--bg)]">
                    {block.table.header.map((cell) => (
                      <th key={cell} scope="col" className="px-4 py-2.5 font-bold">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.table.rows.map((row) => (
                    <tr key={row[0]} className="border-t border-[var(--rule)]">
                      {row.map((cell, index) =>
                        index === 0 ? (
                          <th key={index} scope="row" className="px-4 py-2.5 align-top font-bold text-[var(--text)]">
                            {cell}
                          </th>
                        ) : (
                          <td key={index} className="px-4 py-2.5 align-top text-[var(--text)]">
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export const WarningBlock: React.FC<{ block: BlockOf<'warning'> }> = ({ block }) => (
  <div className="flex gap-4 rounded-[20px] border-[1.5px] border-[var(--warn)] bg-[color-mix(in_srgb,var(--warn)_9%,var(--surface))] p-5">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--warn)] text-white">
      <i className="fa-solid fa-triangle-exclamation"></i>
    </span>
    <div>
      <div className="note-display text-[17px] font-extrabold text-[var(--text)]">{block.title}</div>
      <p className="mt-1 text-[15.5px] leading-relaxed text-[var(--text)]">
        <RichText text={block.text} />
      </p>
    </div>
  </div>
)

const MythCard: React.FC<{ myth: string; truth: string; onOpen: () => void }> = ({ myth, truth, onOpen }) => {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col rounded-[20px] border border-[var(--rule)] bg-[var(--surface)] p-5">
      <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.14em] text-[var(--bad)]">
        <i className="fa-solid fa-xmark"></i>
        Mito
      </div>
      <p className="note-display mt-1.5 text-[16.5px] font-bold leading-snug text-[var(--text)]">«{myth}»</p>
      {open ? (
        <div className="rich-in mt-3 border-t border-[var(--rule)] pt-3">
          <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.14em] text-[var(--good)]">
            <i className="fa-solid fa-check"></i>
            Realidad
          </div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--text)]">{truth}</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            onOpen()
          }}
          className="mt-auto self-start pt-3 text-[14px] font-bold text-[var(--ink)] underline-offset-4 hover:underline"
        >
          Ver la realidad
          <i className="fa-solid fa-arrow-right ml-2 text-[11px]"></i>
        </button>
      )}
    </div>
  )
}

export const MythsBlock: React.FC<{ block: BlockOf<'myths'>; onComplete?: () => void }> = ({ block, onComplete }) => {
  const [opened, setOpened] = useState(0)
  const reveal = () => {
    const next = opened + 1
    setOpened(next)
    if (next === block.items.length) onComplete?.()
  }
  return (
    <div>
      {block.title && <h3 className="note-display text-[20px] font-black text-[var(--text)]">{block.title}</h3>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {block.items.map((item) => (
          <MythCard key={item.myth} myth={item.myth} truth={item.truth} onOpen={reveal} />
        ))}
      </div>
    </div>
  )
}

export const CaseBlock: React.FC<{ block: BlockOf<'case'>; onComplete?: () => void }> = ({ block, onComplete }) => {
  const [shown, setShown] = useState(0)
  const done = shown >= block.flags.length
  return (
    <article className="overflow-hidden rounded-[22px] border border-[var(--rule)] bg-[var(--surface)]">
      <header className="flex items-start gap-4 border-b border-[var(--rule)] bg-[var(--paper)] p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--ink)] text-[17px] text-[var(--bg)]">
          <i className={block.icon}></i>
        </span>
        <div>
          <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">CASO DE ESTUDIO</div>
          <h3 className="note-display text-[19px] font-black leading-snug text-[var(--text)]">{block.title}</h3>
        </div>
      </header>
      <div className="space-y-4 p-5">
        <p className="text-[15.5px] leading-relaxed text-[var(--text)]">{block.story}</p>
        <div>
          <div className="text-[13.5px] font-bold text-[var(--text)]">Señales de alerta</div>
          <ol className="mt-2 space-y-2">
            {block.flags.map((flag, index) =>
              index < shown ? (
                <li key={flag} className="rich-in flex gap-3 rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-3 text-[15px] leading-relaxed text-[var(--text)]">
                  <span className="note-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bad)] text-[11.5px] font-bold text-white">{index + 1}</span>
                  <span>{flag}</span>
                </li>
              ) : null,
            )}
          </ol>
          {!done && (
            <button
              type="button"
              onClick={() => {
                const next = shown + 1
                setShown(next)
                if (next === block.flags.length) onComplete?.()
              }}
              className="note-btn note-btn-line mt-3 !h-10 !px-4 text-[14px]"
            >
              <i className="fa-solid fa-flag text-[12px]"></i>
              {shown === 0 ? 'Descubrir la primera señal' : 'Siguiente señal'}
            </button>
          )}
        </div>
        {done && (
          <p className="rich-in flex gap-3 rounded-2xl bg-[color-mix(in_srgb,var(--good)_10%,var(--surface))] p-3.5 text-[15px] font-semibold leading-relaxed text-[var(--text)]">
            <i className="fa-solid fa-graduation-cap mt-1 text-[var(--good)]"></i>
            <span>{block.lesson}</span>
          </p>
        )}
      </div>
    </article>
  )
}

export const PlanBlock: React.FC<{ block: BlockOf<'plan'>; checked: boolean[]; onToggle: (index: number) => void }> = ({ block, checked, onToggle }) => (
  <div>
    {block.title && <h3 className="note-display text-[20px] font-black text-[var(--text)]">{block.title}</h3>}
    <ol className="mt-4 space-y-3">
      {block.steps.map((step, index) => (
        <li key={step.title}>
          <label
            className={`flex cursor-pointer gap-4 rounded-[20px] border-[1.5px] p-4 transition-colors ${checked[index] ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_8%,var(--surface))]' : 'border-[var(--rule)] bg-[var(--surface)] hover:border-[var(--ink)]'}`}
          >
            <input type="checkbox" className="peer sr-only" checked={Boolean(checked[index])} onChange={() => onToggle(index)} />
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-[14px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--ink)] ${checked[index] ? 'border-[var(--good)] bg-[var(--good)] text-white' : 'border-[var(--ink)] bg-[var(--surface)] text-transparent'}`}
              aria-hidden="true"
            >
              <i className="fa-solid fa-check"></i>
            </span>
            <span>
              <span className="block text-[16px] font-bold text-[var(--text)]">
                {step.title}
                {checked[index] && <span className="ml-2 text-[13px] font-bold text-[var(--good)]">Me comprometo</span>}
              </span>
              <span className="mt-0.5 block text-[15px] leading-relaxed text-[var(--text)]">{step.text}</span>
            </span>
          </label>
        </li>
      ))}
    </ol>
  </div>
)

export const PreviewBlock: React.FC<{ block: BlockOf<'preview'> }> = ({ block }) => (
  <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--paper)] p-4">
    <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--ink)]">
      <i className="fa-solid fa-circle-question text-[12px]"></i>
      Lo que responderás al avanzar
    </div>
    <p className="mt-1.5 text-[15.5px] font-semibold leading-relaxed text-[var(--text)]">
      <RichText text={block.text} />
    </p>
  </div>
)

interface CheckProps {
  questions: RichCheckQuestion[]
  onComplete: () => void
}

export const ReinforcementCheck: React.FC<CheckProps> = ({ questions, onComplete }) => {
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const question = questions[index]
  const last = index === questions.length - 1

  const choose = (option: number) => {
    if (solved || wrong.includes(option)) return
    if (option === question.answer) {
      setSolved(true)
      if (last) onComplete()
      return
    }
    setWrong((list) => [...list, option])
  }

  const next = () => {
    setIndex((value) => value + 1)
    setWrong([])
    setSolved(false)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--ink)]">Sin penalización · puedes intentarlo las veces que quieras</span>
        {questions.length > 1 && (
          <span className="flex gap-1.5" aria-label={`Pregunta ${index + 1} de ${questions.length}`}>
            {questions.map((item, itemIndex) => (
              <span
                key={item.prompt}
                className={`h-2 w-7 rounded-full ${itemIndex < index || (itemIndex === index && solved) ? 'bg-[var(--good)]' : itemIndex === index ? 'bg-[var(--ink)]' : 'bg-[var(--paper-2)]'}`}
              ></span>
            ))}
          </span>
        )}
      </div>
      <div key={question.prompt} className="rich-in mt-3 rounded-[20px] border border-[var(--rule)] bg-[var(--paper)] p-4 sm:p-5">
        <p className="note-display flex gap-2.5 text-[18px] font-extrabold leading-snug text-[var(--text)]">
          <i className="fa-solid fa-circle-question mt-1 text-[16px] text-[var(--ink)]"></i>
          <span>{question.prompt}</span>
        </p>
        <div className="mt-4 grid gap-2.5">
          {question.options.map((option, optionIndex) => {
            const isWrong = wrong.includes(optionIndex)
            const isRight = solved && optionIndex === question.answer
            const tone = isRight
              ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_12%,var(--surface))]'
              : isWrong
                ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_8%,var(--surface))] opacity-70'
                : 'border-[var(--rule)] bg-[var(--surface)] hover:border-[var(--ink)]'
            return (
              <button
                key={option}
                type="button"
                disabled={solved || isWrong}
                onClick={() => choose(optionIndex)}
                className={`flex items-start gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-left text-[15px] font-semibold leading-snug text-[var(--text)] transition-colors disabled:cursor-default ${tone}`}
              >
                <span className="note-num mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--rule)] text-[11.5px] font-bold text-[var(--ink)]">
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <span className="flex-1">{option}</span>
                {isRight && <i className="fa-solid fa-check mt-0.5 text-[var(--good)]"></i>}
                {isWrong && <i className="fa-solid fa-xmark mt-0.5 text-[var(--bad)]"></i>}
              </button>
            )
          })}
        </div>
      </div>
      {(solved || wrong.length > 0) && (
        <div className="rich-in mt-4 flex flex-wrap items-end justify-between gap-3" aria-live="polite">
          <p className="max-w-[60ch] text-[15px] leading-relaxed text-[var(--text)]">
            {solved ? (
              <>
                <strong className="text-[var(--good)]">Correcto. </strong>
                <RichText text={question.explanation} />
              </>
            ) : (
              <>
                <strong className="text-[var(--bad)]">Todavía no. </strong>
                Piensa otra vez en lo que acabas de ver y elige otra opción.
              </>
            )}
          </p>
          {solved && !last && (
            <button type="button" onClick={next} className="note-btn note-btn-line !h-10 !px-5 text-[14px]">
              Siguiente pregunta
              <i className="fa-solid fa-arrow-right text-[12px]"></i>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
