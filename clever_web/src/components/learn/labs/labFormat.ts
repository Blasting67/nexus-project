export const LAB_STYLES = `
.lab-root{--good:color-mix(in srgb,#15803d 82%,var(--text));--bad:color-mix(in srgb,#c2410c 30%,#be123c);--warn:color-mix(in srgb,#b45309 85%,var(--text))}
:root:is([data-theme="dark"],[data-theme="terminal"],[data-theme="aurora"],[data-theme="neon"],[data-theme="sunset"],[data-theme="ocean"]) .lab-root{--good:#4ade80;--bad:#fb7185;--warn:#fbbf24}
.lab-math{font-family:"Cambria Math",Cambria,"Fraunces",Georgia,serif;letter-spacing:.005em;font-variant-numeric:tabular-nums lining-nums}
.lab-anim{transition:all .55s cubic-bezier(.23,1,.32,1)}
.lab-line{transition:background-color .25s,color .25s,border-color .25s}
.lab-pop{animation:lab-pop .4s cubic-bezier(.23,1,.32,1) both}
@keyframes lab-pop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.lab-range{-webkit-appearance:none;appearance:none;width:100%;height:4px;border-radius:0;background:var(--paper-2);outline:none}
.lab-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:16px;border-radius:0;background:var(--ink);border:2px solid var(--surface);box-shadow:0 1px 3px rgba(0,0,0,.28);cursor:pointer}
.lab-range::-moz-range-thumb{width:16px;height:16px;border-radius:0;background:var(--ink);border:2px solid var(--surface);cursor:pointer}
.lab-range:focus-visible::-webkit-slider-thumb{outline:2px solid var(--ink);outline-offset:2px}
.sketch-board{position:relative;border:1.5px solid var(--text);background-color:var(--surface);background-image:linear-gradient(to right,color-mix(in srgb,var(--ink) 7%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,var(--ink) 7%,transparent) 1px,transparent 1px);background-size:20px 20px}
.sketch-note{font-family:"Caveat","Fraunces",Georgia,serif;font-size:1.15rem;line-height:1.2}
.math-frac{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 .2em;line-height:1.15}
.math-frac-num{padding:0 .35em .18em}
.math-frac-bar{width:100%;height:2px;background:currentColor}
.math-frac-den{padding:.22em .35em 0}
@media (prefers-reduced-motion:reduce){.lab-anim,.lab-line{transition:none}.lab-pop{animation:none}}
`

export const fmt = (value: number, digits = 2) => (Number.isFinite(value) ? value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : '—')

export const fmtInt = (value: number) => (Number.isFinite(value) ? Math.round(value).toLocaleString('en-US') : '—')

export const pct = (value: number, digits = 2) => `${value >= 0 ? '' : '−'}${fmt(Math.abs(value) * 100, digits)}%`
