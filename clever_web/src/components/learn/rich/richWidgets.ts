import type React from 'react'
import type { RichWidgetId } from '../../../data/lessons/richLessonTypes'
import { FintechCheck } from '../activities/FintechCheck'
import { FintechMap } from '../activities/FintechMap'
import { SalaryFlow } from '../activities/SalaryFlow'
import { IsrLab } from '../labs/IsrLab'
import { CandleLab, HeikinLab, ScaleLab } from '../labs/ChartLabs'
import { BollingerLab, FibLab, MaLab, RsiLab } from '../labs/IndicatorLabs'
import { OrderBookLab, PayoffLab } from '../labs/MarketLabs'
import { CompoundLab, InflationLab } from '../labs/MoneyLabs'

export const RICH_WIDGETS: Partial<Record<RichWidgetId, React.FC<{ onComplete?: () => void }>>> = {
  'salary-flow': SalaryFlow,
  'inflation-lab': InflationLab,
  'compound-lab': CompoundLab,
  'isr-lab': IsrLab,
  'fintech-map': FintechMap,
  'fintech-check': FintechCheck,
  'orderbook-lab': OrderBookLab,
  'option-lab': PayoffLab,
  'candle-lab': CandleLab,
  'scale-lab': ScaleLab,
  'heikin-lab': HeikinLab,
  'ma-lab': MaLab,
  'rsi-lab': RsiLab,
  'bollinger-lab': BollingerLab,
  'fib-lab': FibLab,
}

export const RICH_STYLES = `
.rich-in{animation:rich-in .45s cubic-bezier(.23,1,.32,1) both}
.rich-pop{animation:rich-pop .22s cubic-bezier(.23,1,.32,1) both}
@keyframes rich-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes rich-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.rich-flip-inner{transform-style:preserve-3d;transition:transform .6s cubic-bezier(.23,1,.32,1)}
.rich-flip-inner.is-flipped{transform:rotateY(180deg)}
.rich-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.rich-back{transform:rotateY(180deg)}
.rich-flip:focus-visible{outline:none}
.rich-flip:focus-visible .rich-face{outline:2px solid var(--ink);outline-offset:3px}
.ed-title{font-family:"Fraunces",var(--font-display),Georgia,serif;letter-spacing:-0.02em}
.ed-btn{display:inline-flex;align-items:center;justify-content:center;gap:.55rem;height:2.75rem;padding:0 1.25rem;border-radius:0;font-family:"Archivo","Schibsted Grotesk",system-ui,sans-serif;font-weight:700;font-size:.9375rem;letter-spacing:-.005em;transition:background-color .18s,border-color .18s,color .18s,transform .12s;cursor:pointer}
.ed-btn:active{transform:translate(1px,1px)}
.ed-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.ed-btn-primary{background:var(--text);color:var(--bg);border:1.5px solid var(--text)}
.ed-btn-primary:hover{background:var(--ink);border-color:var(--ink)}
.ed-btn-line{background:var(--surface);color:var(--text);border:1.5px solid var(--text)}
.ed-btn-line:hover{background:var(--paper)}
.lesson-editorial,.lesson-editorial .note-btn,.lesson-editorial .note-card,.lesson-editorial button,.lesson-editorial input{border-radius:0!important}
@media (prefers-reduced-motion:reduce){.rich-in,.rich-pop{animation:none}.rich-flip-inner,.ed-btn{transition:none}}
`
