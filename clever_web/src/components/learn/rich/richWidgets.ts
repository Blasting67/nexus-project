import type React from 'react'
import type { RichWidgetId } from '../../../data/lessons/richLessonTypes'
import { FintechCheck } from '../activities/FintechCheck'
import { FintechMap } from '../activities/FintechMap'
import { SalaryFlow } from '../activities/SalaryFlow'
import { IsrLab } from '../labs/IsrLab'
import { CompoundLab, InflationLab } from '../labs/MoneyLabs'

export const RICH_WIDGETS: Record<RichWidgetId, React.FC<{ onComplete?: () => void }>> = {
  'salary-flow': SalaryFlow,
  'inflation-lab': InflationLab,
  'compound-lab': CompoundLab,
  'isr-lab': IsrLab,
  'fintech-map': FintechMap,
  'fintech-check': FintechCheck,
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
@media (prefers-reduced-motion:reduce){.rich-in,.rich-pop{animation:none}.rich-flip-inner{transition:none}}
`
