import React from 'react'
import type { RichChartSpec } from '../../../data/lessons/richLessonTypes'

interface CandleChartProps {
  chart: RichChartSpec
  onPick?: (index: number) => void
  marks?: Record<number, 'good' | 'bad' | 'pick'>
  ariaLabel: string
}

const WIDTH = 640
const PRICE_H = 250
const VOL_H = 70
const PAD = { top: 16, right: 74, bottom: 10, left: 12 }

const toneColor = (tone?: string) => (tone === 'good' ? 'var(--good)' : tone === 'bad' ? 'var(--bad)' : tone === 'warn' ? 'var(--warn)' : 'var(--ink)')

const formatPrice = (value: number) => (Math.abs(value) >= 1000 ? value.toLocaleString('en-US', { maximumFractionDigits: 0 }) : value.toLocaleString('en-US', { maximumFractionDigits: 2 }))

export const CandleChart: React.FC<CandleChartProps> = ({ chart, onPick, marks = {}, ariaLabel }) => {
  const { candles, levels = [], showVolume, volumeAverage, labels = [] } = chart
  const height = PAD.top + PRICE_H + (showVolume ? VOL_H + 14 : 0) + PAD.bottom + (labels.length ? 0 : 0)
  const prices = candles.flatMap((candle) => [candle.h, candle.l]).concat(levels.map((level) => level.price))
  const max = Math.max(...prices)
  const min = Math.min(...prices)
  const span = max - min || 1
  const top = max + span * 0.08
  const bottom = min - span * 0.08
  const innerW = WIDTH - PAD.left - PAD.right
  const slot = innerW / candles.length
  const body = Math.max(4, Math.min(22, slot * 0.6))
  const y = (price: number) => PAD.top + ((top - price) / (top - bottom)) * PRICE_H
  const x = (index: number) => PAD.left + slot * index + slot / 2
  const volMax = Math.max(...candles.map((candle) => candle.v || 0), volumeAverage || 0, 1)
  const volTop = PAD.top + PRICE_H + 14
  const vy = (volume: number) => volTop + VOL_H - (volume / volMax) * VOL_H

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className="h-auto w-full select-none" role="img" aria-label={ariaLabel}>
      {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
        const price = bottom + (top - bottom) * ratio
        return (
          <g key={ratio}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(price)} y2={y(price)} stroke="var(--rule)" strokeDasharray="3 6" />
            <text x={WIDTH - PAD.right + 8} y={y(price) + 4} fontSize="11.5" fill="var(--text-muted)">
              {formatPrice(price)}
            </text>
          </g>
        )
      })}
      {levels.map((level) => {
        const end = level.to !== undefined ? x(level.to) + slot / 2 : WIDTH - PAD.right
        return (
          <g key={level.label + level.price}>
            <line x1={PAD.left} x2={end} y1={y(level.price)} y2={y(level.price)} stroke={toneColor(level.tone)} strokeWidth="2" strokeDasharray="7 5" />
            <rect x={WIDTH - PAD.right + 2} y={y(level.price) - 10} width={PAD.right - 4} height="20" fill={toneColor(level.tone)} />
            <text x={WIDTH - PAD.right / 2} y={y(level.price) + 4} fontSize="11" fontWeight="700" fill="var(--bg)" textAnchor="middle">
              {level.label}
            </text>
          </g>
        )
      })}
      {candles.map((candle, index) => {
        const up = candle.c >= candle.o
        const color = up ? 'var(--good)' : 'var(--bad)'
        const mark = marks[index]
        const yTop = y(Math.max(candle.o, candle.c))
        const yBottom = y(Math.min(candle.o, candle.c))
        return (
          <g key={index} className={onPick ? 'cursor-pointer' : undefined} onClick={onPick ? () => onPick(index) : undefined}>
            {mark && (
              <rect
                x={x(index) - slot / 2 + 1}
                y={PAD.top}
                width={slot - 2}
                height={PRICE_H}

                fill={mark === 'good' ? 'var(--good)' : mark === 'bad' ? 'var(--bad)' : 'var(--ink)'}
                opacity="0.14"
              />
            )}
            {onPick && <rect x={x(index) - slot / 2} y={PAD.top} width={slot} height={PRICE_H} fill="transparent" />}
            <line x1={x(index)} x2={x(index)} y1={y(candle.h)} y2={y(candle.l)} stroke={color} strokeWidth="2" />
            <rect x={x(index) - body / 2} y={yTop} width={body} height={Math.max(2, yBottom - yTop)} rx="2" fill={up ? color : color} fillOpacity={up ? 0.9 : 0.9} />
            {showVolume && candle.v !== undefined && <rect x={x(index) - body / 2} y={vy(candle.v)} width={body} height={volTop + VOL_H - vy(candle.v)} rx="2" fill={color} opacity="0.45" />}
          </g>
        )
      })}
      {showVolume && volumeAverage !== undefined && (
        <g>
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={vy(volumeAverage)} y2={vy(volumeAverage)} stroke="var(--warn)" strokeWidth="2" strokeDasharray="6 4" />
          <text x={WIDTH - PAD.right + 8} y={vy(volumeAverage) + 4} fontSize="11" fontWeight="700" fill="var(--warn)">
            Vol. prom.
          </text>
        </g>
      )}
      {labels.map((label) => (
        <text key={label.index + label.text} x={x(label.index)} y={Math.max(12, y(candles[label.index].h) - 8)} fontSize="12" fontWeight="800" textAnchor="middle" fill="var(--ink)">
          {label.text}
        </text>
      ))}
    </svg>
  )
}
