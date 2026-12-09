import React, { useState } from 'react'
import { computeMonthlyIsr } from '../../../data/lessons/isrTable'
import { RichText } from '../rich/RichText'
import { MathText } from './MathText'
import { fmt, fmtInt } from './labFormat'

interface SketchBoardProps {
  title: string
  badge?: string
  children: React.ReactNode
  footer?: React.ReactNode
}

export const SketchBoard: React.FC<SketchBoardProps> = ({ title, badge, children, footer }) => (
  <div className="sketch-board">
    <svg className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 text-[var(--ink)] opacity-60" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 11V1H11" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
    <svg className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 text-[var(--ink)] opacity-60" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 1H11V11" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
    <svg className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 text-[var(--ink)] opacity-60" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 1V11H11" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
    <svg className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 text-[var(--ink)] opacity-60" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M11 1V11H1" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>

    <div className="flex items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5">
      <span className="flex items-center gap-2 text-[13px] font-bold text-[var(--text)]">
        <i className="fa-solid fa-compass-drafting text-[12px] text-[var(--ink)]"></i>
        {title}
      </span>
      {badge && <span className="note-num border border-[var(--rule)] bg-[var(--surface)] px-2 py-0.5 text-[11.5px] font-bold text-[var(--ink)]">{badge}</span>}
    </div>

    <div className="p-4 sm:p-5">{children}</div>

    {footer && <div className="border-t border-[var(--rule)] bg-[var(--surface)] px-4 py-3 sm:px-5">{footer}</div>}
  </div>
)

interface SketchFractionProps {
  numerator: React.ReactNode
  denominator: React.ReactNode
  numNote?: string
  denNote?: string
  size?: 'md' | 'lg'
}

export const SketchFraction: React.FC<SketchFractionProps> = ({ numerator, denominator, numNote, denNote, size = 'lg' }) => (
  <span className="inline-flex flex-col items-center align-middle">
    {numNote && <span className="sketch-note mb-0.5 text-[var(--ink)]">{numNote}</span>}
    <span className={`lab-math inline-flex flex-col items-center leading-tight ${size === 'lg' ? 'text-[clamp(1.05rem,2.4vw,1.35rem)] font-bold' : 'text-[15px] font-semibold'}`}>
      <span className="px-2 pb-1 text-center">{numerator}</span>
      <svg className="h-[8px] w-full min-w-[76px] text-[var(--text)]" viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 5 Q 40 2, 75 4.5 T 118 3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="px-2 pt-1 text-center">{denominator}</span>
    </span>
    {denNote && <span className="sketch-note mt-0.5 text-[var(--text-muted)]">{denNote}</span>}
  </span>
)

interface SketchBraceProps {
  label: string
  tone?: 'ink' | 'good' | 'warn' | 'muted'
  children: React.ReactNode
}

export const SketchBrace: React.FC<SketchBraceProps> = ({ label, tone = 'ink', children }) => {
  const color = tone === 'good' ? 'var(--good)' : tone === 'warn' ? 'var(--warn)' : tone === 'muted' ? 'var(--text-muted)' : 'var(--ink)'
  return (
    <span className="inline-flex flex-col items-center">
      <span>{children}</span>
      <svg className="mt-1 h-[14px] w-full min-w-[64px]" style={{ color }} viewBox="0 0 120 18" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 2 C3 10, 48 6, 60 16 C72 6, 117 10, 117 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="sketch-note mt-0.5 text-center" style={{ color }}>
        {label}
      </span>
    </span>
  )
}

export const SketchDownArrow: React.FC<{ label?: string }> = ({ label }) => (
  <div className="my-2.5 flex items-center justify-center gap-2.5 text-[var(--ink)]">
    <svg className="h-7 w-5 shrink-0" viewBox="0 0 20 28" aria-hidden="true">
      <path d="M10 2 C9.5 10, 10.5 17, 10 24 M5 19 L10 25.5 L15 19" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {label && <span className="sketch-note text-[var(--ink)]">{label}</span>}
  </div>
)

interface SketchTokenProps {
  symbol: string
  label?: string
  active: boolean
  onSelect: (symbol: string) => void
}

export const SketchToken: React.FC<SketchTokenProps> = ({ symbol, label, active, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(symbol)}
    aria-pressed={active}
    className={`group relative inline-flex flex-col items-center px-1.5 py-0.5 font-bold transition-colors ${active ? 'bg-[color-mix(in_srgb,var(--ink)_12%,transparent)] text-[var(--ink)]' : 'text-[var(--text)] hover:bg-[var(--paper)] hover:text-[var(--ink)]'}`}
  >
    <span>{label || symbol}</span>
    <svg className={`h-[6px] w-full transition-opacity ${active ? 'opacity-100' : 'opacity-45 group-hover:opacity-90'}`} viewBox="0 0 60 6" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 4 Q 30 1.5, 58 4" fill="none" stroke="var(--ink)" strokeWidth={active ? '2.6' : '1.6'} strokeLinecap="round" />
    </svg>
  </button>
)

interface FormulaPart {
  symbol: string
  meaning: string
}

interface FormulaDiagramProps {
  title: string
  formula: string
  parts: FormulaPart[]
  note?: string
}

export const FormulaDiagram: React.FC<FormulaDiagramProps> = ({ title, formula, parts, note }) => {
  const [active, setActive] = useState<string | null>(parts[0]?.symbol ?? null)
  const toggle = (symbol: string) => setActive((prev) => (prev === symbol ? null : symbol))
  const activePart = parts.find((part) => part.symbol === active)

  const isSimple = formula.includes('1 + i × t')
  const isCompound = formula.includes('(1 + i)^{n}')
  const isIsr = formula.includes('Límite inferior')

  return (
    <SketchBoard
      title={`Fórmula · ${title}`}
      badge="Toca una letra"
      footer={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {parts.map((part) => {
              const selected = active === part.symbol
              return (
                <button
                  key={part.symbol}
                  type="button"
                  onClick={() => toggle(part.symbol)}
                  aria-pressed={selected}
                  className={`lab-math border-[1.5px] px-2.5 py-1 text-[14.5px] font-bold transition-colors ${
                    selected ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]' : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--ink)]'
                  }`}
                >
                  {part.symbol}
                </button>
              )
            })}
          </div>
          <p className="min-h-[1.6em] border-l-[3px] border-[var(--ink)] bg-[var(--paper)] px-3 py-2 text-[15px] leading-relaxed text-[var(--text)]" aria-live="polite">
            {activePart ? (
              <>
                <strong className="lab-math text-[var(--ink)]">{activePart.symbol}</strong> = {activePart.meaning}
              </>
            ) : (
              <span className="text-[var(--text-muted)]">Toca cualquier parte en el pizarrón o abajo para ver qué significa.</span>
            )}
          </p>
          {note && (
            <p className="border-t border-[var(--rule)] pt-2.5 text-[14.5px] leading-relaxed text-[var(--text)]">
              <RichText text={note} />
            </p>
          )}
        </div>
      }
    >
      {isSimple && (
        <div className="space-y-4">
          <div className="lab-math flex flex-wrap items-start justify-center gap-x-2 gap-y-3 py-2 text-[clamp(1.25rem,3vw,1.75rem)] font-bold text-[var(--text)]">
            <SketchToken symbol="M" active={active === 'M'} onSelect={toggle} />
            <span className="pt-0.5">=</span>
            <SketchBrace label="tu dinero inicial" tone="ink">
              <SketchToken symbol="C" active={active === 'C'} onSelect={toggle} />
            </SketchBrace>
            <span className="pt-0.5">×</span>
            <SketchBrace label="crece lo mismo cada año" tone="good">
              <span className="inline-flex items-center gap-1 border border-dashed border-[var(--rule)] bg-[var(--surface)] px-2.5 py-0.5">
                <span>(1 +</span>
                <SketchToken symbol="i" active={active === 'i'} onSelect={toggle} />
                <span>×</span>
                <SketchToken symbol="t" active={active === 't'} onSelect={toggle} />
                <span>)</span>
              </span>
            </SketchBrace>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-dashed border-[var(--rule)] pt-3 text-[13px] text-[var(--text-muted)]">
            <span className="sketch-note text-[var(--ink)]">Ejemplo al 6%:</span>
            <span className="note-num border border-[var(--rule)] bg-[var(--surface)] px-2 py-0.5 font-bold text-[var(--text)]">$10,000</span>
            <span>→</span>
            <span className="note-num border border-[var(--good)] bg-[var(--surface)] px-2 py-0.5 font-bold text-[var(--good)]">+$600 año 1</span>
            <span>→</span>
            <span className="note-num border border-[var(--good)] bg-[var(--surface)] px-2 py-0.5 font-bold text-[var(--good)]">+$600 año 2</span>
            <span>→</span>
            <span className="note-num border border-[var(--good)] bg-[var(--surface)] px-2 py-0.5 font-bold text-[var(--good)]">+$600 año 3</span>
          </div>
        </div>
      )}

      {isCompound && (
        <div className="flex flex-col items-center py-2">
          <div className="lab-math flex flex-wrap items-center justify-center gap-x-2 gap-y-3 text-[clamp(1.3rem,3.2vw,1.85rem)] font-bold text-[var(--text)]">
            <SketchToken symbol="M" active={active === 'M'} onSelect={toggle} />
            <span>=</span>
            <SketchBrace label="capital inicial" tone="muted">
              <SketchToken symbol="C" active={active === 'C'} onSelect={toggle} />
            </SketchBrace>
            <span>×</span>
            <span className="inline-flex items-start">
              <SketchBrace label="factor por periodo" tone="ink">
                <span className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-0.5">
                  <span>(1 +</span>
                  <SketchToken symbol="i" active={active === 'i'} onSelect={toggle} />
                  <span>)</span>
                </span>
              </SketchBrace>
              <span className="-mt-3 ml-1 inline-flex flex-col items-start">
                <span className="border border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_12%,var(--surface))] px-1.5 text-[0.72em]">
                  <SketchToken symbol="n" active={active === 'n'} onSelect={toggle} />
                </span>
              </span>
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[var(--ink)]">
            <svg className="h-6 w-10 shrink-0" viewBox="0 0 40 24" aria-hidden="true">
              <path d="M36 3 C26 3, 18 10, 12 20 M7 14 L12 21 L19 17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sketch-note text-[var(--ink)]">n veces: se multiplica sobre el nuevo total cada año</span>
          </div>
        </div>
      )}

      {isIsr && (
        <div className="flex flex-col items-center py-2">
          <div className="lab-math flex flex-wrap items-start justify-center gap-x-2 gap-y-4 text-[clamp(1.05rem,2.4vw,1.45rem)] font-bold text-[var(--text)]">
            <span className="border border-[var(--text)] bg-[var(--paper)] px-2.5 py-1 text-[var(--ink)]">ISR</span>
            <span className="pt-1">=</span>
            <SketchBrace label="solo lo que pasa de tu escalón" tone="ink">
              <span className="inline-flex flex-wrap items-center justify-center gap-1 border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1">
                <span>(Ingreso −</span>
                <SketchToken symbol="Límite inferior" active={active === 'Límite inferior'} onSelect={toggle} />
                <span>) ×</span>
                <SketchToken symbol="%" active={active === '%'} onSelect={toggle} />
              </span>
            </SketchBrace>
            <span className="pt-1">+</span>
            <SketchBrace label="lo ya pagado abajo" tone="warn">
              <span className="inline-flex border border-[var(--rule)] bg-[var(--surface)] px-2 py-1">
                <SketchToken symbol="Cuota fija" active={active === 'Cuota fija'} onSelect={toggle} />
              </span>
            </SketchBrace>
          </div>
        </div>
      )}

      {!isSimple && !isCompound && !isIsr && (
        <div className="lab-math py-3 text-center text-[clamp(1.25rem,3vw,1.75rem)] font-bold text-[var(--text)]">
          <MathText text={formula} />
        </div>
      )}
    </SketchBoard>
  )
}

interface InflationFormulaBoardProps {
  year: number
  price: number
  baskets: number
  real: number
  activeLine: number
}

const INFLATION_TABS = ['1. Datos', '2. Precio', '3. Canastas', '4. Poder real']

export const InflationFormulaBoard: React.FC<InflationFormulaBoardProps> = ({ year, price, baskets, real, activeLine }) => {
  const stage = Math.max(0, Math.min(3, activeLine))
  const factor = Math.pow(1.04, year)

  return (
    <SketchBoard title="Fórmula dibujada" badge={INFLATION_TABS[stage]}>
      <div className="mb-4 grid grid-cols-2 gap-1 sm:grid-cols-4" aria-hidden="true">
        {INFLATION_TABS.map((label, idx) => (
          <div
            key={label}
            className={`border px-2 py-1.5 text-center text-[11.5px] font-bold ${
              idx === stage
                ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                : idx < stage
                  ? 'border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]'
                  : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--text-muted)]'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {stage === 0 && (
        <div className="space-y-3 py-1">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="border-[1.5px] border-[var(--ink)] bg-[var(--surface)] p-3 text-center">
              <div className="sketch-note text-[var(--ink)]">lo que guardas</div>
              <div className="lab-math mt-1 text-[20px] font-black text-[var(--text)]">$10,000</div>
              <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">No se mueve de tu cuenta</div>
            </div>
            <div className="border-[1.5px] border-[var(--warn)] bg-[var(--surface)] p-3 text-center">
              <div className="sketch-note text-[var(--warn)]">los precios suben</div>
              <div className="lab-math mt-1 text-[20px] font-black text-[var(--text)]">4% anual</div>
              <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">Cada año × 1.04</div>
            </div>
            <div className="border-[1.5px] border-[var(--rule)] bg-[var(--surface)] p-3 text-center">
              <div className="sketch-note text-[var(--text-muted)]">canasta hoy</div>
              <div className="lab-math mt-1 text-[20px] font-black text-[var(--text)]">$100</div>
              <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">Te alcanza para 100</div>
            </div>
          </div>
          <div className="text-center">
            <span className="sketch-note text-[var(--ink)]">Avanza al paso 2 para ver cómo sube el precio año con año</span>
          </div>
        </div>
      )}

      {stage === 1 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-start justify-center gap-2 text-[clamp(1.1rem,2.5vw,1.4rem)] font-bold text-[var(--text)]">
            <span className="pt-1">Precio</span>
            <span className="pt-1">=</span>
            <span className="pt-1">$100 ×</span>
            <SketchBrace label="sube 4% cada año" tone="warn">
              <span className="inline-flex items-start">
                <span className="border border-[var(--rule)] bg-[var(--surface)] px-2 py-0.5">(1 + 0.04)</span>
                <sup className="-mt-1 ml-1 border border-[var(--ink)] bg-[var(--paper)] px-1 text-[0.75em] text-[var(--ink)]">año</sup>
              </span>
            </SketchBrace>
          </div>

          <SketchDownArrow label={`sustituyendo año ${year}`} />

          <div className="lab-math inline-flex flex-wrap items-center justify-center gap-2 border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2.5 text-[17px] font-bold text-[var(--text)]">
            <span>
              $100 × (1.04)<sup>{year}</sup>
            </span>
            <span>=</span>
            <span className="text-[var(--warn)]">${fmt(price)}</span>
          </div>
        </div>
      )}

      {stage === 2 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-center justify-center gap-3 text-[clamp(1.1rem,2.5vw,1.4rem)] font-bold text-[var(--text)]">
            <span>Canastas</span>
            <span>=</span>
            <SketchFraction numerator="dinero" denominator="precio" numNote="siempre $10,000" denNote="cada año más caro" />
          </div>

          <SketchDownArrow label={`en el año ${year}`} />

          <div className="inline-flex flex-wrap items-center justify-center gap-3 border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2.5">
            <SketchFraction size="md" numerator="$10,000" denominator={`$${fmt(price)}`} />
            <span className="lab-math text-[17px] font-bold text-[var(--text)]">=</span>
            <span className="lab-math text-[19px] font-black text-[var(--bad)]">{fmt(baskets, 1)} canastas</span>
          </div>
        </div>
      )}

      {stage === 3 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-center justify-center gap-3 text-[clamp(1.05rem,2.4vw,1.35rem)] font-bold text-[var(--text)]">
            <span>Poder real</span>
            <span>=</span>
            <SketchFraction
              numerator="dinero"
              denominator={
                <>
                  (1 + 0.04)<sup>año</sup>
                </>
              }
              numNote="saldo intacto"
              denNote="inflación acumulada"
            />
          </div>

          <SketchDownArrow label={`tras ${year} años (${fmt(factor, 3)})`} />

          <div className="inline-flex flex-wrap items-center justify-center gap-3 border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2.5">
            <SketchFraction
              size="md"
              numerator="$10,000"
              denominator={
                <>
                  (1.04)<sup>{year}</sup>
                </>
              }
            />
            <span className="lab-math text-[17px] font-bold text-[var(--text)]">=</span>
            <span className="lab-math text-[19px] font-black text-[var(--bad)]">${fmtInt(real)} de hoy</span>
          </div>
        </div>
      )}
    </SketchBoard>
  )
}

interface CompoundFormulaBoardProps {
  year: number
  simple: number[]
  compound: number[]
  activeLine: number
}

const COMPOUND_TABS = ['Base', 'Año 1', 'Año 2', 'Año 3', 'Final']

export const CompoundFormulaBoard: React.FC<CompoundFormulaBoardProps> = ({ year, simple, compound, activeLine }) => {
  const stage = activeLine === 0 ? 0 : activeLine >= 5 ? 4 : Math.max(1, Math.min(3, year || activeLine - 1))
  const baseCompound = stage <= 1 ? 10000 : 10000 + compound.slice(0, stage - 1).reduce((acc, v) => acc + v, 0)
  const earnedCompound = stage === 0 ? 0 : compound[stage - 1] ?? baseCompound * 0.06
  const totalCompound = 10000 + compound.reduce((acc, v) => acc + v, 0)
  const totalSimple = 10000 + simple.reduce((acc, v) => acc + v, 0)

  return (
    <SketchBoard title="Fórmula dibujada" badge={COMPOUND_TABS[stage]}>
      <div className="mb-4 grid grid-cols-5 gap-1" aria-hidden="true">
        {COMPOUND_TABS.map((label, idx) => (
          <div
            key={label}
            className={`border px-1.5 py-1 text-center text-[11px] font-bold ${
              idx === stage
                ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                : idx < stage
                  ? 'border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]'
                  : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--text-muted)]'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-[var(--text-muted)]">Interés simple (base fija)</span>
            <span className="sketch-note text-[var(--text-muted)]">no reinvierte</span>
          </div>
          <div className="lab-math mt-1.5 flex flex-wrap items-center gap-2 text-[16px] font-bold text-[var(--text)]">
            <span className="border border-[var(--rule)] px-2 py-0.5">$10,000</span>
            <span>× 0.06 =</span>
            <span className="text-[var(--good)]">{stage === 0 ? '$0' : '+$600 / año'}</span>
          </div>
        </div>

        <div className="border-[1.5px] border-[var(--ink)] bg-[var(--surface)] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-[var(--ink)]">Interés compuesto (crece la base)</span>
            <span className="sketch-note text-[var(--ink)]">se suma al capital</span>
          </div>
          {stage === 0 ? (
            <div className="lab-math mt-1.5 text-[16px] font-bold text-[var(--text)]">
              Capital inicial: <span className="text-[var(--ink)]">$10,000</span> al 6% (0.06)
            </div>
          ) : stage < 4 ? (
            <div className="mt-1.5 space-y-1.5">
              <div className="lab-math flex flex-wrap items-center gap-2 text-[16px] font-bold text-[var(--text)]">
                <span className="border border-[var(--ink)] bg-[var(--paper)] px-2 py-0.5 text-[var(--ink)]">${fmt(baseCompound)}</span>
                <span>× 0.06 =</span>
                <span className="text-[var(--good)]">+${fmt(earnedCompound)}</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--ink)]">
                <svg className="h-4 w-6 shrink-0" viewBox="0 0 24 16" aria-hidden="true">
                  <path d="M2 2 V10 H20 M16 6 L21 10 L16 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="sketch-note text-[var(--ink)]">nuevo saldo: ${fmt(baseCompound + earnedCompound)}</span>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              <div className="lab-math flex flex-wrap items-center gap-2 text-[16px] font-bold text-[var(--text)]">
                <span>${fmt(totalCompound)}</span>
                <span>−</span>
                <span>${fmt(totalSimple)}</span>
                <span>=</span>
                <span className="border border-[var(--warn)] bg-[var(--paper)] px-2 py-0.5 text-[var(--warn)]">+${fmt(totalCompound - totalSimple)} extra</span>
              </div>
              <div className="sketch-note text-[var(--warn)]">ganancia generada solo por interés sobre interés</div>
            </div>
          )}
        </div>
      </div>
    </SketchBoard>
  )
}

interface IsrFormulaBoardProps {
  income: number
  focus: string
  activeLine: number
}

const ISR_TABS = ['1. Escalón', '2. Excedente', '3. × Tasa', '4. + Cuota', '5. Tasa real']

export const IsrFormulaBoard: React.FC<IsrFormulaBoardProps> = ({ income, activeLine }) => {
  const result = computeMonthlyIsr(income)
  const stage = activeLine <= 1 ? 0 : Math.min(4, activeLine - 1)

  return (
    <SketchBoard title="Fórmula dibujada" badge={ISR_TABS[stage]}>
      <div className="mb-4 grid grid-cols-5 gap-1" aria-hidden="true">
        {ISR_TABS.map((label, idx) => (
          <div
            key={label}
            className={`border px-1 py-1 text-center text-[10.5px] font-bold ${
              idx === stage
                ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                : idx < stage
                  ? 'border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]'
                  : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--text-muted)]'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {stage === 0 && (
        <div className="space-y-2 py-1 text-center">
          <div className="sketch-note text-[var(--ink)]">sueldo en la tabla mensual 2026</div>
          <div className="lab-math inline-block border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2 text-[17px] font-bold text-[var(--text)]">
            ${fmt(result.bracket.lower)} ≤ <span className="text-[var(--ink)]">${fmtInt(income)}</span> {result.bracket.upper === null ? 'en adelante' : `≤ $${fmt(result.bracket.upper)}`}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1 text-[13px] text-[var(--text-muted)]">
            <span>Tasa marginal: <strong className="text-[var(--text)]">{fmt(result.bracket.rate * 100, 2)}%</strong></span>
            <span>Cuota fija: <strong className="text-[var(--warn)]">${fmt(result.bracket.fixed)}</strong></span>
          </div>
        </div>
      )}

      {stage === 1 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-start justify-center gap-2 text-[16px] font-bold text-[var(--text)]">
            <span>Excedente =</span>
            <SketchBrace label="sueldo" tone="muted">
              <span>${fmtInt(income)}</span>
            </SketchBrace>
            <span>−</span>
            <SketchBrace label="límite inferior" tone="ink">
              <span>${fmt(result.bracket.lower)}</span>
            </SketchBrace>
          </div>
          <SketchDownArrow label="solo esta parte paga la tasa del escalón" />
          <div className="lab-math inline-block border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2 text-[18px] font-black text-[var(--ink)]">
            ${fmt(result.excess)}
          </div>
        </div>
      )}

      {stage === 2 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-start justify-center gap-2 text-[16px] font-bold text-[var(--text)]">
            <SketchBrace label="excedente" tone="ink">
              <span>${fmt(result.excess)}</span>
            </SketchBrace>
            <span>×</span>
            <SketchBrace label="tasa marginal" tone="muted">
              <span>{fmt(result.bracket.rate * 100, 2)}%</span>
            </SketchBrace>
          </div>
          <SketchDownArrow label="impuesto del escalón" />
          <div className="lab-math inline-block border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2 text-[18px] font-black text-[var(--text)]">
            ${fmt(result.marginal)}
          </div>
        </div>
      )}

      {stage === 3 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-start justify-center gap-2 text-[16px] font-bold text-[var(--text)]">
            <SketchBrace label="parte marginal" tone="ink">
              <span>${fmt(result.marginal)}</span>
            </SketchBrace>
            <span>+</span>
            <SketchBrace label="escalones de abajo" tone="warn">
              <span>${fmt(result.bracket.fixed)}</span>
            </SketchBrace>
          </div>
          <SketchDownArrow label="ISR total a pagar en el mes" />
          <div className="lab-math inline-block border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2 text-[19px] font-black text-[var(--ink)]">
            ${fmt(result.tax)}
          </div>
        </div>
      )}

      {stage === 4 && (
        <div className="py-1 text-center">
          <div className="lab-math flex flex-wrap items-center justify-center gap-3 text-[16px] font-bold text-[var(--text)]">
            <span>Tasa efectiva</span>
            <span>=</span>
            <SketchFraction numerator="ISR del mes" denominator="Sueldo total" numNote="lo que pagas" denNote="todo tu ingreso" />
          </div>
          <SketchDownArrow label="en porcentaje real" />
          <div className="inline-flex flex-wrap items-center justify-center gap-3 border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 py-2.5">
            <SketchFraction size="md" numerator={`$${fmt(result.tax)}`} denominator={`$${fmtInt(income)}`} />
            <span className="lab-math text-[17px] font-bold text-[var(--text)]">=</span>
            <span className="lab-math text-[19px] font-black text-[var(--good)]">{fmt(result.effectiveRate * 100, 2)}%</span>
          </div>
        </div>
      )}
    </SketchBoard>
  )
}
