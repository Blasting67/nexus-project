import React, { useMemo, useState } from 'react'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer, Tank } from './LabKit'
import { fmt, fmtInt, pct } from './labFormat'
import type { LabStep } from './LabKit'

const ETH_COLOR = 'linear-gradient(180deg,#8ea2ff,#5b6ee1)'
const USDC_COLOR = 'linear-gradient(180deg,#6fc3ff,#2775ca)'

interface SwapResult {
  k: number
  net: number
  x1: number
  y1: number
  received: number
  newPrice: number
  paidPrice: number
  impact: number
}

const swap = (x: number, y: number, spend: number, fee: number): SwapResult => {
  const k = x * y
  const net = spend * (1 - fee)
  const x1 = k / (y + net)
  const received = x - x1
  const y1 = y + spend
  const newPrice = y1 / x1
  const paidPrice = spend / received
  return { k, net, x1, y1, received, newPrice, paidPrice, impact: paidPrice / (y / x) - 1 }
}

interface CurveProps {
  x0: number
  y0: number
  x1?: number
  y1?: number
  showK?: boolean
  showMove?: boolean
}

const W = 440
const H = 250
const PAD = { l: 52, r: 16, t: 16, b: 38 }

const CurveChart: React.FC<CurveProps> = ({ x0, y0, x1, y1, showK = true, showMove = false }) => {
  const k = x0 * y0
  const xMax = x0 * 1.7
  const xMin = x0 * 0.3
  const yMax = y0 * 3
  const sx = (value: number) => PAD.l + ((value - 0) / xMax) * (W - PAD.l - PAD.r)
  const sy = (value: number) => H - PAD.b - (Math.min(value, yMax) / yMax) * (H - PAD.t - PAD.b)
  let path = ''
  for (let i = 0; i <= 80; i++) {
    const xv = xMin + ((xMax - xMin) * i) / 80
    path += `${i ? 'L' : 'M'}${sx(xv).toFixed(1)} ${sy(k / xv).toFixed(1)}`
  }
  const ax = sx(x0)
  const ay = sy(y0)
  const bx = x1 !== undefined ? sx(x1) : ax
  const by = y1 !== undefined ? sy(y1) : ay
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto max-h-[300px] w-full" role="img" aria-label="Curva del producto constante">
      <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="var(--rule)" strokeWidth="1.5" />
      <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={H - PAD.b} stroke="var(--rule)" strokeWidth="1.5" />
      <text x={W - PAD.r} y={H - 10} textAnchor="end" fontSize="12" fill="var(--text-muted)">
        x = ETH en el pool
      </text>
      <text x={14} y={PAD.t + 4} fontSize="12" fill="var(--text-muted)" transform={`rotate(-90 14 ${PAD.t + 4})`} textAnchor="end">
        y = USDC en el pool
      </text>
      <path d={path} fill="none" stroke="var(--ink)" strokeWidth="2.5" opacity={showK ? 1 : 0.35} className="lab-anim" />
      {showK && (
        <text x={W - PAD.r - 4} y={PAD.t + 14} textAnchor="end" fontSize="12.5" fontWeight="700" fill="var(--ink)">
          x × y = k
        </text>
      )}
      <line x1={ax} y1={ay} x2={ax} y2={H - PAD.b} stroke="var(--ink)" strokeDasharray="3 4" opacity="0.4" />
      <line x1={PAD.l} y1={ay} x2={ax} y2={ay} stroke="var(--ink)" strokeDasharray="3 4" opacity="0.4" />
      {showMove && (
        <>
          <line x1={ax} y1={ay} x2={bx} y2={by} stroke="var(--warn)" strokeWidth="2" strokeDasharray="5 4" className="lab-anim" />
          <g className="lab-anim" style={{ transform: `translate(${bx}px, ${by}px)` }}>
            <circle r="9" fill="var(--warn)" opacity="0.2" />
            <circle r="5.5" fill="var(--warn)" />
            <text x="-12" y="-10" textAnchor="end" fontSize="12" fontWeight="700" fill="var(--warn)">
              después
            </text>
          </g>
        </>
      )}
      <g style={{ transform: `translate(${ax}px, ${ay}px)` }}>
        <circle r="9" fill="var(--ink)" opacity="0.18" />
        <circle r="5.5" fill="var(--ink)" />
        <text x="10" y="20" fontSize="12" fontWeight="700" fill="var(--ink)">
          antes
        </text>
      </g>
    </svg>
  )
}

interface SwapState {
  phase: number
  r: SwapResult
}

const SWAP_CODE = ['k = x × y', 'Δy neto = Δy × (1 − comisión)', "x' = k ÷ (y + Δy neto)", "recibes = x − x'", "precio nuevo = (y + Δy) ÷ x'", 'impacto = precio pagado ÷ precio inicial − 1']

const SwapVisual: React.FC<{ x: number; y: number; spend: number; state: SwapState }> = ({ x, y, spend, state }) => {
  const { phase, r } = state
  const after = phase >= 2
  const ethNow = after ? r.x1 : x
  const usdcNow = phase >= 1 ? y + spend : y
  return (
    <div className="grid items-center gap-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex justify-center gap-5">
        <Tank label="ETH" amount={fmt(ethNow)} level={ethNow / (x * 1.4)} color={ETH_COLOR} delta={phase >= 3 ? `−${fmt(r.received)}` : undefined} deltaTone="bad" />
        <Tank label="USDC" amount={fmtInt(usdcNow)} level={usdcNow / (y * 1.4)} color={USDC_COLOR} delta={phase >= 1 ? `+${fmtInt(spend)}` : undefined} deltaTone="good" />
      </div>
      <div className="min-w-0">
        <CurveChart x0={x} y0={y} x1={after ? r.x1 : undefined} y1={after ? r.k / r.x1 : undefined} showMove={after} />
        <div className="mt-2 flex flex-wrap gap-2 text-[13px]">
          <span className="rounded-full bg-[var(--paper)] px-3 py-1 font-semibold text-[var(--text)]">k = {fmtInt(r.k)}</span>
          <span className="rounded-full bg-[var(--paper)] px-3 py-1 font-semibold text-[var(--text)]">precio inicial {fmt(y / x)} USDC</span>
          {phase >= 4 && (
            <span className="lab-pop rounded-full bg-[color-mix(in_srgb,var(--warn)_15%,var(--surface))] px-3 py-1 font-bold text-[var(--warn)]">precio nuevo {fmt(r.newPrice)} USDC</span>
          )}
        </div>
      </div>
    </div>
  )
}

const buildSwapSteps = (x: number, y: number, spend: number, fee: number): LabStep<SwapState>[] => {
  const r = swap(x, y, spend, fee)
  return [
    {
      title: 'El pool guarda dos reservas',
      text: `Hay ${fmt(x, 0)} ETH y ${fmtInt(y)} USDC. Su producto es la constante k = ${fmtInt(r.k)}, y el precio es y ÷ x = ${fmt(y / x)} USDC por ETH.`,
      line: 0,
      state: { phase: 0, r },
    },
    {
      title: 'Entran tus USDC',
      text: `Pagas ${fmtInt(spend)} USDC. El pool se queda con la comisión de ${fmt(fee * 100, 1)}%, así que para la fórmula cuentan ${fmt(r.net)} USDC.`,
      line: 1,
      state: { phase: 1, r },
    },
    {
      title: 'La curva decide cuánto ETH queda',
      text: `Para mantener k, el ETH del pool debe bajar a k ÷ (y + Δy neto) = ${fmt(r.x1)} ETH. El punto se desliza sobre la curva.`,
      line: 2,
      state: { phase: 2, r },
    },
    {
      title: 'Recibes la diferencia',
      text: `Sales con ${fmt(x, 0)} − ${fmt(r.x1)} = ${fmt(r.received, 4)} ETH. No es ${fmt(spend / (y / x), 4)}, porque cada ETH comprado encarece al siguiente.`,
      line: 3,
      state: { phase: 3, r },
    },
    {
      title: 'El precio dentro del pool sube',
      text: `Ahora hay menos ETH y más USDC: el nuevo precio es ${fmt(r.newPrice)} USDC. Los arbitrajistas lo regresarán al precio del mercado.`,
      line: 4,
      state: { phase: 4, r },
    },
    {
      title: 'Mide el impacto de tu compra',
      text: `Pagaste en promedio ${fmt(r.paidPrice)} USDC por ETH: un impacto de ${pct(r.impact)} frente al precio inicial. Un pool con más liquidez reduce este impacto.`,
      line: 5,
      state: { phase: 5, r },
    },
  ]
}

export const AmmSwapLab: React.FC = () => {
  const [spend, setSpend] = useState(20000)
  const [poolEth, setPoolEth] = useState(100)
  const [withFee, setWithFee] = useState(true)
  const price = 2000
  const poolUsdc = poolEth * price
  const fee = withFee ? 0.003 : 0
  const steps = useMemo(() => buildSwapSteps(100, 200000, 20000, 0.003), [])
  const live = swap(poolEth, poolUsdc, spend, fee)
  const solved = live.received >= 5 && live.impact < 0.02

  return (
    <LabShell
      icon="fa-solid fa-arrow-right-arrow-left"
      title="Laboratorio: un intercambio dentro de x × y = k"
      text="Mira cómo un AMM calcula el precio sin libro de órdenes. Reproduce el paso a paso y después cambia el tamaño del pool y de tu compra."
      steps={<StepPlayer steps={steps} code={SWAP_CODE} render={(state) => <SwapVisual x={100} y={200000} spend={20000} state={state} />} />}
      free={
        <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
              <CurveChart x0={poolEth} y0={poolUsdc} x1={live.x1} y1={live.k / live.x1} showMove />
            </div>
            <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
              <LabStat label="Recibes" value={`${fmt(live.received, 3)} ETH`} />
              <LabStat label="Precio promedio" value={fmt(live.paidPrice)} sub="USDC por ETH" />
              <LabStat label="Precio nuevo" value={fmt(live.newPrice)} sub="dentro del pool" />
              <LabStat label="Impacto" value={pct(live.impact)} tone={live.impact < 0.02 ? 'good' : live.impact < 0.08 ? 'warn' : 'bad'} />
            </div>
          </div>
          <div className="grid content-start gap-5 @xl:grid-cols-2 @4xl:grid-cols-1">
            <LabSlider label="Tu compra" value={spend} min={1000} max={150000} step={1000} onChange={setSpend} display={`${fmtInt(spend)} USDC`} />
            <LabSlider
              label="Liquidez del pool"
              value={poolEth}
              min={20}
              max={1000}
              step={10}
              onChange={setPoolEth}
              display={`${fmtInt(poolEth)} ETH`}
              hint={`${fmtInt(poolUsdc)} USDC del otro lado, precio inicial 2,000`}
            />
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--rule)] px-4 py-3">
              <span className="text-[14px] font-semibold text-[var(--text)]">Cobrar comisión de 0.3%</span>
              <input type="checkbox" checked={withFee} onChange={(event) => setWithFee(event.target.checked)} className="h-5 w-5 accent-[var(--ink)]" />
            </label>
            <LabChallenge
              title="Compra grande, impacto pequeño"
              text="Consigue al menos 5 ETH pagando un impacto menor a 2%. Pista: no todo depende de tu compra."
              solved={solved}
              successText="Lo lograste: con más liquidez, la misma compra mueve menos el precio. Por eso las ballenas buscan pools profundos o agregadores."
            />
          </div>
        </div>
      }
    />
  )
}

const ilOf = (r: number) => (2 * Math.sqrt(r)) / (1 + r) - 1

interface IlState {
  phase: number
}

const IL_CODE = [
  'depósito = 50% ETH + 50% USDC',
  'precio nuevo = precio × r',
  'ETH en pool = ETH ÷ √r · USDC × √r',
  'valor en pool = V × √r',
  'valor en hold = V × (1 + r) ÷ 2',
  'IL = 2√r ÷ (1 + r) − 1',
  'resultado = pool + comisiones − hold',
]

const ValueBars: React.FC<{ deposit: number; r: number; fees: number; phase: number; p0: number }> = ({ deposit, r, fees, phase, p0 }) => {
  const eth0 = deposit / 2 / p0
  const usdc0 = deposit / 2
  const p1 = phase >= 1 ? p0 * r : p0
  const moved = phase >= 2
  const ethPool = moved ? eth0 / Math.sqrt(r) : eth0
  const usdcPool = moved ? usdc0 * Math.sqrt(r) : usdc0
  const pool = ethPool * p1 + usdcPool
  const hold = eth0 * p1 + usdc0
  const max = Math.max(pool + fees, hold, deposit) * 1.1
  const bar = (eth: number, usdc: number, label: string, extra = 0, highlight = false) => (
    <div className="flex flex-col items-center gap-2">
      <div className={`relative flex h-44 w-24 flex-col justify-end overflow-hidden rounded-2xl border-2 bg-[var(--paper)] ${highlight ? 'border-[var(--ink)]' : 'border-[var(--rule)]'}`}>
        {extra > 0 && <div className="lab-anim w-full bg-[var(--good)] opacity-80" style={{ height: `${(extra / max) * 100}%` }} title="Comisiones"></div>}
        <div className="lab-anim w-full" style={{ height: `${((eth * p1) / max) * 100}%`, background: ETH_COLOR }}></div>
        <div className="lab-anim w-full" style={{ height: `${(usdc / max) * 100}%`, background: USDC_COLOR }}></div>
      </div>
      <div className="text-center">
        <div className="note-num note-display text-[16px] font-extrabold text-[var(--text)]">${fmtInt(eth * p1 + usdc + extra)}</div>
        <div className="text-[12.5px] font-semibold text-[var(--text-muted)]">{label}</div>
        <div className="text-[11.5px] text-[var(--text-muted)]">
          {fmt(eth, 3)} ETH · {fmtInt(usdc)} USDC
        </div>
      </div>
    </div>
  )
  return (
    <div className="flex flex-wrap items-end justify-center gap-8">
      {bar(ethPool, usdcPool, 'En el pool', phase >= 6 ? fees : 0, phase === 3 || phase >= 5)}
      {phase >= 4 ? (
        bar(eth0, usdc0, 'Si solo guardabas (hold)', 0, phase >= 4)
      ) : (
        <div className="flex h-44 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-[var(--rule)] text-center text-[12px] text-[var(--text-muted)]">hold</div>
      )}
      <div className="flex flex-col gap-2 text-[12.5px] text-[var(--text-muted)]">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded" style={{ background: ETH_COLOR }}></span>ETH
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded" style={{ background: USDC_COLOR }}></span>USDC
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-[var(--good)]"></span>Comisiones
        </span>
        <span className="note-num mt-1 font-semibold text-[var(--text)]">ETH: ${fmtInt(p1)}</span>
      </div>
    </div>
  )
}

const IlCurve: React.FC<{ r: number }> = ({ r }) => {
  const w = 440
  const h = 200
  const pad = { l: 46, r: 14, t: 14, b: 32 }
  const lx = (value: number) => pad.l + ((Math.log10(value) + 1) / 2) * (w - pad.l - pad.r)
  const ly = (value: number) => pad.t + (-value / 0.45) * (h - pad.t - pad.b)
  let d = ''
  for (let i = 0; i <= 120; i++) {
    const rv = Math.pow(10, -1 + (2 * i) / 120)
    d += `${i ? 'L' : 'M'}${lx(rv).toFixed(1)} ${ly(ilOf(rv)).toFixed(1)}`
  }
  const marks = [0.1, 0.25, 0.5, 1, 2, 4, 10]
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto h-auto max-h-[280px] w-full" role="img" aria-label="Curva de pérdida impermanente">
      {[0, -0.1, -0.2, -0.3, -0.4].map((value) => (
        <g key={value}>
          <line x1={pad.l} x2={w - pad.r} y1={ly(value)} y2={ly(value)} stroke="var(--rule)" strokeDasharray={value ? '2 4' : undefined} />
          <text x={pad.l - 6} y={ly(value) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
            {value ? `${Math.round(value * 100)}%` : '0%'}
          </text>
        </g>
      ))}
      {marks.map((value) => (
        <text key={value} x={lx(value)} y={h - 12} textAnchor="middle" fontSize="11" fill="var(--text-muted)">
          {value}x
        </text>
      ))}
      <path d={d} fill="none" stroke="var(--ink)" strokeWidth="2.5" />
      <g className="lab-anim" style={{ transform: `translate(${lx(r)}px, ${ly(ilOf(r))}px)` }}>
        <circle r="10" fill="var(--bad)" opacity="0.2" />
        <circle r="5.5" fill="var(--bad)" />
      </g>
      <line x1={lx(r)} x2={lx(r)} y1={ly(0)} y2={ly(ilOf(r))} stroke="var(--bad)" strokeDasharray="3 3" className="lab-anim" />
    </svg>
  )
}

const buildIlSteps = (deposit: number, r: number, fees: number): LabStep<IlState>[] => {
  const pool = deposit * Math.sqrt(r)
  const hold = (deposit * (1 + r)) / 2
  return [
    {
      title: 'Depositas mitad y mitad',
      text: `Aportas $${fmtInt(deposit)}: ${fmt(deposit / 2 / 2000, 2)} ETH (a $2,000) y ${fmtInt(deposit / 2)} USDC. Recibes tokens LP como comprobante.`,
      line: 0,
      state: { phase: 0 },
    },
    { title: `El ETH se multiplica por ${r}`, text: `Afuera del pool, el ETH pasa de $2,000 a $${fmtInt(2000 * r)}. Por un momento el pool sigue con el precio viejo.`, line: 1, state: { phase: 1 } },
    {
      title: 'Los arbitrajistas rebalancean',
      text: `Compran el ETH barato del pool hasta igualar precios. Te quedan menos ETH (${fmt(deposit / 4000 / Math.sqrt(r), 3)}) y más USDC (${fmtInt((deposit / 2) * Math.sqrt(r))}).`,
      line: 2,
      state: { phase: 2 },
    },
    { title: 'Tu posición en el pool', text: `El valor queda en V × √r = $${fmtInt(pool)}. Subió, pero falta compararlo con no haber hecho nada.`, line: 3, state: { phase: 3 } },
    { title: 'Lo que tendrías en hold', text: `Si hubieras guardado tus activos tendrías $${fmtInt(hold)}: tu ETH completo ya vale ${r} veces más.`, line: 4, state: { phase: 4 } },
    { title: 'La pérdida impermanente', text: `La diferencia es ${pct(ilOf(r))}. Se llama impermanente porque desaparece si el precio regresa antes de retirar.`, line: 5, state: { phase: 5 } },
    {
      title: '¿Las comisiones la compensan?',
      text: `Con $${fmtInt(fees)} en comisiones terminas en $${fmtInt(pool + fees)}, ${pool + fees >= hold ? 'por encima' : 'por debajo'} del hold por $${fmtInt(Math.abs(pool + fees - hold))}.`,
      line: 6,
      state: { phase: 6 },
    },
  ]
}

export const ImpermanentLossLab: React.FC = () => {
  const [slider, setSlider] = useState(30)
  const [feePct, setFeePct] = useState(3)
  const deposit = 10000
  const r = Math.round(Math.pow(10, slider / 100) * 100) / 100
  const fees = (deposit * feePct) / 100
  const steps = useMemo(() => buildIlSteps(deposit, 2, 150), [])
  const il = ilOf(r)
  const pool = deposit * Math.sqrt(r)
  const hold = (deposit * (1 + r)) / 2
  const net = pool + fees - hold
  const solved = r < 1 && Math.abs(il - ilOf(2)) < 0.004

  return (
    <LabShell
      icon="fa-solid fa-scale-unbalanced"
      title="Laboratorio: pérdida impermanente"
      text="Compara aportar liquidez contra solo guardar tus activos. Mueve el precio hacia arriba o hacia abajo y observa la curva."
      steps={<StepPlayer steps={steps} code={IL_CODE} render={(state) => <ValueBars deposit={deposit} r={2} fees={150} phase={state.phase} p0={2000} />} />}
      free={
        <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            <div className="rounded-[18px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
              <IlCurve r={r} />
            </div>
            <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
              <LabStat label="Pérdida impermanente" value={pct(il)} tone={il > -0.02 ? 'good' : il > -0.1 ? 'warn' : 'bad'} />
              <LabStat label="En el pool" value={`$${fmtInt(pool)}`} />
              <LabStat label="En hold" value={`$${fmtInt(hold)}`} />
              <LabStat label="Con comisiones" value={`${net >= 0 ? '+' : '−'}$${fmtInt(Math.abs(net))}`} tone={net >= 0 ? 'good' : 'bad'} sub="frente al hold" />
            </div>
          </div>
          <div className="grid content-start gap-5 @xl:grid-cols-2 @4xl:grid-cols-1">
            <LabSlider label="Cambio de precio del ETH" value={slider} min={-100} max={100} onChange={setSlider} display={`${fmt(r, 2)}x`} hint="Izquierda: el precio cae. Derecha: el precio sube." />
            <LabSlider label="Comisiones cobradas" value={feePct} min={0} max={30} onChange={setFeePct} display={`${feePct}% · $${fmtInt(fees)}`} hint="Sobre un depósito de $10,000" />
            <LabChallenge
              title="La pérdida no tiene dirección"
              text="Con 2x la pérdida es de −5.7%. Encuentra una caída de precio que produzca la misma pérdida."
              solved={solved}
              successText="Exacto: caer a 0.5x duele igual que subir a 2x. Importa cuánto divergen los precios, no hacia dónde."
            />
          </div>
        </div>
      }
    />
  )
}
