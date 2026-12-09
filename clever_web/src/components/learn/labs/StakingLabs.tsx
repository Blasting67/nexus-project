import React, { useMemo, useState } from 'react'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer } from './LabKit'
import { fmt, pct } from './labFormat'
import type { LabStep } from './LabKit'

interface Layer {
  id: string
  label: string
  detail: string
  icon: string
  yield: number
  risk: number
  riskLabel: string
}

const LAYERS: Layer[] = [
  { id: 'native', label: 'Staking nativo', detail: 'ETH bloqueado en validadores', icon: 'fa-solid fa-server', yield: 3.2, risk: 1, riskLabel: 'Slashing del validador' },
  { id: 'lst', label: 'Liquid staking · stETH', detail: 'Token líquido que sigue rindiendo', icon: 'fa-solid fa-droplet', yield: 0, risk: 1, riskLabel: 'De-peg frente a ETH' },
  { id: 'avs1', label: 'Restaking · AVS oráculo', detail: 'El mismo stake asegura un oráculo', icon: 'fa-solid fa-satellite-dish', yield: 1, risk: 1.5, riskLabel: 'Slashing del AVS' },
  { id: 'avs2', label: 'Restaking · AVS puente', detail: 'Y también un puente entre redes', icon: 'fa-solid fa-bridge', yield: 1.5, risk: 1.5, riskLabel: 'Slashing en cascada' },
  { id: 'loop', label: 'LRT como colateral', detail: 'Pides prestado y repites el ciclo', icon: 'fa-solid fa-arrows-spin', yield: 2.4, risk: 3, riskLabel: 'Liquidación' },
]

const riskLevel = (score: number) =>
  (score <= 2 ? { label: 'Bajo', tone: 'good' } : score <= 4 ? { label: 'Medio', tone: 'warn' } : score <= 6 ? { label: 'Alto', tone: 'bad' } : { label: 'Muy alto', tone: 'bad' }) as {
    label: string
    tone: 'good' | 'warn' | 'bad'
  }

interface TowerState {
  active: number
  value: number
  hit: string[]
  note?: string
  hf?: number
}

const Tower: React.FC<{ state: TowerState }> = ({ state }) => (
  <div className="grid items-end gap-5 @xl:grid-cols-[minmax(0,1fr)_200px]">
    <div className="flex flex-col-reverse gap-2">
      {LAYERS.map((layer, index) => {
        const on = index < state.active
        const hit = state.hit.includes(layer.id)
        return (
          <div
            key={layer.id}
            className={`lab-anim flex items-center gap-3 rounded-2xl border-[1.5px] px-4 py-3 ${
              hit
                ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_12%,var(--surface))]'
                : on
                  ? 'border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_8%,var(--surface))]'
                  : 'border-dashed border-[var(--rule)] opacity-45'
            }`}
            style={{ marginLeft: `${index * 10}px`, marginRight: `${index * 10}px` }}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${hit ? 'bg-[var(--bad)] text-white' : on ? 'bg-[var(--ink)] text-[var(--bg)]' : 'border border-[var(--rule)] text-[var(--text-muted)]'}`}
            >
              <i className={`${hit ? 'fa-solid fa-bolt' : layer.icon} text-[13px]`}></i>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14.5px] font-bold text-[var(--text)]">{layer.label}</span>
              <span className="block truncate text-[12.5px] text-[var(--text-muted)]">{hit ? layer.riskLabel : layer.detail}</span>
            </span>
            {on && layer.yield > 0 && <span className="note-num shrink-0 text-[13px] font-bold text-[var(--good)]">+{fmt(layer.yield, 1)}%</span>}
          </div>
        )
      })}
    </div>
    <div className="space-y-3">
      <div className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-4 text-center">
        <div className="text-[12.5px] font-medium text-[var(--text-muted)]">Tu posición vale</div>
        <div className="note-display note-num lab-anim text-[30px] font-black" style={{ color: state.hit.length ? 'var(--bad)' : 'var(--ink)' }}>
          {fmt(state.value)} <span className="text-[16px]">ETH</span>
        </div>
      </div>
      {state.hf !== undefined && (
        <div className="lab-pop rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-4 text-center">
          <div className="text-[12.5px] font-medium text-[var(--text-muted)]">Factor de salud del préstamo</div>
          <div className="note-display note-num text-[26px] font-black" style={{ color: `var(--${state.hf < 1.1 ? 'bad' : state.hf < 1.5 ? 'warn' : 'good'})` }}>
            {fmt(state.hf)}
          </div>
        </div>
      )}
      {state.note && <p className="lab-pop text-[13.5px] leading-relaxed text-[var(--text-muted)]">{state.note}</p>}
    </div>
  </div>
)

const STACK_CODE = [
  'stake 100 ETH en validadores',
  'recibes 100 stETH',
  'restake en AVS oráculo y AVS puente',
  'préstamo de 70 ETH con stETH (umbral 90%)',
  'AVS oráculo falla → slashing 5%',
  'AVS puente falla → slashing 10%',
  'stETH pierde paridad → 0.94 ETH',
  'HF = valor × 0.9 ÷ 70',
]

const buildStackSteps = (): LabStep<TowerState>[] => {
  const afterA = 100 * 0.95
  const afterB = afterA * 0.9
  const depeg = afterB * 0.94
  return [
    { title: 'Haces staking', text: 'Bloqueas 100 ETH en validadores y empiezas a ganar alrededor de 3.2% anual.', line: 0, state: { active: 1, value: 100, hit: [] } },
    { title: 'Lo vuelves líquido', text: 'Un protocolo como Lido te da 100 stETH: sigues ganando y además puedes moverlo en DeFi.', line: 1, state: { active: 2, value: 100, hit: [] } },
    { title: 'Restaking doble', text: 'Usas ese mismo stake para asegurar dos servicios externos (AVS) a cambio de rendimiento extra.', line: 2, state: { active: 4, value: 100, hit: [] } },
    {
      title: 'Lo usas como colateral',
      text: 'Pides 70 ETH prestados con tu posición como garantía. Tu HF arranca en 100 × 0.9 ÷ 70 = 1.29.',
      line: 3,
      state: { active: 5, value: 100, hit: [], hf: (100 * 0.9) / 70 },
    },
    {
      title: 'Falla el primer AVS',
      text: `El oráculo firma datos erróneos y te aplican slashing de 5%: quedan ${fmt(afterA)} ETH.`,
      line: 4,
      state: { active: 5, value: afterA, hit: ['avs1'], hf: (afterA * 0.9) / 70 },
    },
    {
      title: 'El golpe se acumula',
      text: `El puente también falla: otro 10% sobre lo que quedaba. Ahora tienes ${fmt(afterB)} ETH.`,
      line: 5,
      state: { active: 5, value: afterB, hit: ['avs1', 'avs2'], hf: (afterB * 0.9) / 70 },
    },
    {
      title: 'El mercado se asusta',
      text: `Con la noticia, stETH cotiza a 0.94 ETH. Tu colateral vale ${fmt(depeg)} ETH en el mercado.`,
      line: 6,
      state: { active: 5, value: depeg, hit: ['avs1', 'avs2', 'lst'], hf: (depeg * 0.9) / 70 },
    },
    {
      title: 'A un paso de la liquidación',
      text: `HF = ${fmt(depeg)} × 0.9 ÷ 70 = ${fmt((depeg * 0.9) / 70)}. Cada capa sumó rendimiento, pero también un riesgo que cae sobre el mismo depósito.`,
      line: 7,
      state: { active: 5, value: depeg, hit: ['avs1', 'avs2', 'lst', 'loop'], hf: (depeg * 0.9) / 70, note: 'Esto es el riesgo de composición: apilar protocolos con el mismo colateral.' },
    },
  ]
}

export const StakingStackLab: React.FC = () => {
  const [active, setActive] = useState(2)
  const [events, setEvents] = useState<string[]>([])
  const steps = useMemo(() => buildStackSteps(), [])
  const enabled = LAYERS.slice(0, active)
  const totalYield = enabled.reduce((sum, layer) => sum + layer.yield, 0)
  const riskScore = enabled.reduce((sum, layer) => sum + layer.risk, 0)
  const level = riskLevel(riskScore)
  const has = (id: string) => enabled.some((layer) => layer.id === id)
  let value = 100
  const hit: string[] = []
  if (events.includes('avs1') && has('avs1')) {
    value *= 0.95
    hit.push('avs1')
  }
  if (events.includes('avs2') && has('avs2')) {
    value *= 0.9
    hit.push('avs2')
  }
  if (events.includes('depeg') && has('lst')) {
    value *= 0.94
    hit.push('lst')
  }
  const hf = has('loop') ? (value * 0.9) / 70 : undefined
  if (hf !== undefined && hf < 1.1 && hit.length) hit.push('loop')
  const solved = totalYield > 4 && riskScore <= 4
  const toggleEvent = (id: string) => setEvents((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))

  return (
    <LabShell
      icon="fa-solid fa-layer-group"
      title="Laboratorio: capas de staking y riesgo de composición"
      text="Cada capa suma rendimiento, pero también riesgos que recaen sobre el mismo depósito. Construye tu torre y ponla a prueba."
      steps={<StepPlayer steps={steps} code={STACK_CODE} codeTitle="Escenario paso a paso" render={(state) => <Tower state={state} />} />}
      free={
        <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
              <Tower state={{ active, value, hit, hf }} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <LabStat label="Rendimiento anual" value={`${fmt(totalYield, 1)}%`} tone="good" />
              <LabStat label="Riesgo" value={level.label} tone={level.tone} />
              <LabStat label="Capas" value={`${active} de ${LAYERS.length}`} />
            </div>
          </div>
          <div className="grid content-start gap-5 @xl:grid-cols-2 @4xl:grid-cols-1">
            <LabSlider label="Capas de tu estrategia" value={active} min={1} max={LAYERS.length} onChange={setActive} display={LAYERS[active - 1].label} />
            <div>
              <div className="text-[14px] font-semibold text-[var(--text)]">Pon a prueba tu torre</div>
              <div className="mt-2 grid gap-2">
                {[
                  ['avs1', 'Slashing en el AVS oráculo (−5%)'],
                  ['avs2', 'Slashing en el AVS puente (−10%)'],
                  ['depeg', 'De-peg de stETH a 0.94'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={events.includes(id)}
                    onClick={() => toggleEvent(id)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-left text-[14px] font-semibold transition-colors ${events.includes(id) ? 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_10%,var(--surface))] text-[var(--bad)]' : 'border-[var(--rule)] text-[var(--text)] hover:border-[var(--ink)]'}`}
                  >
                    <i className={`fa-solid ${events.includes(id) ? 'fa-bolt' : 'fa-circle-play'} text-[13px]`}></i>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <LabChallenge
              title="Rendimiento con cabeza"
              text="Arma una estrategia que rinda más de 4% al año sin pasar de riesgo medio."
              solved={solved}
              successText="Bien elegido: tomaste rendimiento extra sin apilar capas que multipliquen el riesgo."
            />
          </div>
        </div>
      }
    />
  )
}

interface PendleState {
  phase: number
}

const PENDLE_CODE = [
  'depositas 100 stETH',
  '1 stETH = 1 PT + 1 YT',
  'tasa fija = (1 ÷ precio PT)^(12 ÷ meses) − 1',
  'precio YT ≈ 1 − precio PT',
  'vencimiento: 1 PT → 1 stETH',
  'YT cobra el rendimiento real',
  'PT gana si real < fija · YT gana si real > fija',
]

const PendleVisual: React.FC<{ p: number; months: number; real: number; phase: number }> = ({ p, months, real, phase }) => {
  const implied = Math.pow(1 / p, 12 / months) - 1
  const ytCost = 1 - p
  const ytPay = (real * months) / 12
  const w = 440
  const h = 170
  const pad = { l: 40, r: 16, t: 14, b: 28 }
  const sx = (t: number) => pad.l + (t / months) * (w - pad.l - pad.r)
  const sy = (v: number) => pad.t + (1 - v / 1.05) * (h - pad.t - pad.b)
  const progress = phase >= 4 ? months : 0
  const ptPath = `M${sx(0)} ${sy(p)} L${sx(months)} ${sy(1)}`
  const ytPath = `M${sx(0)} ${sy(ytCost)} L${sx(months)} ${sy(0)}`
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex justify-between text-[12.5px] font-semibold text-[var(--text-muted)]">
          <span>1 stETH</span>
          <span>{phase >= 1 ? 'se divide en dos tokens' : 'antes de dividir'}</span>
        </div>
        <div className="flex h-14 overflow-hidden rounded-2xl border-2 border-[var(--rule)]">
          <div
            className="lab-anim flex items-center justify-center bg-[linear-gradient(180deg,#8ea2ff,#5b6ee1)] text-[14px] font-extrabold text-white"
            style={{ width: phase >= 1 ? `${p * 100}%` : '100%' }}
          >
            {phase >= 1 ? `PT ${phase >= 2 ? fmt(p, 3) : ''}` : 'stETH'}
          </div>
          {phase >= 1 && (
            <div
              className="lab-anim lab-pop flex items-center justify-center bg-[linear-gradient(180deg,#fcd34d,#d97706)] text-[13px] font-extrabold text-[#3b2400]"
              style={{ width: `${(1 - p) * 100}%`, minWidth: '64px' }}
            >
              YT {phase >= 3 ? fmt(ytCost, 3) : ''}
            </div>
          )}
        </div>
      </div>
      {phase >= 2 && (
        <svg viewBox={`0 0 ${w} ${h}`} className="lab-pop mx-auto h-auto max-h-[240px] w-full" role="img" aria-label="Precio de PT y YT hasta el vencimiento">
          <line x1={pad.l} x2={w - pad.r} y1={sy(1)} y2={sy(1)} stroke="var(--rule)" strokeDasharray="3 4" />
          <text x={pad.l - 6} y={sy(1) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
            1.0
          </text>
          <text x={pad.l - 6} y={sy(0) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
            0
          </text>
          <line x1={pad.l} x2={w - pad.r} y1={sy(0)} y2={sy(0)} stroke="var(--rule)" />
          <text x={sx(0)} y={h - 8} fontSize="11" fill="var(--text-muted)">
            hoy
          </text>
          <text x={sx(months)} y={h - 8} textAnchor="end" fontSize="11" fill="var(--text-muted)">
            vencimiento · {months} meses
          </text>
          <path d={ptPath} stroke="#5b6ee1" strokeWidth="3" fill="none" />
          {phase >= 3 && <path d={ytPath} stroke="#d97706" strokeWidth="3" fill="none" />}
          <g className="lab-anim" style={{ transform: `translate(${sx(progress)}px, ${sy(p + (1 - p) * (progress / months))}px)` }}>
            <circle r="6" fill="#5b6ee1" />
          </g>
          {phase >= 3 && (
            <g className="lab-anim" style={{ transform: `translate(${sx(progress)}px, ${sy(ytCost * (1 - progress / months))}px)` }}>
              <circle r="6" fill="#d97706" />
            </g>
          )}
        </svg>
      )}
      <div className="flex flex-wrap gap-2 text-[13px]">
        {phase >= 2 && <span className="lab-pop rounded-full bg-[var(--paper)] px-3 py-1 font-bold text-[var(--ink)]">Tasa fija implícita {pct(implied)}</span>}
        {phase >= 5 && (
          <span className="lab-pop rounded-full px-3 py-1 font-bold" style={{ background: 'color-mix(in srgb,#d97706 14%,var(--surface))', color: ytPay >= ytCost ? 'var(--good)' : 'var(--bad)' }}>
            YT cobró {fmt(ytPay, 3)} por {fmt(ytCost, 3)} pagado
          </span>
        )}
      </div>
    </div>
  )
}

const buildPendleSteps = (p: number, months: number, real: number): LabStep<PendleState>[] => {
  const implied = Math.pow(1 / p, 12 / months) - 1
  const ytCost = 1 - p
  const ytPay = (real * months) / 12
  return [
    { title: 'Depositas tu activo con rendimiento', text: '100 stETH generan rendimiento variable de staking. Pendle te deja separar el capital del rendimiento.', line: 0, state: { phase: 0 } },
    { title: 'Se divide en dos', text: 'Cada stETH se convierte en 1 PT (el capital) y 1 YT (todo el rendimiento futuro hasta el vencimiento).', line: 1, state: { phase: 1 } },
    { title: 'El PT se vende con descuento', text: `Hoy el PT cuesta ${fmt(p, 3)}. Como vale 1 al vencimiento, comprarlo fija una tasa de ${pct(implied)} anual.`, line: 2, state: { phase: 2 } },
    {
      title: 'El YT es la diferencia',
      text: `PT + YT ≈ 1, así que el YT cuesta cerca de ${fmt(ytCost, 3)}. Quien lo compra apuesta a que el rendimiento real será mayor.`,
      line: 3,
      state: { phase: 3 },
    },
    { title: 'Llega el vencimiento', text: 'El PT sube hasta valer 1 stETH y el YT llega a cero: ya cobró todo su rendimiento.', line: 4, state: { phase: 4 } },
    {
      title: 'El rendimiento real decide',
      text: `El activo rindió ${pct(real, 1)} anual: el YT cobró ${fmt(ytPay, 3)} por cada ${fmt(ytCost, 3)} pagado, ${ytPay >= ytCost ? 'una ganancia' : 'una pérdida'} de ${pct(Math.abs(ytPay / ytCost - 1), 1)}.`,
      line: 5,
      state: { phase: 5 },
    },
    {
      title: '¿Quién ganó?',
      text:
        real < implied
          ? `Con ${pct(real, 1)} real contra ${pct(implied)} fijo, ganó quien compró PT: aseguró más que el mercado.`
          : `Con ${pct(real, 1)} real contra ${pct(implied)} fijo, ganó quien compró YT.`,
      line: 6,
      state: { phase: 5 },
    },
  ]
}

const MONTH_OPTIONS = [3, 6, 12]

export const PendleLab: React.FC = () => {
  const [price, setPrice] = useState(960)
  const [monthIndex, setMonthIndex] = useState(1)
  const [real, setReal] = useState(60)
  const months = MONTH_OPTIONS[monthIndex]
  const p = price / 1000
  const realRate = real / 1000
  const implied = Math.pow(1 / p, 12 / months) - 1
  const ytCost = 1 - p
  const ytPay = (realRate * months) / 12
  const ytReturn = ytPay / ytCost - 1
  const steps = useMemo(() => buildPendleSteps(0.926, 12, 0.06), [])
  const solved = ytReturn >= 0.5

  return (
    <LabShell
      icon="fa-solid fa-scissors"
      title="Laboratorio: separa capital y rendimiento con PT y YT"
      text="Mira cómo se fija una tasa comprando PT y cómo se apuesta al rendimiento con YT. Después cambia precio, plazo y rendimiento real."
      steps={<StepPlayer steps={steps} code={PENDLE_CODE} render={(state) => <PendleVisual p={0.926} months={12} real={0.06} phase={state.phase} />} />}
      free={
        <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
              <PendleVisual p={p} months={months} real={realRate} phase={5} />
            </div>
            <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
              <LabStat label="Tasa fija del PT" value={pct(implied)} />
              <LabStat label="100 PT al vencer" value={`${fmt(100 / p, 2)}`} sub="stETH por 100 invertidos" />
              <LabStat label="Precio del YT" value={fmt(ytCost, 3)} />
              <LabStat label="Resultado del YT" value={pct(ytReturn, 1)} tone={ytReturn >= 0 ? 'good' : 'bad'} />
            </div>
          </div>
          <div className="grid content-start gap-5 @xl:grid-cols-2 @4xl:grid-cols-1">
            <LabSlider label="Precio del PT" value={price} min={850} max={995} onChange={setPrice} display={fmt(p, 3)} />
            <div>
              <div className="text-[14px] font-semibold text-[var(--text)]">Plazo al vencimiento</div>
              <div className="mt-2 flex overflow-hidden rounded-full border border-[var(--rule)]" role="group" aria-label="Plazo">
                {MONTH_OPTIONS.map((option, index) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={monthIndex === index}
                    onClick={() => setMonthIndex(index)}
                    className={`flex-1 px-3 py-2.5 text-[14px] font-bold transition-colors ${monthIndex === index ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
                  >
                    {option} meses
                  </button>
                ))}
              </div>
            </div>
            <LabSlider label="Rendimiento real del activo" value={real} min={0} max={200} onChange={setReal} display={`${fmt(real / 10, 1)}% anual`} />
            <LabChallenge
              title="La apuesta del YT"
              text="Encuentra una combinación donde comprar YT deje al menos 50% de ganancia."
              solved={solved}
              successText="Así funciona el YT: con poco capital te expones a todo el rendimiento. Si el real queda por debajo de la tasa fija, pierdes."
            />
          </div>
        </div>
      }
    />
  )
}
