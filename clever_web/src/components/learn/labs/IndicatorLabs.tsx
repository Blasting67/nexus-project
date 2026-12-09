import React, { useMemo, useRef, useState } from 'react'
import { bollinger, buildPrices, ema, rsi, sma, type Series } from '../../trading/indicatorMath'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer, type LabStep } from './LabKit'
import { fmt } from './labFormat'

interface Line {
  values: Series
  color: string
  label: string
  width?: number
  dashed?: boolean
}

interface MiniChartProps {
  lines: Line[]
  band?: { upper: Series; lower: Series }
  levels?: { value: number; label: string; tone: 'good' | 'bad' | 'ink' }[]
  marker?: number
  min?: number
  max?: number
  height?: number
  ariaLabel: string
  xLabel?: string
}

const W = 640
const PAD = { top: 14, right: 16, bottom: 26, left: 52 }

const pathOf = (values: Series, x: (i: number) => number, y: (v: number) => number) => {
  let d = ''
  let open = false
  values.forEach((value, index) => {
    if (value === null || !Number.isFinite(value)) {
      open = false
      return
    }
    d += `${open ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`
    open = true
  })
  return d
}

const MiniChart: React.FC<MiniChartProps> = ({ lines, band, levels, marker, min, max, height = 240, ariaLabel, xLabel }) => {
  const all = lines.flatMap((line) => line.values.filter((value): value is number => value !== null))
  const bandValues = band ? [...band.upper, ...band.lower].filter((value): value is number => value !== null) : []
  const lo = min ?? Math.min(...all, ...bandValues)
  const hi = max ?? Math.max(...all, ...bandValues)
  const span = hi - lo || 1
  const yMin = min ?? lo - span * 0.06
  const yMax = max ?? hi + span * 0.06
  const count = Math.max(...lines.map((line) => line.values.length))
  const x = (i: number) => PAD.left + (i / Math.max(1, count - 1)) * (W - PAD.left - PAD.right)
  const y = (v: number) => PAD.top + ((yMax - v) / (yMax - yMin)) * (height - PAD.top - PAD.bottom)
  const ticks = [0, 0.5, 1].map((ratio) => yMin + (yMax - yMin) * ratio)
  let bandPath = ''
  if (band) {
    const top: string[] = []
    const bottom: string[] = []
    band.upper.forEach((value, index) => {
      const low = band.lower[index]
      if (value === null || low === null) return
      top.push(`${x(index).toFixed(1)},${y(value).toFixed(1)}`)
      bottom.unshift(`${x(index).toFixed(1)},${y(low).toFixed(1)}`)
    })
    if (top.length) bandPath = `M${top.join('L')}L${bottom.join('L')}Z`
  }
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--rule)" strokeDasharray="3 6" />
          <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
            {fmt(tick, tick >= 100 ? 0 : 1)}
          </text>
        </g>
      ))}
      {levels?.map((level) => (
        <g key={level.label}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(level.value)} y2={y(level.value)} stroke={`var(--${level.tone})`} strokeWidth="1.5" strokeDasharray="6 4" />
          <text x={W - PAD.right - 4} y={y(level.value) - 5} textAnchor="end" fontSize="11.5" fontWeight="800" fill={`var(--${level.tone})`}>
            {level.label}
          </text>
        </g>
      ))}
      {bandPath && <path d={bandPath} fill="var(--ink)" opacity="0.1" className="lab-anim" />}
      {lines.map((line) => (
        <path
          key={line.label}
          d={pathOf(line.values, x, y)}
          fill="none"
          stroke={line.color}
          strokeWidth={line.width ?? 2.5}
          strokeDasharray={line.dashed ? '6 4' : undefined}
          strokeLinejoin="round"
          className="lab-anim"
        />
      ))}
      {marker !== undefined && <line x1={x(marker)} x2={x(marker)} y1={PAD.top} y2={height - PAD.bottom} stroke="var(--text)" strokeWidth="1.5" strokeDasharray="4 3" className="lab-anim" />}
      {xLabel && (
        <text x={W - PAD.right} y={height - 6} textAnchor="end" fontSize="11" fill="var(--text-muted)">
          {xLabel}
        </text>
      )}
    </svg>
  )
}

const Legend: React.FC<{ items: { label: string; color: string; dashed?: boolean }[] }> = ({ items }) => (
  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] font-semibold text-[var(--text)]">
    {items.map((item) => (
      <span key={item.label} className="inline-flex items-center gap-2">
        <svg width="22" height="8" aria-hidden="true">
          <line x1="0" x2="22" y1="4" y2="4" stroke={item.color} strokeWidth="3" strokeDasharray={item.dashed ? '5 3' : undefined} />
        </svg>
        {item.label}
      </span>
    ))}
  </div>
)

const ChoiceRow: React.FC<{ options: string[]; answer: number; onSolved: () => void; solved: boolean }> = ({ options, answer, onSolved, solved }) => {
  const [wrong, setWrong] = useState<number | null>(null)
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option, index) => {
        const right = solved && index === answer
        const bad = wrong === index && !solved
        return (
          <button
            key={option}
            type="button"
            disabled={solved}
            onClick={() => {
              if (index === answer) onSolved()
              else setWrong(index)
            }}
            className={`border-[1.5px] px-4 py-2 text-[14px] font-bold transition-colors disabled:cursor-default ${right ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_12%,var(--surface))] text-[var(--good)]' : bad ? 'border-[var(--bad)] text-[var(--bad)]' : 'border-[var(--text)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--paper)]'}`}
          >
            {option}
          </button>
        )
      })}
      {wrong !== null && !solved && <p className="w-full text-[13.5px] text-[var(--bad)]">Todavía no. Vuelve a mirar la gráfica.</p>}
    </div>
  )
}

const useGoals = (count: number, onComplete?: () => void) => {
  const [goals, setGoals] = useState<boolean[]>(() => Array.from({ length: count }, () => false))
  const latest = useRef(goals)
  const solve = (index: number) => {
    if (latest.current[index]) return
    const next = latest.current.map((value, i) => (i === index ? true : value))
    latest.current = next
    setGoals(next)
    if (next.every(Boolean)) onComplete?.()
  }
  return [goals, solve] as const
}

const crossIndex = (fast: Series, slow: Series, direction: 'up' | 'down') => {
  for (let i = 1; i < fast.length; i++) {
    const a = fast[i - 1]
    const b = slow[i - 1]
    const c = fast[i]
    const d = slow[i]
    if (a === null || b === null || c === null || d === null) continue
    if (direction === 'up' && a <= b && c > d) return i
    if (direction === 'down' && a >= b && c < d) return i
  }
  return -1
}

const SPEED_PRICES = [
  ...Array.from({ length: 30 }, (_, i) => 100 + Math.sin(i / 2.2) * 1.4),
  ...Array.from({ length: 6 }, (_, i) => 101 + (i + 1) * 3.2),
  ...Array.from({ length: 34 }, (_, i) => 120 + Math.sin(i / 2) * 1.6),
]
const JUMP_AT = 30

const CROSS_PRICES = buildPrices(
  17,
  [
    { len: 45, drift: -0.35, vol: 1.1 },
    { len: 20, drift: 0.05, vol: 1.1 },
    { len: 55, drift: 0.55, vol: 1.2 },
  ],
  120,
)

type MaFocus = 'data' | 'sum' | 'sma' | 'alpha' | 'gap' | 'ema'

const MA_STEPS: LabStep<{ focus: MaFocus }>[] = [
  {
    title: 'Cinco cierres: $10, $11, $12, $11 y $14',
    text: 'Vamos a calcular la media simple de 5 días y luego ver cómo reacciona la exponencial cuando llega un sexto cierre.',
    line: 0,
    state: { focus: 'data' },
  },
  { title: 'Suma los cinco cierres', text: '10 + 11 + 12 + 11 + 14 = 58.', line: 1, state: { focus: 'sum' } },
  { title: 'SMA de 5 días', text: 'Divide entre 5: la media simple es $11.60. Cada día pesa exactamente lo mismo.', line: 2, state: { focus: 'sma' } },
  { title: 'El multiplicador de la EMA', text: 'Para 5 periodos: 2 ÷ (5 + 1) = 0.3333. El dato nuevo pesa un tercio.', line: 3, state: { focus: 'alpha' } },
  { title: 'Llega un cierre de $15', text: 'La diferencia contra la media es 15 − 11.60 = 3.40. Un tercio de eso es 1.13.', line: 4, state: { focus: 'gap' } },
  { title: 'La EMA reacciona', text: 'La EMA sube a 11.60 + 1.13 = $12.73. Reaccionó de inmediato al cierre nuevo.', line: 5, state: { focus: 'ema' } },
]

const MA_CODE = [
  'Cierres: 10, 11, 12, 11, 14',
  'Suma = 10 + 11 + 12 + 11 + 14 = 58',
  'SMA 5 = 58 ÷ 5 = $11.60',
  'α = 2 ÷ (5 + 1) = 0.3333',
  'Diferencia = 15 − 11.60 = 3.40 · 3.40 × 0.3333 = 1.13',
  'EMA nueva = 11.60 + 1.13 = $12.73',
]

const MaExample: React.FC<{ focus: MaFocus }> = ({ focus }) => {
  const closes = [10, 11, 12, 11, 14, 15]
  const showSix = focus === 'gap' || focus === 'ema'
  const y = (v: number) => 200 - (v - 8) * 20
  const x = (i: number) => 70 + i * 80
  return (
    <svg viewBox="0 0 560 240" className="h-auto w-full" role="img" aria-label="Cierres de seis días con su SMA y su EMA">
      {closes.map((close, index) => {
        if (index === 5 && !showSix) return null
        const active = focus === 'sum' || focus === 'data' ? index < 5 : index === 5 && showSix
        return (
          <g key={index} className="lab-anim">
            <rect x={x(index) - 18} y={y(close)} width="36" height={200 - y(close)} fill={index === 5 ? 'var(--good)' : 'var(--ink)'} opacity={active ? 0.9 : 0.35} />
            <text x={x(index)} y={y(close) - 8} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--text)">
              ${close}
            </text>
            <text x={x(index)} y="222" textAnchor="middle" fontSize="11.5" fill="var(--text-muted)">
              Día {index + 1}
            </text>
          </g>
        )
      })}
      {(focus === 'sma' || focus === 'alpha' || focus === 'gap' || focus === 'ema') && (
        <g className="lab-pop">
          <line x1="40" x2="520" y1={y(11.6)} y2={y(11.6)} stroke="var(--text)" strokeWidth="2.5" strokeDasharray="7 4" />
          <text x="44" y={y(11.6) - 6} fontSize="12.5" fontWeight="800" fill="var(--text)">
            SMA 5 = $11.60
          </text>
        </g>
      )}
      {focus === 'ema' && (
        <g className="lab-pop">
          <line x1="40" x2="520" y1={y(12.73)} y2={y(12.73)} stroke="var(--good)" strokeWidth="3" />
          <text x="516" y={y(12.73) - 6} textAnchor="end" fontSize="12.5" fontWeight="800" fill="var(--good)">
            EMA = $12.73
          </text>
        </g>
      )}
    </svg>
  )
}

export const MaLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [period, setPeriod] = useState(10)
  const [day, setDay] = useState(20)
  const [goals, solve] = useGoals(2, onComplete)
  const simple = useMemo(() => sma(SPEED_PRICES, period), [period])
  const expo = useMemo(() => ema(SPEED_PRICES, period).map((value, index) => (index < period - 1 ? null : value)), [period])
  const fast = useMemo(() => sma(CROSS_PRICES, 10), [])
  const slow = useMemo(() => sma(CROSS_PRICES, 30), [])
  const golden = useMemo(() => crossIndex(fast, slow, 'up'), [fast, slow])
  const afterJump = JUMP_AT + 4
  const smaGap = SPEED_PRICES[afterJump] - (simple[afterJump] ?? 0)
  const emaGap = SPEED_PRICES[afterJump] - (expo[afterJump] ?? 0)

  return (
    <LabShell
      icon="fa-solid fa-chart-line"
      title="Laboratorio de medias móviles"
      text="Calcula una SMA y una EMA paso a paso. Después compara qué tan rápido reaccionan y encuentra un cruce dorado."
      steps={<StepPlayer steps={MA_STEPS} code={MA_CODE} codeTitle="SMA y EMA de 5 días" render={(state) => <MaExample focus={state.focus} />} />}
      free={
        <div className="space-y-6">
          <section className="space-y-4">
            <h4 className="text-[16px] font-extrabold text-[var(--text)]">1. ¿Cuál reacciona primero?</h4>
            <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
              <MiniChart
                ariaLabel="Precio con su SMA y su EMA"
                lines={[
                  { label: 'Precio', values: SPEED_PRICES, color: 'var(--text-muted)', width: 2 },
                  { label: 'SMA', values: simple, color: 'var(--bad)' },
                  { label: 'EMA', values: expo, color: 'var(--good)' },
                ]}
                marker={afterJump}
              />
              <Legend
                items={[
                  { label: 'Precio', color: 'var(--text-muted)' },
                  { label: `SMA ${period}`, color: 'var(--bad)' },
                  { label: `EMA ${period}`, color: 'var(--good)' },
                ]}
              />
            </div>
            <LabSlider label="Periodos de las dos medias" value={period} min={5} max={25} onChange={setPeriod} display={`${period} velas`} hint="Más periodos: línea más suave, pero más retraso." />
            <div className="grid grid-cols-2 gap-2.5">
              <LabStat label="Distancia SMA en la línea punteada" value={`$${fmt(smaGap, 2)}`} tone="bad" sub="lo que le falta para alcanzar al precio" />
              <LabStat label="Distancia EMA en la línea punteada" value={`$${fmt(emaGap, 2)}`} tone="good" sub="lo que le falta para alcanzar al precio" />
            </div>
            <LabChallenge
              title="Detecta la más rápida"
              text="Después del salto del precio, ¿qué media se acercó primero al precio nuevo?"
              solved={goals[0]}
              successText="La EMA. Le da más peso a los cierres recientes, así que reacciona antes que la SMA del mismo periodo."
            />
            <ChoiceRow options={['La SMA', 'La EMA', 'Reaccionan igual']} answer={1} solved={goals[0]} onSolved={() => solve(0)} />
          </section>

          <section className="space-y-4 border-t border-[var(--rule)] pt-5">
            <h4 className="text-[16px] font-extrabold text-[var(--text)]">2. Encuentra el cruce dorado</h4>
            <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
              <MiniChart
                ariaLabel="Precio con una media rápida de 10 y una lenta de 30"
                lines={[
                  { label: 'Precio', values: CROSS_PRICES, color: 'var(--text-muted)', width: 1.6 },
                  { label: 'Rápida', values: fast, color: 'var(--good)' },
                  { label: 'Lenta', values: slow, color: 'var(--bad)', dashed: true },
                ]}
                marker={day}
                xLabel={`Día ${day}`}
              />
              <Legend
                items={[
                  { label: 'Precio', color: 'var(--text-muted)' },
                  { label: 'Media rápida (10)', color: 'var(--good)' },
                  { label: 'Media lenta (30)', color: 'var(--bad)', dashed: true },
                ]}
              />
            </div>
            <LabSlider
              label="Mueve el marcador"
              value={day}
              min={0}
              max={CROSS_PRICES.length - 1}
              onChange={(next) => {
                setDay(next)
                if (Math.abs(next - golden) <= 2) solve(1)
              }}
              display={`Día ${day}`}
            />
            <LabChallenge
              title="Cruce dorado"
              text="Lleva el marcador al día en que la media rápida cruza por arriba de la media lenta."
              solved={goals[1]}
              successText={`Ahí está, en el día ${golden}. Fíjate cuánto había subido ya el precio desde su mínimo: los cruces confirman, pero siempre llegan tarde.`}
            />
          </section>
        </div>
      }
    />
  )
}

const RSI_PRICES = buildPrices(
  23,
  [
    { len: 25, drift: 0, vol: 1 },
    { len: 30, drift: 0.9, vol: 0.9 },
    { len: 25, drift: 0.55, vol: 1 },
  ],
  100,
)

const DIV_PRICES = [
  ...Array.from({ length: 21 }, (_, i) => 100 + i * 0.82 + (i % 3 === 2 ? -1.6 : 0)),
  ...Array.from({ length: 10 }, (_, i) => 117 - i * 0.9),
  ...Array.from({ length: 14 }, (_, i) => 108 + i * 0.89 + (i % 3 === 1 ? -1.5 : 0)),
  ...Array.from({ length: 10 }, (_, i) => 119.6 - i * 1.4),
]

export const RsiLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [period, setPeriod] = useState(14)
  const [goals, solve] = useGoals(2, onComplete)
  const values = useMemo(() => rsi(RSI_PRICES, period), [period])
  const firstOver = values.findIndex((value) => value !== null && value > 70)
  const later = Math.min(RSI_PRICES.length - 1, firstOver + 20)
  const change = firstOver >= 0 ? (RSI_PRICES[later] / RSI_PRICES[firstOver] - 1) * 100 : 0
  const daysOver = values.filter((value) => value !== null && value > 70).length
  const divRsi = useMemo(() => rsi(DIV_PRICES, 14), [])

  return (
    <LabShell
      icon="fa-solid fa-gauge-high"
      title="Laboratorio de RSI"
      text="Mira qué hace el precio cuando el RSI entra en sobrecompra y aprende a detectar una divergencia."
      free={
        <div className="space-y-6">
          <section className="space-y-4">
            <h4 className="text-[16px] font-extrabold text-[var(--text)]">1. Sobrecompra en una tendencia fuerte</h4>
            <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
              <MiniChart ariaLabel="Precio de la acción" lines={[{ label: 'Precio', values: RSI_PRICES, color: 'var(--ink)' }]} marker={firstOver >= 0 ? firstOver : undefined} height={200} />
              <div className="mt-1 border-t border-[var(--rule)] pt-1">
                <MiniChart
                  ariaLabel={`RSI de ${period} periodos`}
                  lines={[{ label: 'RSI', values, color: 'var(--text)', width: 2 }]}
                  levels={[
                    { value: 70, label: '70 sobrecompra', tone: 'bad' },
                    { value: 30, label: '30 sobreventa', tone: 'good' },
                  ]}
                  marker={firstOver >= 0 ? firstOver : undefined}
                  min={0}
                  max={100}
                  height={150}
                  xLabel={`RSI ${period}`}
                />
              </div>
            </div>
            <LabSlider label="Periodos del RSI" value={period} min={7} max={21} onChange={setPeriod} display={`${period}`} hint="El estándar es 14. Con menos periodos el RSI se mueve más." />
            <div className="grid grid-cols-2 gap-2.5">
              <LabStat label="Días con RSI arriba de 70" value={`${daysOver}`} tone="bad" />
              <LabStat label="Precio 20 días después de entrar a 70" value={`${change >= 0 ? '+' : '−'}${fmt(Math.abs(change), 1)}%`} tone={change >= 0 ? 'good' : 'bad'} />
            </div>
            <LabChallenge
              title="¿Vender porque el RSI pasó de 70?"
              text="La línea punteada marca el primer día con RSI arriba de 70. ¿Qué hizo el precio después?"
              solved={goals[0]}
              successText="Siguió subiendo. En una tendencia fuerte, el RSI puede quedarse en sobrecompra mucho tiempo: vender solo por eso es ir contra el impulso."
            />
            <ChoiceRow options={['Cayó de inmediato', 'Siguió subiendo', 'Se quedó igual']} answer={change >= 0 ? 1 : 0} solved={goals[0]} onSolved={() => solve(0)} />
          </section>

          <section className="space-y-4 border-t border-[var(--rule)] pt-5">
            <h4 className="text-[16px] font-extrabold text-[var(--text)]">2. Detecta la divergencia</h4>
            <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
              <MiniChart ariaLabel="Precio con dos máximos" lines={[{ label: 'Precio', values: DIV_PRICES, color: 'var(--ink)' }]} height={190} />
              <div className="mt-1 border-t border-[var(--rule)] pt-1">
                <MiniChart
                  ariaLabel="RSI de 14 periodos"
                  lines={[{ label: 'RSI', values: divRsi, color: 'var(--text)', width: 2 }]}
                  levels={[{ value: 70, label: '70', tone: 'bad' }]}
                  min={0}
                  max={100}
                  height={140}
                  xLabel="RSI 14"
                />
              </div>
            </div>
            <LabChallenge
              title="Precio contra RSI"
              text="El precio marcó un segundo máximo más alto que el primero. Compara con el RSI: ¿qué ves?"
              solved={goals[1]}
              successText="Divergencia bajista: el precio sube a un máximo nuevo, pero el RSI marca un máximo más bajo. El impulso comprador se estaba debilitando y el precio cayó después."
            />
            <ChoiceRow options={['Divergencia alcista', 'Divergencia bajista', 'No hay divergencia']} answer={1} solved={goals[1]} onSolved={() => solve(1)} />
          </section>
        </div>
      }
    />
  )
}

const BB_PRICES = [
  ...buildPrices(31, [{ len: 30, drift: 0.1, vol: 3.2 }], 100),
  ...Array.from({ length: 24 }, (_, i) => 101.5 + Math.sin(i / 1.6) * 0.45),
  ...buildPrices(37, [{ len: 22, drift: 1.6, vol: 1.6 }], 101.8).slice(1),
]

export const BollingerLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [k, setK] = useState(2)
  const [day, setDay] = useState(10)
  const [goals, solve] = useGoals(2, onComplete)
  const bands = useMemo(() => bollinger(BB_PRICES, 20, k), [k])
  const width = bands.upper.map((value, index) => (value === null || bands.lower[index] === null ? null : value - (bands.lower[index] as number)))
  const squeeze = width.reduce<number>((best, value, index) => (value !== null && (width[best] === null || value < (width[best] as number)) ? index : best), 20)
  const current = width[day]

  return (
    <LabShell
      icon="fa-solid fa-arrows-left-right-to-line"
      title="Bandas de Bollinger y Squeeze"
      text="Las bandas se abren cuando el precio se agita y se cierran cuando se calma. Encuentra la compresión y mira qué pasó después."
      free={
        <div className="space-y-4">
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
            <MiniChart
              ariaLabel={`Precio con Bandas de Bollinger de 20 periodos y ${k} desviaciones`}
              lines={[
                { label: 'Precio', values: BB_PRICES, color: 'var(--ink)' },
                { label: 'Media', values: bands.mid, color: 'var(--text-muted)', width: 1.5, dashed: true },
                { label: 'Superior', values: bands.upper, color: 'var(--text)', width: 1.5 },
                { label: 'Inferior', values: bands.lower, color: 'var(--text)', width: 1.5 },
              ]}
              band={bands}
              marker={day}
              xLabel={`Día ${day}`}
              height={260}
            />
            <Legend
              items={[
                { label: 'Precio', color: 'var(--ink)' },
                { label: 'SMA 20 (centro)', color: 'var(--text-muted)', dashed: true },
                { label: `Bandas a ${fmt(k, 1)} desviaciones`, color: 'var(--text)' },
              ]}
            />
          </div>
          <div className="grid gap-5 @2xl:grid-cols-2">
            <LabSlider label="Desviaciones estándar" value={k} min={1} max={3} step={0.5} onChange={setK} display={fmt(k, 1)} hint="El estándar es 2: cubre cerca del 95% de los precios habituales." />
            <LabSlider
              label="Mueve el marcador"
              value={day}
              min={20}
              max={BB_PRICES.length - 1}
              onChange={(next) => {
                setDay(next)
                if (Math.abs(next - squeeze) <= 3) solve(0)
              }}
              display={`Día ${day}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <LabStat label="Ancho de las bandas en el marcador" value={current === null || current === undefined ? '—' : `$${fmt(current, 2)}`} />
            <LabStat label="Ancho mínimo de toda la gráfica" value={width[squeeze] === null ? '—' : `$${fmt(width[squeeze] as number, 2)}`} tone="warn" sub={`día ${squeeze}`} />
          </div>
          <LabChallenge
            title="Encuentra el Squeeze"
            text="Lleva el marcador al punto donde las bandas están más juntas."
            solved={goals[0]}
            successText="Esa es la compresión: el mercado estaba en calma y acumulando energía. Mira lo que vino justo después."
          />
          <LabChallenge
            title="¿Qué anunció la compresión?"
            text="Después del Squeeze el precio salió con fuerza hacia arriba. ¿La compresión te decía esa dirección?"
            solved={goals[1]}
            successText="Exacto: el Squeeze avisa que viene un movimiento amplio, pero no dice hacia dónde. La dirección se confirma con la ruptura."
          />
          <ChoiceRow options={['Sí, siempre indica subida', 'No: solo avisó que venía un movimiento fuerte']} answer={1} solved={goals[1]} onSolved={() => solve(1)} />
        </div>
      }
    />
  )
}

const FIB_RATIOS = [0.236, 0.382, 0.5, 0.618, 0.786]

type FibFocus = 'move' | 'range' | 'ratio' | 'level' | 'rule'

const FIB_STEPS: LabStep<{ focus: FibFocus }>[] = [
  { title: 'Un impulso de $100 a $200', text: 'El precio sube de $100 a $200. Esa es la Onda 1. ¿Hasta dónde podría retroceder antes de seguir?', line: 0, state: { focus: 'move' } },
  { title: 'Mide el rango', text: 'El impulso recorrió $200 − $100 = $100.', line: 1, state: { focus: 'range' } },
  { title: 'Calcula el 61.8%', text: 'El 61.8% de $100 es $61.80.', line: 2, state: { focus: 'ratio' } },
  { title: 'Ubica el nivel', text: 'Réstalo al máximo: $200 − $61.80 = $138.20. Ahí está el retroceso del 61.8%.', line: 3, state: { focus: 'level' } },
  {
    title: 'Revisa la regla',
    text: 'Si la Onda 2 se detiene en $138.20, respeta la regla porque no bajó del origen de $100. Si cayera debajo de $100, el conteo quedaría invalidado.',
    line: 4,
    state: { focus: 'rule' },
  },
]

const FIB_CODE = ['Impulso: de $100 a $200', 'Rango = $200 − $100 = $100', '61.8% del rango = $100 × 0.618 = $61.80', 'Nivel = $200 − $61.80 = $138.20', 'Regla: la Onda 2 no puede bajar de $100']

const FibDiagram: React.FC<{ low: number; high: number; pullback: number; focus?: FibFocus }> = ({ low, high, pullback, focus = 'rule' }) => {
  const range = high - low
  const min = Math.min(low, pullback) - range * 0.12
  const max = high + range * 0.1
  const y = (v: number) => 20 + ((max - v) / (max - min)) * 220
  const showLevels = focus === 'level' || focus === 'rule'
  const invalid = pullback < low
  return (
    <svg viewBox="0 0 600 260" className="h-auto w-full" role="img" aria-label={`Impulso de ${low} a ${high} con retroceso a ${fmt(pullback, 2)}`}>
      {showLevels &&
        FIB_RATIOS.map((ratio) => {
          const level = high - range * ratio
          const golden = ratio === 0.618
          return (
            <g key={ratio} className="lab-anim">
              <line x1="150" x2="580" y1={y(level)} y2={y(level)} stroke={golden ? 'var(--warn)' : 'var(--rule)'} strokeWidth={golden ? 2.5 : 1.2} strokeDasharray={golden ? undefined : '5 5'} />
              <text x="142" y={y(level) + 4} textAnchor="end" fontSize="11.5" fontWeight={golden ? 800 : 600} fill={golden ? 'var(--warn)' : 'var(--text-muted)'}>
                {fmt(ratio * 100, 1)}% · ${fmt(level, 2)}
              </text>
            </g>
          )
        })}
      {(focus === 'range' || focus === 'ratio') && (
        <g className="lab-pop">
          <line x1="290" x2="290" y1={y(high)} y2={y(low)} stroke="var(--ink)" strokeWidth="2" />
          <text x="298" y={(y(high) + y(low)) / 2} fontSize="13" fontWeight="800" fill="var(--ink)">
            {focus === 'range' ? `Rango $${fmt(range, 2)}` : `61.8% = $${fmt(range * 0.618, 2)}`}
          </text>
        </g>
      )}
      <line x1="150" x2="580" y1={y(low)} y2={y(low)} stroke="var(--text)" strokeWidth="1.5" />
      <text x="580" y={y(low) + 15} textAnchor="end" fontSize="11.5" fontWeight="700" fill="var(--text)">
        Origen ${fmt(low, 2)}
      </text>
      <polyline
        points={`190,${y(low)} 340,${y(high)} ${focus === 'move' || focus === 'range' || focus === 'ratio' ? `340,${y(high)}` : `470,${y(pullback)}`}`}
        fill="none"
        stroke={invalid ? 'var(--bad)' : 'var(--ink)'}
        strokeWidth="3.5"
        strokeLinejoin="round"
        className="lab-anim"
      />
      <circle cx="340" cy={y(high)} r="5" fill="var(--ink)" />
      <text x="340" y={y(high) - 10} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="var(--text)">
        Onda 1 · ${fmt(high, 2)}
      </text>
      {!(focus === 'move' || focus === 'range' || focus === 'ratio') && (
        <g className="lab-anim">
          <circle cx="470" cy={y(pullback)} r="6" fill={invalid ? 'var(--bad)' : 'var(--good)'} />
          <text x="480" y={y(pullback) + 18} fontSize="12.5" fontWeight="800" fill={invalid ? 'var(--bad)' : 'var(--text)'}>
            Onda 2 · ${fmt(pullback, 2)}
          </text>
        </g>
      )}
    </svg>
  )
}

export const FibLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [pullback, setPullback] = useState(170)
  const [goals, solve] = useGoals(2, onComplete)
  const low = 100
  const high = 200
  const retrace = ((high - pullback) / (high - low)) * 100
  const invalid = pullback < low

  const move = (next: number) => {
    setPullback(next)
    if (Math.abs(next - 138.2) <= 0.6) solve(0)
    if (next < low) solve(1)
  }

  return (
    <LabShell
      icon="fa-solid fa-ruler-combined"
      title="Retrocesos de Fibonacci y la regla de la Onda 2"
      text="Calcula el retroceso del 61.8% paso a paso. Después mueve la Onda 2 y mira cuándo el conteo deja de ser válido."
      steps={<StepPlayer steps={FIB_STEPS} code={FIB_CODE} codeTitle="Retroceso del 61.8%" render={(state) => <FibDiagram low={100} high={200} pullback={138.2} focus={state.focus} />} />}
      free={
        <div className="space-y-4">
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
            <FibDiagram low={low} high={high} pullback={pullback} />
          </div>
          <LabSlider label="¿Hasta dónde retrocede la Onda 2?" value={pullback} min={85} max={195} step={0.1} onChange={move} display={`$${fmt(pullback, 2)}`} />
          <div className="grid grid-cols-2 gap-2.5">
            <LabStat label="Retroceso del impulso" value={`${fmt(retrace, 1)}%`} tone={retrace > 100 ? 'bad' : 'ink'} />
            <LabStat label="Conteo de Elliott" value={invalid ? 'Invalidado' : 'Válido'} tone={invalid ? 'bad' : 'good'} sub={invalid ? 'la Onda 2 bajó del origen' : 'la Onda 2 respeta el origen'} />
          </div>
          <LabChallenge
            title="Ubica el 61.8%"
            text="Lleva la Onda 2 exactamente al retroceso del 61.8% del impulso de $100 a $200."
            solved={goals[0]}
            successText="$138.20: el nivel más vigilado. Recuerda que es una zona de atención, no una garantía de rebote."
          />
          <LabChallenge
            title="Rompe la regla"
            text="Ahora baja la Onda 2 hasta invalidar el conteo."
            solved={goals[1]}
            successText="Al caer debajo de $100, la Onda 2 retrocedió más del 100% de la Onda 1. El conteo ya no sirve y hay que replantear el mapa."
          />
        </div>
      }
    />
  )
}
