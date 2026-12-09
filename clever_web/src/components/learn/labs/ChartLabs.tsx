import React, { useState } from 'react'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer, type LabStep } from './LabKit'
import { fmt, fmtInt } from './labFormat'
import { CandleChart } from '../activities/CandleChart'
import type { RichCandle } from '../../../data/lessons/richLessonTypes'

interface Ohlc {
  o: number
  h: number
  l: number
  c: number
}

type Focus = 'none' | 'color' | 'range' | 'body' | 'wicks' | 'ratio'

const VIEW_MIN = 80
const VIEW_MAX = 110

const CandleAnatomy: React.FC<{ value: Ohlc; focus?: Focus; min?: number; max?: number }> = ({ value, focus = 'none', min = VIEW_MIN, max = VIEW_MAX }) => {
  const height = 260
  const y = (price: number) => 16 + ((max - price) / (max - min)) * (height - 32)
  const up = value.c >= value.o
  const color = up ? 'var(--good)' : 'var(--bad)'
  const top = Math.max(value.o, value.c)
  const bottom = Math.min(value.o, value.c)
  const highlight = (key: Focus) => (focus === key ? 'var(--ink)' : 'var(--text-muted)')
  const barX = 380
  const lineX = 500
  const gap = y(bottom) - y(top)
  const push = gap < 18 ? (18 - gap) / 2 : 0
  return (
    <svg viewBox="0 0 560 260" className="h-auto w-full" role="img" aria-label={`Vela con apertura ${value.o}, máximo ${value.h}, mínimo ${value.l} y cierre ${value.c}`}>
      <text x="175" y="12" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-muted)">
        Vela japonesa
      </text>
      <line x1="175" x2="175" y1={y(value.h)} y2={y(value.l)} stroke={color} strokeWidth="4" className="lab-anim" />
      <rect
        x="147"
        y={y(top)}
        width="56"
        height={Math.max(3, y(bottom) - y(top))}
        fill={color}
        className="lab-anim"
        stroke={focus === 'body' || focus === 'color' ? 'var(--ink)' : 'none'}
        strokeWidth="3"
      />
      {focus === 'range' && <rect x="139" y={y(value.h)} width="72" height={y(value.l) - y(value.h)} fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="6 4" />}
      {(focus === 'wicks' || focus === 'ratio') && (
        <>
          <line x1="175" x2="175" y1={y(bottom)} y2={y(value.l)} stroke="var(--warn)" strokeWidth="8" opacity="0.6" />
          {value.h > top && <line x1="175" x2="175" y1={y(value.h)} y2={y(top)} stroke="var(--warn)" strokeWidth="8" opacity="0.6" />}
        </>
      )}
      {[
        { label: 'Máximo', price: value.h, side: 'right', key: 'range' as Focus, shift: 0 },
        { label: up ? 'Cierre' : 'Apertura', price: top, side: 'left', key: 'body' as Focus, shift: -push },
        { label: up ? 'Apertura' : 'Cierre', price: bottom, side: 'left', key: 'body' as Focus, shift: push },
        { label: 'Mínimo', price: value.l, side: 'right', key: 'range' as Focus, shift: 0 },
      ].map((item) => (
        <text
          key={item.label + item.side}
          x={item.side === 'right' ? 215 : 135}
          y={y(item.price) + 4 + item.shift}
          textAnchor={item.side === 'right' ? 'start' : 'end'}
          fontSize="12.5"
          fontWeight="700"
          fill={highlight(item.key)}
        >
          {item.label} ${fmt(item.price, 2)}
        </text>
      ))}
      <text x={barX} y="12" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-muted)">
        Barra
      </text>
      <line x1={barX} x2={barX} y1={y(value.h)} y2={y(value.l)} stroke={color} strokeWidth="4" className="lab-anim" />
      <line x1={barX - 18} x2={barX} y1={y(value.o)} y2={y(value.o)} stroke={color} strokeWidth="4" className="lab-anim" />
      <line x1={barX} x2={barX + 18} y1={y(value.c)} y2={y(value.c)} stroke={color} strokeWidth="4" className="lab-anim" />
      <text x={lineX} y="12" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-muted)">
        Línea
      </text>
      <line x1={lineX - 40} x2={lineX} y1={y(value.o)} y2={y(value.c)} stroke="var(--ink)" strokeWidth="3" className="lab-anim" />
      <circle cx={lineX} cy={y(value.c)} r="6" fill="var(--ink)" className="lab-anim" />
      <text x={lineX} y={y(value.c) + 22} textAnchor="middle" fontSize="11.5" fill="var(--text-muted)">
        solo el cierre
      </text>
    </svg>
  )
}

const describe = (value: Ohlc) => {
  const range = value.h - value.l
  const body = Math.abs(value.c - value.o)
  const upper = value.h - Math.max(value.o, value.c)
  const lower = Math.min(value.o, value.c) - value.l
  return { range, body, upper, lower, lowerPct: range ? lower / range : 0, upperPct: range ? upper / range : 0 }
}

const EXAMPLE: Ohlc = { o: 100, h: 100, l: 85, c: 99 }

const ANATOMY_STEPS: LabStep<{ focus: Focus }>[] = [
  { title: 'Una sesión: abre $100, máximo $100, mínimo $85, cierra $99', text: 'Vamos a leer esta vela como un experto, paso a paso.', line: 0, state: { focus: 'none' } },
  { title: '¿De qué color es?', text: 'El cierre ($99) quedó abajo de la apertura ($100): es roja, bajista. Pero el color solo compara esos dos precios.', line: 1, state: { focus: 'color' } },
  { title: 'El rango total', text: 'De punta a punta recorrió $100 − $85 = $15.', line: 2, state: { focus: 'range' } },
  { title: 'El cuerpo', text: 'El cuerpo mide apenas $100 − $99 = $1.', line: 3, state: { focus: 'body' } },
  { title: 'Las mechas', text: 'No hay mecha superior. La mecha inferior mide $99 − $85 = $14.', line: 4, state: { focus: 'wicks' } },
  {
    title: 'Lo que cuenta la vela',
    text: 'La mecha inferior es el 93% del rango: los vendedores llevaron el precio hasta $85 y los compradores lo regresaron casi a la apertura. Aunque es roja, muestra un fuerte rechazo comprador.',
    line: 5,
    state: { focus: 'ratio' },
  },
]

const ANATOMY_CODE = [
  'Apertura $100 · Máximo $100 · Mínimo $85 · Cierre $99',
  'Color: cierre $99 < apertura $100, roja',
  'Rango = $100 − $85 = $15',
  'Cuerpo = $100 − $99 = $1',
  'Mecha inferior = $99 − $85 = $14',
  'Proporción = $14 ÷ $15 × 100 = 93%',
]

export const CandleLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [value, setValue] = useState<Ohlc>({ o: 96, h: 102, l: 92, c: 100 })
  const [goals, setGoals] = useState({ rejection: false, marubozu: false })
  const info = describe(value)

  const update = (key: keyof Ohlc, raw: number) => {
    const next = { ...value, [key]: raw }
    if (key === 'h') next.h = Math.max(raw, next.o, next.c)
    if (key === 'l') next.l = Math.min(raw, next.o, next.c)
    if (key === 'o' || key === 'c') {
      next.h = Math.max(next.h, next.o, next.c)
      next.l = Math.min(next.l, next.o, next.c)
    }
    setValue(next)
    const detail = describe(next)
    const rejection = goals.rejection || (next.c < next.o && detail.lowerPct >= 0.6)
    const marubozu = goals.marubozu || (next.c > next.o && detail.upper === 0 && detail.body > 0)
    if (rejection === goals.rejection && marubozu === goals.marubozu) return
    setGoals({ rejection, marubozu })
    if (rejection && marubozu) onComplete?.()
  }

  return (
    <LabShell
      icon="fa-solid fa-chart-column"
      title="Constructor de velas"
      text="Lee una vela paso a paso y luego construye las tuyas moviendo la apertura, el máximo, el mínimo y el cierre."
      steps={<StepPlayer steps={ANATOMY_STEPS} code={ANATOMY_CODE} codeTitle="Lectura de la vela" render={(state) => <CandleAnatomy value={EXAMPLE} focus={state.focus} />} />}
      free={
        <div className="space-y-5">
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
            <CandleAnatomy value={value} focus="wicks" />
          </div>
          <div className="grid gap-5 @2xl:grid-cols-2">
            <LabSlider label="Apertura (Open)" value={value.o} min={82} max={108} step={0.5} onChange={(next) => update('o', next)} display={`$${fmt(value.o, 2)}`} />
            <LabSlider label="Cierre (Close)" value={value.c} min={82} max={108} step={0.5} onChange={(next) => update('c', next)} display={`$${fmt(value.c, 2)}`} />
            <LabSlider label="Máximo (High)" value={value.h} min={82} max={108} step={0.5} onChange={(next) => update('h', next)} display={`$${fmt(value.h, 2)}`} />
            <LabSlider label="Mínimo (Low)" value={value.l} min={82} max={108} step={0.5} onChange={(next) => update('l', next)} display={`$${fmt(value.l, 2)}`} />
          </div>
          <div className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
            <LabStat label="Color" value={value.c > value.o ? 'Verde' : value.c < value.o ? 'Roja' : 'Neutra'} tone={value.c > value.o ? 'good' : value.c < value.o ? 'bad' : 'ink'} />
            <LabStat label="Cuerpo" value={`$${fmt(info.body, 2)}`} />
            <LabStat label="Mecha superior" value={`${fmt(info.upperPct * 100, 0)}%`} sub={`$${fmt(info.upper, 2)} del rango`} />
            <LabStat label="Mecha inferior" value={`${fmt(info.lowerPct * 100, 0)}%`} sub={`$${fmt(info.lower, 2)} del rango`} />
          </div>
          <div className="grid gap-3 @2xl:grid-cols-2">
            <LabChallenge
              title="Rechazo comprador"
              text="Construye una vela roja cuya mecha inferior sea al menos el 60% de todo el rango."
              solved={goals.rejection}
              successText="Eso es: aunque cerró roja, los compradores rechazaron con fuerza los precios bajos."
            />
            <LabChallenge
              title="Compradores sin oposición"
              text="Construye una vela verde que cierre justo en su máximo, sin mecha superior."
              solved={goals.marubozu}
              successText="Cerrar en el máximo indica que los compradores dominaron hasta el último momento."
            />
          </div>
        </div>
      }
    />
  )
}

const NASDAQ: { label: string; value: number }[] = [
  { label: '1995', value: 1052 },
  { label: '1996', value: 1291 },
  { label: '1997', value: 1570 },
  { label: '1998', value: 2193 },
  { label: '1999', value: 4069 },
  { label: 'mar 2000', value: 5048.62 },
  { label: '2001', value: 1950 },
  { label: 'oct 2002', value: 1114.11 },
  { label: '2004', value: 2175 },
  { label: '2006', value: 2415 },
  { label: '2008', value: 1577 },
  { label: '2010', value: 2653 },
  { label: '2012', value: 3020 },
  { label: '2014', value: 4736 },
  { label: '2016', value: 5383 },
  { label: '2018', value: 6635 },
  { label: '2020', value: 12888 },
  { label: '2021', value: 15645 },
  { label: '2022', value: 10466 },
  { label: '2024', value: 19311 },
]

export const ScaleLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [log, setLog] = useState(false)
  const [solved, setSolved] = useState(false)
  const width = 640
  const height = 280
  const pad = { top: 18, right: 16, bottom: 30, left: 58 }
  const values = NASDAQ.map((item) => item.value)
  const minValue = 800
  const maxValue = 22000
  const toY = (value: number) => {
    const ratio = log ? (Math.log(value) - Math.log(minValue)) / (Math.log(maxValue) - Math.log(minValue)) : (value - minValue) / (maxValue - minValue)
    return pad.top + (1 - ratio) * (height - pad.top - pad.bottom)
  }
  const toX = (index: number) => pad.left + (index / (values.length - 1)) * (width - pad.left - pad.right)
  const ticks = log ? [1000, 2000, 5000, 10000, 20000] : [1000, 5000, 10000, 15000, 20000]
  const path = values.map((value, index) => `${index === 0 ? 'M' : 'L'}${toX(index).toFixed(1)},${toY(value).toFixed(1)}`).join(' ')
  const peak = NASDAQ.findIndex((item) => item.label === 'mar 2000')
  const bottom = NASDAQ.findIndex((item) => item.label === 'oct 2002')

  const choose = (next: boolean) => {
    setLog(next)
    if (next && !solved) {
      setSolved(true)
      onComplete?.()
    }
  }

  return (
    <LabShell
      icon="fa-solid fa-ruler-vertical"
      title="Escala lineal contra logarítmica"
      text="El mismo NASDAQ de 1995 a 2024, dibujado con dos reglas distintas. Mira qué pasa con la caída de las puntocom."
      free={
        <div className="space-y-4">
          <div className="flex overflow-hidden border border-[var(--rule)]" role="group" aria-label="Escala">
            {(
              [
                [false, 'Escala lineal'],
                [true, 'Escala logarítmica'],
              ] as [boolean, string][]
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={log === value}
                onClick={() => choose(value)}
                className={`flex-1 px-3 py-2.5 text-[14px] font-bold transition-colors ${log === value ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`NASDAQ en escala ${log ? 'logarítmica' : 'lineal'}`}>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line x1={pad.left} x2={width - pad.right} y1={toY(tick)} y2={toY(tick)} stroke="var(--rule)" strokeDasharray="3 6" className="lab-anim" />
                  <text x={pad.left - 8} y={toY(tick) + 4} textAnchor="end" fontSize="11.5" fill="var(--text-muted)" className="lab-anim">
                    {fmtInt(tick)}
                  </text>
                </g>
              ))}
              <rect x={toX(peak)} y={pad.top} width={toX(bottom) - toX(peak)} height={height - pad.top - pad.bottom} fill="var(--bad)" opacity="0.1" />
              <path d={path} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" className="lab-anim" />
              <text x={(toX(peak) + toX(bottom)) / 2} y={Math.min(toY(5048.62), toY(1114.11)) - 8} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="var(--bad)" className="lab-anim">
                −78%
              </text>
              {[0, peak, bottom, values.length - 1].map((index) => (
                <text key={index} x={toX(index)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--text-muted)">
                  {NASDAQ[index].label}
                </text>
              ))}
            </svg>
          </div>
          <p className="text-[14.5px] leading-relaxed text-[var(--text)]">
            {log
              ? 'Con la escala logarítmica, cada subida o caída del mismo porcentaje ocupa la misma altura: la caída de 78% entre 2000 y 2002 se ve tan grave como fue.'
              : 'Con la escala lineal, los puntos de hoy son tan altos que la caída de 78% de las puntocom parece una ondulación pequeña.'}
          </p>
          <LabChallenge
            title="Recupera la verdadera magnitud"
            text="Cambia a la escala que muestra la caída de las puntocom con su tamaño real en porcentaje."
            solved={solved}
            successText="Exacto: para históricos largos usa la escala logarítmica, porque mide cambios en porcentaje."
          />
          <p className="text-[12.5px] text-[var(--text-muted)]">
            Valores anuales aproximados del NASDAQ Composite, solo para ilustrar. El máximo de 5,048.62 (marzo de 2000) y el mínimo de 1,114.11 (octubre de 2002) son cierres oficiales.
          </p>
        </div>
      }
    />
  )
}

const CHOPPY: RichCandle[] = [
  { o: 100, h: 101.59, l: 99.68, c: 101.2 },
  { o: 101.2, h: 101.48, l: 99.74, c: 100.4 },
  { o: 100.4, h: 102.49, l: 99.85, c: 102.0 },
  { o: 102.0, h: 102.48, l: 100.91, c: 101.3 },
  { o: 101.3, h: 103.67, l: 100.81, c: 103.1 },
  { o: 103.1, h: 103.69, l: 101.67, c: 102.2 },
  { o: 102.2, h: 104.62, l: 101.78, c: 104.0 },
  { o: 104.0, h: 104.28, l: 103.13, c: 103.4 },
  { o: 103.4, h: 105.76, l: 103.12, c: 105.2 },
  { o: 105.2, h: 105.73, l: 103.59, c: 104.1 },
  { o: 104.1, h: 106.23, l: 103.51, c: 106.0 },
  { o: 106.0, h: 106.22, l: 104.67, c: 105.3 },
  { o: 105.3, h: 107.72, l: 104.99, c: 107.1 },
]

const toHeikin = (candles: RichCandle[]) => {
  const result: RichCandle[] = []
  candles.forEach((candle, index) => {
    const close = (candle.o + candle.h + candle.l + candle.c) / 4
    const open = index === 0 ? candle.o : (result[index - 1].o + result[index - 1].c) / 2
    result.push({ o: open, c: close, h: Math.max(candle.h, open, close), l: Math.min(candle.l, open, close) })
  })
  return result
}

const HEIKIN = toHeikin(CHOPPY)
const countReds = (candles: RichCandle[]) => candles.filter((candle) => candle.c < candle.o).length

type HaFocus = 'real' | 'close' | 'open' | 'result'

const HA_STEPS: LabStep<{ focus: HaFocus }>[] = [
  { title: 'Ayer en Heikin Ashi: abrió $100 y cerró $104', text: 'Hoy el mercado real abre $105, sube a $106, baja a $99 y cierra en $100: una caída de $5.', line: 0, state: { focus: 'real' } },
  { title: 'El cierre Heikin Ashi', text: 'Es el promedio de los cuatro precios de hoy: (105 + 106 + 99 + 100) ÷ 4 = $102.50.', line: 1, state: { focus: 'close' } },
  { title: 'La apertura Heikin Ashi', text: 'Es el punto medio de la vela anterior: (100 + 104) ÷ 2 = $102.', line: 2, state: { focus: 'open' } },
  {
    title: 'La trampa',
    text: 'Como $102.50 es mayor que $102, la vela Heikin Ashi sale verde aunque el día real fue una caída. Y su cierre de $102.50 no existió: el precio real fue $100.',
    line: 3,
    state: { focus: 'result' },
  },
]

const HA_CODE = [
  'Real hoy: apertura $105 · máximo $106 · mínimo $99 · cierre $100',
  'Cierre HA = (105 + 106 + 99 + 100) ÷ 4 = $102.50',
  'Apertura HA = (100 + 104) ÷ 2 = $102.00',
  'Vela HA verde, pero el cierre real fue $100',
]

const HaCompare: React.FC<{ focus: HaFocus }> = ({ focus }) => {
  const real: Ohlc = { o: 105, h: 106, l: 99, c: 100 }
  const ha: Ohlc = { o: 102, h: 106, l: 99, c: 102.5 }
  const show = focus === 'result' || focus === 'open'
  const y = (price: number) => 20 + ((108 - price) / 11) * 200
  const draw = (value: Ohlc, cx: number, label: string, visible: boolean) => {
    const up = value.c >= value.o
    const color = up ? 'var(--good)' : 'var(--bad)'
    return (
      <g opacity={visible ? 1 : 0.15} className="lab-anim">
        <line x1={cx} x2={cx} y1={y(value.h)} y2={y(value.l)} stroke={color} strokeWidth="4" />
        <rect x={cx - 26} y={y(Math.max(value.o, value.c))} width="52" height={Math.max(3, Math.abs(y(value.o) - y(value.c)))} fill={color} />
        <text x={cx} y="250" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--text)">
          {label}
        </text>
        <text x={cx + 40} y={y(value.c) + 4} fontSize="12" fontWeight="700" fill="var(--text-muted)">
          cierre ${fmt(value.c, 2)}
        </text>
      </g>
    )
  }
  return (
    <svg viewBox="0 0 520 260" className="h-auto w-full" role="img" aria-label="Vela real contra vela Heikin Ashi">
      {draw(real, 140, 'Vela real', true)}
      {draw(ha, 360, 'Vela Heikin Ashi', show || focus === 'close')}
      {focus === 'close' && <line x1="320" x2="460" y1={y(102.5)} y2={y(102.5)} stroke="var(--ink)" strokeWidth="2" strokeDasharray="6 4" />}
    </svg>
  )
}

export const HeikinLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [heikin, setHeikin] = useState(false)
  const [solved, setSolved] = useState(false)
  const choose = (next: boolean) => {
    setHeikin(next)
    if (next && !solved) {
      setSolved(true)
      onComplete?.()
    }
  }
  const candles = heikin ? HEIKIN : CHOPPY
  return (
    <LabShell
      icon="fa-solid fa-wave-square"
      title="Velas normales contra Heikin Ashi"
      text="Mira cómo se calcula una vela Heikin Ashi y luego compara el mismo mercado con los dos tipos de gráfico."
      steps={<StepPlayer steps={HA_STEPS} code={HA_CODE} codeTitle="Cálculo de Heikin Ashi" render={(state) => <HaCompare focus={state.focus} />} />}
      free={
        <div className="space-y-4">
          <div className="flex overflow-hidden border border-[var(--rule)]" role="group" aria-label="Tipo de gráfico">
            {(
              [
                [false, 'Velas normales'],
                [true, 'Heikin Ashi'],
              ] as [boolean, string][]
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={heikin === value}
                onClick={() => choose(value)}
                className={`flex-1 px-3 py-2.5 text-[14px] font-bold transition-colors ${heikin === value ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
            <CandleChart chart={{ candles }} ariaLabel={heikin ? 'Gráfico Heikin Ashi' : 'Gráfico de velas normales'} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <LabStat label="Velas rojas" value={String(countReds(candles))} tone={countReds(candles) ? 'bad' : 'good'} sub={`de ${candles.length}`} />
            <LabStat label="Último cierre mostrado" value={`$${fmt(candles[candles.length - 1].c, 2)}`} sub={heikin ? 'promedio, no es precio real' : 'precio real'} />
          </div>
          <LabChallenge
            title="Filtra el ruido"
            text="El mercado sube, pero las velas normales cambian de color a cada rato. Cambia al gráfico que suaviza esos cambios."
            solved={solved}
            successText="Con Heikin Ashi la tendencia se ve limpia. Pero fíjate: su último cierre no coincide con el real. Para poner órdenes usa siempre velas normales."
          />
        </div>
      }
    />
  )
}
