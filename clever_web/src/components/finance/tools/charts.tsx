import React, { useMemo, useState } from 'react'
import type { CurrencyCode } from './calc/money'
import { formatMoney } from './calc/money'

/** Gráficas SVG ligeras (el proyecto no usa librerías de gráficas). */

const compactFormatters = new Map<CurrencyCode, Intl.NumberFormat>()
function formatCompact(value: number, currency: CurrencyCode): string {
  let f = compactFormatters.get(currency)
  if (!f) {
    f = new Intl.NumberFormat('es-MX', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 })
    compactFormatters.set(currency, f)
  }
  return f.format(value)
}

/** Escala "bonita" para el eje Y: 0 … máximo redondeado. */
function niceMax(max: number): number {
  if (max <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(max)))
  const f = max / exp
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return nice * exp
}

export interface LineSeries {
  label: string
  values: number[]
  /** 'main' = verde principal con área; 'soft' = línea secundaria */
  tone: 'main' | 'soft' | 'muted'
}

interface LineChartProps {
  series: LineSeries[]
  /** etiqueta del eje X para cada índice */
  xLabel: (index: number) => string
  /** texto del punto señalado (p. ej. "Año 3") */
  pointLabel: (index: number) => string
  currency: CurrencyCode
  ariaLabel: string
}

const W = 640
const H = 240
const PAD = { top: 12, right: 12, bottom: 28, left: 60 }

export const LineChart: React.FC<LineChartProps> = ({ series, xLabel, pointLabel, currency, ariaLabel }) => {
  const count = Math.max(0, ...series.map((s) => s.values.length))
  const [hover, setHover] = useState<number | null>(null)

  const { yMax, ticks, xTicks } = useMemo(() => {
    const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)))
    const xs: number[] = []
    const step = Math.max(1, Math.ceil((count - 1) / 6))
    for (let i = 0; i < count; i += step) xs.push(i)
    if (count > 1 && xs[xs.length - 1] !== count - 1) {
      if (count - 1 - xs[xs.length - 1] < step / 2) xs.pop()
      xs.push(count - 1)
    }
    return { yMax: max, ticks: [0, 0.25, 0.5, 0.75, 1].map((t) => t * max), xTicks: xs }
  }, [series, count])

  if (count < 2) return null

  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (i / (count - 1)) * innerW
  const y = (v: number) => PAD.top + innerH - (v / yMax) * innerH
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')

  const active = hover ?? count - 1

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * W
    const i = Math.round(((px - PAD.left) / innerW) * (count - 1))
    setHover(Math.max(0, Math.min(count - 1, i)))
  }

  return (
    <figure className="fin-chart">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--text-muted)]">
        <span className="font-semibold text-[var(--text)]">{pointLabel(active)}</span>
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="fin-chart-key" data-tone={s.tone} />
            {s.label}: <span className="font-semibold text-[var(--text)] tabular-nums">{formatMoney(s.values[Math.min(active, s.values.length - 1)] ?? 0, currency)}</span>
          </span>
        ))}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={ariaLabel}
        className="mt-3 block h-auto w-full touch-pan-y"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="fin-chart-grid" />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fin-chart-axis">
              {formatCompact(t, currency)}
            </text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fin-chart-axis">
            {xLabel(i)}
          </text>
        ))}
        {series.map((s) =>
          s.tone === 'main' ? (
            <path key={`${s.label}-area`} d={`${path(s.values)}L${x(s.values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} className="fin-chart-area" />
          ) : null,
        )}
        {series.map((s) => (
          <path key={s.label} d={path(s.values)} className="fin-chart-line" data-tone={s.tone} />
        ))}
        <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + innerH} className="fin-chart-guide" />
        {series.map((s) =>
          active < s.values.length ? <circle key={`${s.label}-pt`} cx={x(active)} cy={y(s.values[active])} r={4} className="fin-chart-point" data-tone={s.tone} /> : null,
        )}
      </svg>
    </figure>
  )
}

export interface DistributionPart {
  label: string
  value: number
  /** 1–3 tonos verdes, 'muted' gris, 'warn' ámbar suave */
  tone: '1' | '2' | '3' | 'muted' | 'warn'
}

/** Barra horizontal apilada con leyenda. */
export const DistributionBar: React.FC<{ parts: DistributionPart[]; total: number; ariaLabel: string; format: (v: number) => string }> = ({
  parts,
  total,
  ariaLabel,
  format,
}) => {
  const visible = parts.filter((p) => p.value > 0)
  return (
    <div>
      <div role="img" aria-label={ariaLabel} className="fin-dist">
        {total > 0 &&
          visible.map((p) => (
            <span key={p.label} className="fin-dist-seg" data-tone={p.tone} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label}: ${format(p.value)}`} />
          ))}
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-[var(--text-muted)]">
              <span aria-hidden="true" className="fin-dist-key" data-tone={p.tone} />
              {p.label}
            </span>
            <span className="tabular-nums font-medium text-[var(--text)]">
              {format(p.value)}
              <span className="ml-2 text-xs text-[var(--text-dim)]">{total > 0 ? `${((p.value / total) * 100).toFixed(1)}%` : '—'}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
