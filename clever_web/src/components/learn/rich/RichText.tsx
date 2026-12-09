import React, { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { RichGlossaryEntry } from '../../../data/lessons/richLessonTypes'
import { GLOSSARY_MARKUP, GlossaryContext, glossaryKey } from './richGlossary'

const POP_WIDTH = 300
const MARGIN = 12

const GlossaryTerm: React.FC<{ label: string; entry: RichGlossaryEntry }> = ({ label, entry }) => {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const button = buttonRef.current
    const pop = popRef.current
    if (!open || !button || !pop) return
    const place = () => {
      const box = button.getBoundingClientRect()
      const width = Math.min(POP_WIDTH, window.innerWidth - MARGIN * 2)
      const left = Math.max(MARGIN, Math.min(box.left, window.innerWidth - width - MARGIN))
      const height = pop.offsetHeight
      const below = box.bottom + 8
      const top = below + height > window.innerHeight - MARGIN && box.top - height - 8 > MARGIN ? box.top - height - 8 : below
      pop.style.width = `${width}px`
      pop.style.left = `${left}px`
      pop.style.top = `${top}px`
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || popRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={id}
        className="cursor-help rounded-sm font-semibold text-[var(--ink)] underline decoration-[var(--ink)] decoration-dotted decoration-2 underline-offset-4 transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]"
      >
        {label}
      </button>
      {open &&
        createPortal(
          <div
            ref={popRef}
            id={id}
            role="note"
            className="note-home rich-pop fixed z-[90] rounded-2xl border border-[var(--ink)] bg-[var(--surface)] p-3.5 text-left text-[14px] font-normal leading-relaxed text-[var(--text)] shadow-[0_18px_40px_-20px_rgba(10,20,40,.55)]"
            style={{ top: -9999, left: -9999 }}
          >
            <span className="mb-1 flex items-center gap-2 text-[13px] font-extrabold text-[var(--ink)]">
              <i className="fa-solid fa-book text-[11px]"></i>
              {entry.term}
            </span>
            {entry.definition}
          </div>,
          document.body,
        )}
    </>
  )
}

export const RichText: React.FC<{ text: string }> = ({ text }) => {
  const glossary = useContext(GlossaryContext)
  const nodes: React.ReactNode[] = []
  let cursor = 0
  for (const match of text.matchAll(GLOSSARY_MARKUP)) {
    const start = match.index ?? 0
    if (start > cursor) nodes.push(text.slice(cursor, start))
    const label = match[1]
    const entry = glossary[glossaryKey(label, match[2])]
    nodes.push(entry ? <GlossaryTerm key={start} label={label} entry={entry} /> : label)
    cursor = start + match[0].length
  }
  if (cursor < text.length) nodes.push(text.slice(cursor))
  return <>{nodes}</>
}
