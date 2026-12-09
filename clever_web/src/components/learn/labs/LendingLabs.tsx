import React, { useMemo, useState } from 'react'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer } from './LabKit'
import { fmt, fmtInt, pct } from './labFormat'
import type { LabStep } from './LabKit'

const hfTone = (hf: number) => (hf < 1 ? 'bad' : hf < 1.5 ? 'warn' : 'good') as 'bad' | 'warn' | 'good'

export const HealthGauge: React.FC<{ hf: number; size?: number }> = ({ hf, size = 260 }) => {
  const max = 3
  const clamp = Math.max(0, Math.min(max, Number.isFinite(hf) ? hf : max))
  const angle = -90 + (clamp / max) * 180
  const cx = 130
  const cy = 130
  const arc = (from: number, to: number) => {
    const a = (Math.PI * (180 + (from / max) * 180)) / 180
    const b = (Math.PI * (180 + (to / max) * 180)) / 180
    const r = 100
    return `M${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}`
  }
  return (
    <svg viewBox="0 0 260 160" width={size} className="h-auto max-w-full" role="img" aria-label={`Factor de salud ${fmt(hf)}`}>
      <path d={arc(0, 1)} stroke="var(--bad)" strokeWidth="18" fill="none" />
      <path d={arc(1, 1.5)} stroke="var(--warn)" strokeWidth="18" fill="none" />
      <path d={arc(1.5, 3)} stroke="var(--good)" strokeWidth="18" fill="none" />
      {[0, 1, 1.5, 2, 3].map((tick) => {
        const t = (Math.PI * (180 + (tick / max) * 180)) / 180
        return (
          <text key={tick} x={cx + 122 * Math.cos(t)} y={cy + 122 * Math.sin(t) + 4} textAnchor="middle" fontSize="11" fill="var(--text-muted)">
            {tick}
          </text>
        )
      })}
      <g className="lab-anim" style={{ transform: `translate(${cx}px, ${cy}px) rotate(${angle}deg)`, transformOrigin: '0 0' }}>
        <line x1="0" y1="0" x2="0" y2="-86" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx={cx} cy={cy} r="9" fill="var(--text)" />
      <text x={cx} y={cy + 28} textAnchor="middle" fontSize="22" fontWeight="800" fill={`var(--${hfTone(hf)})`}>
        HF {Number.isFinite(hf) ? fmt(hf) : '∞'}
      </text>
    </svg>
  )
}

const PositionBars: React.FC<{ collateral: number; debt: number; threshold: number; scale: number; bonusSlice?: number }> = ({ collateral, debt, threshold, scale, bonusSlice = 0 }) => {
  const h = (value: number) => `${Math.max(0, Math.min(100, (value / scale) * 100))}%`
  return (
    <div className="flex items-end justify-center gap-8">
      <div className="flex flex-col items-center gap-2">
        <div className="relative h-48 w-24 overflow-hidden rounded-2xl border-2 border-[var(--rule)] bg-[var(--paper)]">
          <div className="lab-anim absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#8ea2ff,#5b6ee1)] opacity-35" style={{ height: h(collateral) }}></div>
          <div className="lab-anim absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#8ea2ff,#5b6ee1)]" style={{ height: h(collateral * threshold) }}></div>
          {bonusSlice > 0 && <div className="lab-anim lab-pop absolute inset-x-0 bg-[var(--bad)] opacity-70" style={{ bottom: h(collateral), height: h(bonusSlice) }}></div>}
        </div>
        <div className="text-center">
          <div className="note-num note-display text-[16px] font-extrabold text-[var(--text)]">${fmtInt(collateral)}</div>
          <div className="text-[12.5px] font-semibold text-[var(--text-muted)]">Colateral</div>
          <div className="text-[11.5px] text-[var(--text-muted)]">cuenta ${fmtInt(collateral * threshold)}</div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="relative h-48 w-24 overflow-hidden rounded-2xl border-2 border-[var(--rule)] bg-[var(--paper)]">
          <div className="lab-anim absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#fda4af,#e11d48)]" style={{ height: h(debt) }}></div>
        </div>
        <div className="text-center">
          <div className="note-num note-display text-[16px] font-extrabold text-[var(--text)]">${fmtInt(debt)}</div>
          <div className="text-[12.5px] font-semibold text-[var(--text-muted)]">Deuda</div>
          <div className="text-[11.5px] text-[var(--text-muted)]">&nbsp;</div>
        </div>
      </div>
    </div>
  )
}

interface HfState {
  collateral: number
  debt: number
  hf: number
  liquidator?: { paid: number; received: number }
  alert?: boolean
}

const HF_CODE = [
  'colateral = ETH × precio',
  'cuenta = colateral × umbral',
  'HF = cuenta ÷ deuda',
  'precio cae → colateral baja',
  'si HF < 1 → liquidable',
  'liquidador paga 50% de la deuda',
  'recibe pago × (1 + bono)',
]

const buildHfSteps = (collateral: number, debt: number, threshold: number, drop: number, bonus: number): LabStep<HfState>[] => {
  const hf0 = (collateral * threshold) / debt
  const c1 = collateral * (1 - drop)
  const hf1 = (c1 * threshold) / debt
  const paid = debt * 0.5
  const received = paid * (1 + bonus)
  const c2 = c1 - received
  const d2 = debt - paid
  const hf2 = (c2 * threshold) / d2
  return [
    {
      title: 'Depositas ETH como colateral',
      text: `Tu ETH vale $${fmtInt(collateral)} y pides $${fmtInt(debt)} en stablecoins. Nadie revisa tu historial: solo cuenta el colateral.`,
      line: 0,
      state: { collateral, debt, hf: hf0 },
    },
    {
      title: 'No todo el colateral cuenta',
      text: `Con un umbral de ${fmt(threshold * 100, 1)}%, para el cálculo cuentan $${fmtInt(collateral * threshold)}. Esa es la parte de color fuerte.`,
      line: 1,
      state: { collateral, debt, hf: hf0 },
    },
    {
      title: 'Calculas tu factor de salud',
      text: `HF = ${fmtInt(collateral * threshold)} ÷ ${fmtInt(debt)} = ${fmt(hf0)}. Arriba de 1 estás a salvo, pero con poco margen.`,
      line: 2,
      state: { collateral, debt, hf: hf0 },
    },
    {
      title: `El ETH cae ${Math.round(drop * 100)}%`,
      text: `Tu colateral baja a $${fmtInt(c1)}. La deuda no cambia: sigues debiendo $${fmtInt(debt)}.`,
      line: 3,
      state: { collateral: c1, debt, hf: hf0 },
    },
    {
      title: 'Tu HF cruza la línea roja',
      text: `Ahora HF = ${fmt(hf1)}. Con un valor menor que 1, cualquier bot puede liquidar tu posición.`,
      line: 4,
      state: { collateral: c1, debt, hf: hf1, alert: hf1 < 1 },
    },
    {
      title: 'Llega un liquidador',
      text: `Un bot paga $${fmtInt(paid)} de tu deuda en tu nombre. A cambio se lleva parte de tu colateral.`,
      line: 5,
      state: { collateral: c1, debt: d2, hf: hf1, liquidator: { paid, received: 0 }, alert: true },
    },
    {
      title: 'Pagas el bono de liquidación',
      text: `El bot recibe $${fmtInt(received)} en ETH: lo que pagó más ${Math.round(bonus * 100)}% de bono. Te quedan $${fmtInt(c2)} de colateral y HF ${fmt(hf2)}. ${hf2 < 1 ? 'Sigues expuesto: por eso hay que actuar antes.' : ''}`,
      line: 6,
      state: { collateral: c2, debt: d2, hf: hf2, liquidator: { paid, received } },
    },
  ]
}

const HfVisual: React.FC<{ state: HfState; scale: number; threshold: number }> = ({ state, scale, threshold }) => (
  <div className="grid items-center gap-4 @xl:grid-cols-2">
    <PositionBars collateral={state.collateral} debt={state.debt} threshold={threshold} scale={scale} bonusSlice={state.liquidator?.received || 0} />
    <div className="flex flex-col items-center gap-2">
      <HealthGauge hf={state.hf} />
      {state.alert && (
        <span className="lab-pop inline-flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--bad)_14%,var(--surface))] px-3 py-1.5 text-[13px] font-bold text-[var(--bad)]">
          <i className="fa-solid fa-triangle-exclamation"></i>
          Posición liquidable
        </span>
      )}
      {state.liquidator && (
        <span className="lab-pop inline-flex items-center gap-2 rounded-full bg-[var(--paper)] px-3 py-1.5 text-[13px] font-bold text-[var(--text)]">
          <i className="fa-solid fa-robot text-[var(--ink)]"></i>
          Bot: paga ${fmtInt(state.liquidator.paid)}
          {state.liquidator.received > 0 && ` · recibe $${fmtInt(state.liquidator.received)}`}
        </span>
      )}
    </div>
  </div>
)

export const HealthFactorLab: React.FC = () => {
  const [collateral, setCollateral] = useState(10000)
  const [debt, setDebt] = useState(6000)
  const [threshold, setThreshold] = useState(80)
  const [drop, setDrop] = useState(20)
  const steps = useMemo(() => buildHfSteps(1500, 1000, 0.825, 0.25, 0.05), [])
  const u = threshold / 100
  const hfNow = debt ? (collateral * u) / debt : Infinity
  const after = collateral * (1 - drop / 100)
  const hfAfter = debt ? (after * u) / debt : Infinity
  const room = debt ? 1 - debt / (collateral * u) : 1
  const solved = drop >= 30 && hfAfter >= 1.5 && debt >= 3000

  return (
    <LabShell
      icon="fa-solid fa-heart-pulse"
      title="Laboratorio: factor de salud y liquidación"
      text="Sigue una liquidación real paso a paso. Después maneja tu propia posición y protégela de una caída."
      steps={<StepPlayer steps={steps} code={HF_CODE} render={(state) => <HfVisual state={state} scale={1700} threshold={0.825} />} />}
      free={
        <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
              <div className="grid items-center gap-4 @xl:grid-cols-2">
                <PositionBars collateral={after} debt={debt} threshold={u} scale={Math.max(collateral, debt) * 1.15} />
                <div className="flex flex-col items-center">
                  <HealthGauge hf={hfAfter} />
                  <span className="text-[13px] text-[var(--text-muted)]">después de la caída de {drop}%</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
              <LabStat label="HF hoy" value={Number.isFinite(hfNow) ? fmt(hfNow) : '∞'} tone={hfTone(hfNow)} />
              <LabStat label="HF tras la caída" value={Number.isFinite(hfAfter) ? fmt(hfAfter) : '∞'} tone={hfTone(hfAfter)} />
              <LabStat label="Caída que soportas" value={room > 0 ? pct(room, 1) : '0%'} tone={room > 0.33 ? 'good' : room > 0.15 ? 'warn' : 'bad'} />
              <LabStat label="LTV actual" value={pct(debt / collateral, 1)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setCollateral((value) => Math.min(30000, value + 1000))} className="note-btn note-btn-line !h-11 !px-4 text-[14px]">
                <i className="fa-solid fa-plus text-xs"></i>
                Añadir $1,000 de colateral
              </button>
              <button type="button" onClick={() => setDebt((value) => Math.max(0, value - 500))} className="note-btn note-btn-line !h-11 !px-4 text-[14px]">
                <i className="fa-solid fa-hand-holding-dollar text-xs"></i>
                Pagar $500 de deuda
              </button>
            </div>
          </div>
          <div className="grid content-start gap-5 @xl:grid-cols-2 @4xl:grid-cols-1">
            <LabSlider label="Colateral" value={collateral} min={1000} max={30000} step={500} onChange={setCollateral} display={`$${fmtInt(collateral)}`} />
            <LabSlider label="Deuda" value={debt} min={0} max={20000} step={250} onChange={setDebt} display={`$${fmtInt(debt)}`} />
            <LabSlider label="Umbral de liquidación" value={threshold} min={50} max={90} step={0.5} onChange={setThreshold} display={`${fmt(threshold, 1)}%`} />
            <LabSlider label="Caída del ETH" value={drop} min={0} max={60} onChange={setDrop} display={`${drop}%`} />
            <LabChallenge
              title="Prepárate para la tormenta"
              text="Con una deuda de al menos $3,000, ajusta tu posición para que una caída de 30% o más te deje con HF de 1.5 o superior."
              solved={solved}
              successText="Muy bien: añadir colateral o pagar deuda antes de la caída es lo que evita una liquidación."
            />
          </div>
        </div>
      }
    />
  )
}

const FREQS = [
  { label: 'Anual', n: 1 },
  { label: 'Mensual', n: 12 },
  { label: 'Diaria', n: 365 },
]

export const AprApyLab: React.FC = () => {
  const [apr, setApr] = useState(10)
  const [freq, setFreq] = useState(2)
  const capital = 10000
  const n = FREQS[freq].n
  const rate = apr / 100
  const apy = Math.pow(1 + rate / n, n) - 1
  const months = Array.from({ length: 13 }, (_, month) => month)
  const simple = months.map((month) => capital * (1 + (rate * month) / 12))
  const compound = months.map((month) => capital * Math.pow(1 + rate / n, (n * month) / 12))
  const max = compound[12] * 1.04
  const w = 440
  const h = 200
  const pad = { l: 54, r: 12, t: 12, b: 28 }
  const sx = (month: number) => pad.l + (month / 12) * (w - pad.l - pad.r)
  const sy = (value: number) => h - pad.b - ((value - capital) / (max - capital || 1)) * (h - pad.t - pad.b)
  const line = (values: number[]) => values.map((value, month) => `${month ? 'L' : 'M'}${sx(month).toFixed(1)} ${sy(value).toFixed(1)}`).join('')
  const solved = Math.abs(apy - 0.2213) < 0.0015 && freq === 2

  return (
    <LabShell
      icon="fa-solid fa-chart-line"
      title="Laboratorio: APR contra APY"
      text="Dos tasas con el mismo número no rinden igual. Cambia la frecuencia de capitalización y mira cómo se separan las curvas."
      free={
        <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
              <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto h-auto max-h-[280px] w-full" role="img" aria-label="Crecimiento con interés simple y compuesto">
                {[0, 0.5, 1].map((t) => {
                  const value = capital + (max - capital) * t
                  return (
                    <g key={t}>
                      <line x1={pad.l} x2={w - pad.r} y1={sy(value)} y2={sy(value)} stroke="var(--rule)" strokeDasharray="2 4" />
                      <text x={pad.l - 6} y={sy(value) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
                        ${fmtInt(value)}
                      </text>
                    </g>
                  )
                })}
                {[0, 3, 6, 9, 12].map((month) => (
                  <text key={month} x={sx(month)} y={h - 8} textAnchor={month === 12 ? 'end' : month === 0 ? 'start' : 'middle'} fontSize="11" fill="var(--text-muted)">
                    mes {month}
                  </text>
                ))}
                <path d={line(simple)} fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="6 5" />
                <path d={line(compound)} fill="none" stroke="var(--ink)" strokeWidth="3" className="lab-anim" />
                <circle cx={sx(12)} cy={sy(compound[12])} r="5" fill="var(--ink)" />
                <circle cx={sx(12)} cy={sy(simple[12])} r="5" fill="var(--text-muted)" />
              </svg>
              <div className="mt-1 flex flex-wrap gap-4 text-[13px] text-[var(--text-muted)]">
                <span className="flex items-center gap-2">
                  <span className="h-0.5 w-6 bg-[var(--ink)]"></span>Compuesto (APY)
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-0.5 w-6 border-t-2 border-dashed border-[var(--text-muted)]"></span>Simple (APR)
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <LabStat label="APY equivalente" value={pct(apy)} />
              <LabStat label="Ganancia simple" value={`$${fmtInt(simple[12] - capital)}`} />
              <LabStat label="Ganancia compuesta" value={`$${fmtInt(compound[12] - capital)}`} tone="good" />
            </div>
          </div>
          <div className="grid content-start gap-5 @xl:grid-cols-2 @4xl:grid-cols-1">
            <LabSlider label="APR anunciado" value={apr} min={1} max={100} onChange={setApr} display={`${apr}%`} hint="Capital de $10,000 durante un año" />
            <div>
              <div className="text-[14px] font-semibold text-[var(--text)]">Capitalización</div>
              <div className="mt-2 flex overflow-hidden rounded-full border border-[var(--rule)]" role="group" aria-label="Capitalización">
                {FREQS.map((item, index) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={freq === index}
                    onClick={() => setFreq(index)}
                    className={`flex-1 px-3 py-2.5 text-[14px] font-bold transition-colors ${freq === index ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <LabChallenge
              title="Del APR al APY"
              text="Con capitalización diaria, encuentra el APR que da un APY de 22.13%."
              solved={solved}
              successText="Correcto: un APR de 20% capitalizado cada día equivale a 22.13% al año."
            />
          </div>
        </div>
      }
    />
  )
}
