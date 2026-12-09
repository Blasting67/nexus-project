import React, { useState } from 'react'
import { LabShell } from '../labs/LabKit'
import { fmt } from '../labs/labFormat'

interface FlowRow {
  label: string
  detail: string
  amount: number
  kind: 'start' | 'minus' | 'total'
  icon: string
}

const GROSS = 35000

const ROWS: FlowRow[] = [
  { label: 'Sueldo bruto', detail: 'Lo que dice tu contrato', amount: 35000, kind: 'start', icon: 'fa-solid fa-file-signature' },
  { label: 'ISR retenido', detail: 'Calculado con la tabla mensual 2026', amount: 5587.65, kind: 'minus', icon: 'fa-solid fa-landmark' },
  { label: 'Seguridad social', detail: 'Cuotas al IMSS que te descuentan', amount: 1062.35, kind: 'minus', icon: 'fa-solid fa-heart-pulse' },
  { label: 'Sueldo neto', detail: 'Lo que llega a tu cuenta', amount: 28350, kind: 'total', icon: 'fa-solid fa-building-columns' },
  { label: 'Créditos fijos', detail: 'Hipoteca, auto y tarjetas', amount: 10994, kind: 'minus', icon: 'fa-solid fa-credit-card' },
  { label: 'Ingreso disponible', detail: 'Lo que de verdad puedes ahorrar o invertir', amount: 17356, kind: 'total', icon: 'fa-solid fa-piggy-bank' },
]

export const SalaryFlow: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [shown, setShown] = useState(1)
  const done = shown >= ROWS.length
  const last = ROWS[shown - 1]

  return (
    <LabShell
      icon="fa-solid fa-filter-circle-dollar"
      title="¿A dónde se va el sueldo?"
      text="Avanza descuento por descuento. Las barras se miden contra el sueldo bruto."
      free={
        <div className="space-y-4">
          <ol className="space-y-2.5">
            {ROWS.slice(0, shown).map((row, index) => {
              const width = (row.amount / GROSS) * 100
              const color = row.kind === 'minus' ? 'var(--bad)' : row.kind === 'total' ? 'var(--good)' : 'var(--ink)'
              return (
                <li key={row.label} className={`lab-pop grid items-center gap-x-4 gap-y-1.5 @xl:grid-cols-[220px_minmax(0,1fr)_120px] ${index === shown - 1 ? '' : 'opacity-85'}`}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--rule)] text-[13px]" style={{ color }}>
                      <i className={row.icon}></i>
                    </span>
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-bold text-[var(--text)]">{row.label}</div>
                      <div className="text-[12.5px] text-[var(--text-muted)]">{row.detail}</div>
                    </div>
                  </div>
                  <div className="h-3.5 overflow-hidden rounded-full bg-[var(--paper)]">
                    <div className="lab-anim h-full rounded-full" style={{ width: `${width}%`, background: color }}></div>
                  </div>
                  <div className="note-num note-display text-left text-[17px] font-black @xl:text-right" style={{ color }}>
                    {row.kind === 'minus' ? '−' : ''}${fmt(row.amount)}
                  </div>
                </li>
              )
            })}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
            <p className="max-w-[52ch] text-[14.5px] leading-relaxed text-[var(--text)]" aria-live="polite">
              {done
                ? `De cada $100 que gana, le quedan libres unos $${fmt((17356 / GROSS) * 100, 0)}. Ese dinero es el que tiene que protegerse de la inflación.`
                : last.kind === 'minus'
                  ? `Se fueron $${fmt(last.amount)} en ${last.label.toLowerCase()}.`
                  : 'Toca «Siguiente» para ver el primer descuento.'}
            </p>
            <div className="flex gap-2">
              {shown > 1 && (
                <button type="button" onClick={() => setShown(1)} className="note-btn note-btn-line !h-10 !px-4 text-[14px]">
                  <i className="fa-solid fa-rotate-left text-[12px]"></i>
                  Reiniciar
                </button>
              )}
              {!done && (
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(ROWS.length, shown + 1)
                    setShown(next)
                    if (next === ROWS.length) onComplete?.()
                  }}
                  className="note-btn note-btn-ink !h-10 !px-5 text-[14px]"
                >
                  Siguiente
                  <i className="fa-solid fa-arrow-right text-[12px]"></i>
                </button>
              )}
            </div>
          </div>
          <p className="text-[12.5px] text-[var(--text-muted)]">Cifras del ejemplo de la lección. Tu nómina real puede tener otros descuentos o prestaciones.</p>
        </div>
      }
    />
  )
}
