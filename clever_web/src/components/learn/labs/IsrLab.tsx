import React, { useId, useState } from 'react'
import { ISR_MONTHLY_2026, ISR_TABLE_SOURCE, computeMonthlyIsr } from '../../../data/lessons/isrTable'
import { IsrFormulaBoard } from './FormulaSketch'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer, type LabStep } from './LabKit'
import { fmt, fmtInt } from './labFormat'

type Focus = 'none' | 'bracket' | 'excess' | 'marginal' | 'fixed' | 'effective'

interface IsrState {
  income: number
  focus: Focus
}

const EXAMPLE = 35000

const ISR_STEPS: LabStep<IsrState>[] = [
  {
    title: 'Sueldo mensual: $35,000',
    text: 'Vamos a calcular cuánto ISR le retienen cada mes a la profesionista del inicio de la lección.',
    line: 0,
    state: { income: EXAMPLE, focus: 'none' },
  },
  {
    title: 'Ubica tu escalón',
    text: 'En la tabla 2026, $35,000 cae en el escalón que va de $17,533.65 a $35,362.83. Su tasa marginal es 21.36% y su cuota fija es $1,856.84.',
    line: 1,
    state: { income: EXAMPLE, focus: 'bracket' },
  },
  {
    title: 'Calcula el excedente',
    text: 'Resta el límite inferior: $35,000 − $17,533.65 = $17,466.35. Solo esta parte paga la tasa de este escalón.',
    line: 2,
    state: { income: EXAMPLE, focus: 'excess' },
  },
  {
    title: 'Aplica la tasa marginal',
    text: '$17,466.35 × 21.36% = $3,730.81.',
    line: 3,
    state: { income: EXAMPLE, focus: 'marginal' },
  },
  {
    title: 'Suma la cuota fija',
    text: 'La cuota fija ($1,856.84) es lo que corresponde a todos los escalones de abajo. $3,730.81 + $1,856.84 = $5,587.65 de ISR al mes.',
    line: 4,
    state: { income: EXAMPLE, focus: 'fixed' },
  },
  {
    title: 'Tu tasa real',
    text: 'Aunque tu escalón es de 21.36%, en total pagas $5,587.65 ÷ $35,000 = 15.96% de tu sueldo. Esa es tu tasa efectiva.',
    line: 5,
    state: { income: EXAMPLE, focus: 'effective' },
  },
]

const ISR_CODE = [
  'Sueldo: $35,000',
  'Escalón: de $17,533.65 a $35,362.83, tasa 21.36%',
  'Excedente = $35,000 − $17,533.65 = $17,466.35',
  'Parte marginal = $17,466.35 × 21.36% = $3,730.81',
  'ISR = $3,730.81 + $1,856.84 = $5,587.65',
  'Tasa efectiva = $5,587.65 ÷ $35,000 = 15.96%',
]

const MAX_RATE = 0.35

const Staircase: React.FC<{ income: number; highlight: boolean }> = ({ income, highlight }) => {
  const current = computeMonthlyIsr(income).bracketIndex
  return (
    <div className="flex h-[170px] items-end gap-1 sm:gap-1.5" role="img" aria-label={`Escalones del ISR. Tu sueldo cae en el escalón ${current + 1} de ${ISR_MONTHLY_2026.length}`}>
      {ISR_MONTHLY_2026.map((bracket, index) => {
        const active = index === current
        const below = index < current
        return (
          <div key={bracket.lower} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className={`note-num text-[10.5px] font-bold @xl:text-[11.5px] ${active ? 'text-[var(--ink)]' : 'hidden text-[var(--text-muted)] @lg:inline'}`}>
              {fmt(bracket.rate * 100, (bracket.rate * 100) % 1 === 0 ? 0 : 1)}%
            </span>
            <div
              className={`lab-anim w-full border-2 ${active ? (highlight ? 'border-[var(--ink)] bg-[var(--ink)]' : 'border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_55%,var(--surface))]') : below ? 'border-[var(--rule)] bg-[color-mix(in_srgb,var(--ink)_16%,var(--surface))]' : 'border-[var(--rule)] bg-[var(--paper)]'}`}
              style={{ height: `${18 + (bracket.rate / MAX_RATE) * 110}px` }}
            ></div>
          </div>
        )
      })}
    </div>
  )
}

const IsrBreakdown: React.FC<{ income: number; focus: Focus }> = ({ income, focus }) => {
  const result = computeMonthlyIsr(income)
  const lowerShare = Math.min(1, result.bracket.lower / Math.max(income, 1))
  const tone = (key: Focus) => (focus === key ? 'border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_8%,var(--surface))]' : 'border-[var(--rule)] bg-[var(--surface)]')
  return (
    <div className="space-y-4">
      <Staircase income={income} highlight={focus === 'bracket' || focus === 'none'} />
      <div>
        <div className="mb-1.5 flex justify-between text-[12.5px] font-semibold text-[var(--text-muted)]">
          <span>Tu sueldo: ${fmt(income)}</span>
          <span>Límite inferior: ${fmt(result.bracket.lower)}</span>
        </div>
        <div className="flex h-11 overflow-hidden border-2 border-[var(--rule)] text-[12px] font-bold">
          <div
            className={`lab-anim flex items-center justify-center px-1 text-center ${focus === 'fixed' ? 'bg-[var(--warn)] text-white' : 'bg-[color-mix(in_srgb,var(--ink)_14%,var(--surface))] text-[var(--ink)]'}`}
            style={{ width: `${lowerShare * 100}%` }}
          >
            {lowerShare > 0.28 ? 'Cubierto por la cuota fija' : ''}
          </div>
          <div
            className={`lab-anim flex flex-1 items-center justify-center px-1 text-center ${focus === 'excess' || focus === 'marginal' ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--paper-2)] text-[var(--text)]'}`}
          >
            {1 - lowerShare > 0.2 ? `Excedente × ${fmt(result.bracket.rate * 100, 2)}%` : ''}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
        <div className={`lab-anim border-[1.5px] px-3.5 py-2.5 ${tone('excess')}`}>
          <div className="text-[12px] text-[var(--text-muted)]">Excedente</div>
          <div className="note-num text-[17px] font-black text-[var(--text)]">${fmt(result.excess)}</div>
        </div>
        <div className={`lab-anim border-[1.5px] px-3.5 py-2.5 ${tone('marginal')}`}>
          <div className="text-[12px] text-[var(--text-muted)]">× tasa marginal</div>
          <div className="note-num text-[17px] font-black text-[var(--text)]">${fmt(result.marginal)}</div>
        </div>
        <div className={`lab-anim border-[1.5px] px-3.5 py-2.5 ${tone('fixed')}`}>
          <div className="text-[12px] text-[var(--text-muted)]">+ cuota fija</div>
          <div className="note-num text-[17px] font-black text-[var(--text)]">${fmt(result.bracket.fixed)}</div>
        </div>
        <div className={`lab-anim border-[1.5px] px-3.5 py-2.5 ${tone('effective')}`}>
          <div className="text-[12px] text-[var(--text-muted)]">ISR del mes</div>
          <div className="note-num text-[17px] font-black text-[var(--ink)]">${fmt(result.tax)}</div>
          <div className="text-[11.5px] text-[var(--text-muted)]">Tasa efectiva {fmt(result.effectiveRate * 100, 2)}%</div>
        </div>
      </div>
    </div>
  )
}

const withCommas = (raw: string) => {
  const clean = raw.replace(/[^\d.]/g, '')
  const [whole, ...rest] = clean.split('.')
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return rest.length ? `${grouped}.${rest.join('').slice(0, 2)}` : grouped
}

const parseAmount = (raw: string) => {
  const value = Number.parseFloat(raw.replace(/[$,\s]/g, ''))
  return Number.isFinite(value) ? value : null
}

const ActivityCheck: React.FC<{ onSolved?: () => void }> = ({ onSolved }) => {
  const id = useId()
  const [raw, setRaw] = useState('')
  const [status, setStatus] = useState<'idle' | 'right' | 'wrong'>('idle')
  const target = computeMonthlyIsr(25000).tax
  const check = () => {
    const value = parseAmount(raw)
    const right = value !== null && Math.abs(value - target) <= 1
    setStatus(right ? 'right' : 'wrong')
    if (right) onSolved?.()
  }
  return (
    <div className="space-y-3">
      <LabChallenge
        title="Actividad de la lección"
        text="Calcula a mano el ISR mensual de un sueldo de $25,000. Pista: cae en el mismo escalón que el ejemplo."
        solved={status === 'right'}
        successText={`Correcto: ($25,000 − $17,533.65) × 21.36% + $1,856.84 = $${fmt(target)}. Su tasa efectiva es ${fmt((target / 25000) * 100, 2)}%.`}
      />
      {status !== 'right' && (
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
              <span className="text-[var(--text-muted)]">$</span>
              <input
                id={id}
                inputMode="decimal"
                value={raw}
                onChange={(event) => {
                  setRaw(withCommas(event.target.value))
                  setStatus('idle')
                }}
                placeholder="0.00"
                className="note-num h-11 w-full bg-transparent px-2 text-[16px] font-bold text-[var(--text)] outline-none"
              />
            </div>
          </div>
          <button type="submit" disabled={!raw.trim()} className="ed-btn ed-btn-primary disabled:opacity-50">
            Revisar
          </button>
          {status === 'wrong' && (
            <p className="w-full text-[14px] text-[var(--bad)]" aria-live="polite">
              Todavía no. Revisa los tres pasos: excedente, por la tasa, más la cuota fija.
            </p>
          )}
        </form>
      )}
    </div>
  )
}

const MYTH_EDGE = 35362.83

export const IsrLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [income, setIncome] = useState(EXAMPLE)
  const [mythOpen, setMythOpen] = useState(false)
  const result = computeMonthlyIsr(income)
  const before = computeMonthlyIsr(MYTH_EDGE)
  const after = computeMonthlyIsr(MYTH_EDGE + 1)

  return (
    <LabShell
      icon="fa-solid fa-stairs"
      title="La escalera del ISR"
      text="Recorre el cálculo del ejemplo paso a paso. Después escribe cualquier sueldo y mira en qué escalón cae y cuánto pagas de verdad."
      steps={
        <StepPlayer
          steps={ISR_STEPS}
          code={ISR_CODE}
          codeTitle="Cálculo del ISR"
          render={(state) => <IsrBreakdown income={state.income} focus={state.focus} />}
          renderFormula={(state, stepIndex) => (
            <IsrFormulaBoard income={state.income} focus={state.focus} activeLine={ISR_STEPS[stepIndex].line} />
          )}
        />
      }
      free={
        <div className="space-y-5">
          <LabSlider label="Sueldo mensual bruto" value={income} min={1000} max={150000} step={500} onChange={setIncome} display={`$${fmtInt(income)}`} />
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
            <IsrBreakdown income={income} focus="effective" />
          </div>
          <div className="grid gap-3 @xl:grid-cols-3">
            <LabStat label="Tasa de tu escalón" value={`${fmt(result.bracket.rate * 100, 2)}%`} sub="Solo para el excedente" />
            <LabStat label="Tasa efectiva" value={`${fmt(result.effectiveRate * 100, 2)}%`} tone="good" sub="Lo que pagas de todo tu sueldo" />
            <LabStat label="Te queda después del ISR" value={`$${fmt(income - result.tax)}`} sub="Antes de IMSS y otros descuentos" />
          </div>
          <div className="border border-dashed border-[var(--rule)] bg-[var(--paper)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11.5px] font-bold text-[var(--ink)]">Prueba el mito</div>
                <p className="mt-0.5 text-[15px] font-semibold text-[var(--text)]">«Si me suben el sueldo y cambio de escalón, gano menos.»</p>
              </div>
              <button type="button" onClick={() => setMythOpen((open) => !open)} aria-expanded={mythOpen} className="ed-btn ed-btn-line !h-10 !px-4 text-[14px]">
                <i className={`fa-solid ${mythOpen ? 'fa-eye-slash' : 'fa-flask'} text-[12px]`}></i>
                {mythOpen ? 'Ocultar' : 'Comprobar'}
              </button>
            </div>
            {mythOpen && (
              <div className="lab-pop mt-4 overflow-x-auto">
                <table className="w-full min-w-[460px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="text-[12.5px] text-[var(--text-muted)]">
                      <th className="py-1.5 pr-3 font-semibold">Sueldo</th>
                      <th className="py-1.5 pr-3 font-semibold">Escalón</th>
                      <th className="py-1.5 pr-3 font-semibold">ISR</th>
                      <th className="py-1.5 font-semibold">Te queda</th>
                    </tr>
                  </thead>
                  <tbody className="note-num">
                    {[
                      { amount: MYTH_EDGE, row: before },
                      { amount: MYTH_EDGE + 1, row: after },
                    ].map(({ amount, row }) => (
                      <tr key={amount} className="border-t border-[var(--rule)]">
                        <td className="py-2 pr-3 font-bold text-[var(--text)]">${fmt(amount)}</td>
                        <td className="py-2 pr-3 text-[var(--text)]">{fmt(row.bracket.rate * 100, 2)}%</td>
                        <td className="py-2 pr-3 text-[var(--text)]">${fmt(row.tax)}</td>
                        <td className="py-2 font-bold text-[var(--good)]">${fmt(amount - row.tax)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text)]">
                  Con un peso más subes al escalón de 23.52%, pero el ISR solo crece ${fmt(after.tax - before.tax)} y te quedan ${fmt(MYTH_EDGE + 1 - after.tax - (MYTH_EDGE - before.tax))} más en la
                  mano. Ganar más nunca te deja con menos.
                </p>
              </div>
            )}
          </div>
          <ActivityCheck onSolved={onComplete} />
          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
            Cálculo educativo con la {ISR_TABLE_SOURCE}. No incluye subsidio para el empleo, deducciones personales ni otras retenciones de tu nómina.
          </p>
        </div>
      }
    />
  )
}
