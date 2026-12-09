export const LAB_STYLES = `
.lab-root{--good:color-mix(in srgb,#15803d 82%,var(--text));--bad:color-mix(in srgb,#c2410c 30%,#be123c);--warn:color-mix(in srgb,#b45309 85%,var(--text))}
:root:is([data-theme="dark"],[data-theme="terminal"],[data-theme="aurora"],[data-theme="neon"],[data-theme="sunset"],[data-theme="ocean"]) .lab-root{--good:#4ade80;--bad:#fb7185;--warn:#fbbf24}
.lab-math{font-family:"Cambria Math",Cambria,Georgia,"Times New Roman",serif;letter-spacing:.005em}
.lab-anim{transition:all .55s cubic-bezier(.23,1,.32,1)}
.lab-line{transition:background-color .25s,color .25s,border-color .25s}
.lab-pop{animation:lab-pop .5s cubic-bezier(.23,1,.32,1) both}
@keyframes lab-pop{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:none}}
.lab-range{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:999px;background:var(--paper-2);outline:none}
.lab-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:22px;height:22px;border-radius:999px;background:var(--ink);border:3px solid var(--surface);box-shadow:0 1px 4px rgba(0,0,0,.25);cursor:pointer}
.lab-range::-moz-range-thumb{width:18px;height:18px;border-radius:999px;background:var(--ink);border:3px solid var(--surface);cursor:pointer}
.lab-range:focus-visible::-webkit-slider-thumb{outline:2px solid var(--ink);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.lab-anim,.lab-line{transition:none}.lab-pop{animation:none}}
`

export const fmt = (value: number, digits = 2) => (Number.isFinite(value) ? value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : '—')

export const fmtInt = (value: number) => (Number.isFinite(value) ? Math.round(value).toLocaleString('en-US') : '—')

export const pct = (value: number, digits = 2) => `${value >= 0 ? '' : '−'}${fmt(Math.abs(value) * 100, digits)}%`
