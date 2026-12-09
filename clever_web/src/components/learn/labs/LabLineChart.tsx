import React from 'react'
import { fmtInt } from './labFormat'

export interface LabSeries {
  label: string
  color: string
  values: number[]
  dashed?: boolean
}

interface LabLineChartProps {
  series: LabSeries[]
  baseline?: { value: number; label: string }
  xLabel: string
  ariaLabel: string
}

const WIDTH = 640
const HEIGHT = 260
const PAD = { top: 18, right: 20, bottom: 34, left: 64 }

const niceCeil = (value: number) => {
  if (value <= 0) return 1
  const power = Math.pow(10, Math.floor(Math.log10(value)))
  const unit = value / power
  const step = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10
  return step * power
}

export const LabLineChart: React.FC<LabLineChartProps> = ({ series, baseline, xLabel, ariaLabel }) => {
  const points = Math.max(...series.map((item) => item.values.length), 2)
  const all = series.flatMap((item) => item.values).concat(baseline ? [baseline.value] : [])
  const max = niceCeil(Math.max(...all) * 1.05)
  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const x = (index: number) => PAD.left + (index / (points - 1)) * innerW
  const y = (value: number) => PAD.top + innerH - (Math.max(0, value) / max) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * max)
  const xTicks = Array.from(new Set([0, Math.round((points - 1) / 2), points - 1]))

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--rule)" strokeDasharray="3 5" />
            <text x={PAD.left - 10} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="var(--text-muted)">
              ${fmtInt(tick)}
            </text>
          </g>
        ))}
        {xTicks.map((tick) => (
          <text key={tick} x={x(tick)} y={HEIGHT - 10} textAnchor="middle" fontSize="12" fill="var(--text-muted)">
            {tick === 0 ? 'Hoy' : `${xLabel} ${tick}`}
          </text>
        ))}
        {baseline && (
          <g>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(baseline.value)} y2={y(baseline.value)} stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="6 5" />
            <text x={WIDTH - PAD.right} y={y(baseline.value) - 6} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--text-muted)">
              {baseline.label}
            </text>
          </g>
        )}
        {series.map((item) => {
          const path = item.values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')
          const last = item.values.length - 1
          return (
            <g key={item.label}>
              <path d={path} fill="none" stroke={item.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={item.dashed ? '8 6' : undefined} className="lab-anim" />
              <circle cx={x(last)} cy={y(item.values[last])} r="5" fill={item.color} />
            </g>
          )
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] font-semibold text-[var(--text)]">
        {series.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-2">
            <span className="h-[3px] w-5 rounded-full" style={{ background: item.color }}></span>
            {item.label}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
