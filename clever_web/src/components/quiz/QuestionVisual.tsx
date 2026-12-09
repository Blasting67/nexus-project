import React from 'react'

const num = (value: string) => Number.parseFloat(value.replace(/,/g, ''))

const Pill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="note-num inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--surface)] px-3 py-1 text-[13px] font-bold text-[var(--text)]">{children}</span>
)

const PoolVisual: React.FC<{ a: number; aLabel: string; b: number; bLabel: string }> = ({ a, aLabel, b, bLabel }) => (
  <div className="flex items-center justify-center gap-4">
    {[
      [a, aLabel, 'linear-gradient(180deg,#8ea2ff,#5b6ee1)'],
      [b, bLabel, 'linear-gradient(180deg,#6fc3ff,#2775ca)'],
    ].map(([amount, label, color], index) => (
      <React.Fragment key={String(label)}>
        {index === 1 && <i className="fa-solid fa-xmark text-[var(--text-muted)]"></i>}
        <div className="flex items-center gap-2.5">
          <div className="relative h-14 w-10 overflow-hidden rounded-xl border-2 border-[var(--rule)] bg-[var(--paper)]">
            <div className="absolute inset-x-0 bottom-0 h-[72%]" style={{ background: String(color) }}></div>
          </div>
          <div>
            <div className="note-num note-display text-[17px] font-extrabold leading-tight text-[var(--text)]">{Number(amount).toLocaleString('en-US')}</div>
            <div className="text-[12px] font-bold text-[var(--text-muted)]">{String(label)}</div>
          </div>
        </div>
      </React.Fragment>
    ))}
    <span className="ml-1 rounded-full bg-[var(--paper)] px-2.5 py-1 text-[12px] font-bold text-[var(--ink)]">pool</span>
  </div>
)

const LoanVisual: React.FC<{ collateral: number; debt: number; threshold?: number }> = ({ collateral, debt, threshold }) => {
  const max = Math.max(collateral, debt)
  return (
    <div className="mx-auto grid max-w-sm gap-2">
      {[
        ['Colateral', collateral, 'linear-gradient(90deg,#8ea2ff,#5b6ee1)'],
        ['Deuda', debt, 'linear-gradient(90deg,#fda4af,#e11d48)'],
      ].map(([label, value, color]) => (
        <div key={String(label)} className="flex items-center gap-3">
          <span className="w-20 text-right text-[12.5px] font-bold text-[var(--text-muted)]">{String(label)}</span>
          <div className="relative h-5 flex-1 overflow-hidden rounded-full bg-[var(--paper-2)]">
            <div className="h-full rounded-full" style={{ width: `${(Number(value) / max) * 100}%`, background: String(color) }}></div>
            {label === 'Colateral' && threshold !== undefined && (
              <div className="absolute inset-y-0 w-0.5 bg-[var(--text)]" style={{ left: `${(collateral / max) * threshold * 100}%` }} title="Umbral"></div>
            )}
          </div>
          <span className="note-num w-20 text-[13px] font-extrabold text-[var(--text)]">${Number(value).toLocaleString('en-US')}</span>
        </div>
      ))}
      {threshold !== undefined && <div className="text-center text-[12px] text-[var(--text-muted)]">La línea marca el umbral de {Math.round(threshold * 1000) / 10}%</div>}
    </div>
  )
}

const PtVisual: React.FC<{ price: number }> = ({ price }) => (
  <div className="mx-auto max-w-sm">
    <div className="flex h-9 overflow-hidden rounded-xl border-2 border-[var(--rule)] text-[12.5px] font-extrabold">
      <div className="flex items-center justify-center bg-[linear-gradient(180deg,#8ea2ff,#5b6ee1)] text-white" style={{ width: `${price * 100}%` }}>
        PT hoy {price}
      </div>
      <div className="flex min-w-[48px] flex-1 items-center justify-center bg-[var(--paper-2)] text-[var(--text-muted)]">?</div>
    </div>
    <div className="mt-1 flex justify-between text-[12px] text-[var(--text-muted)]">
      <span>hoy</span>
      <span>al vencimiento vale 1</span>
    </div>
  </div>
)

const MoveVisual: React.FC<{ factor: number }> = ({ factor }) => {
  const up = factor >= 1
  const end = up ? 18 : 62
  return (
    <div className="flex items-center justify-center gap-4">
      <svg viewBox="0 0 160 80" className="h-16 w-32" aria-hidden="true">
        <line x1="10" y1="70" x2="150" y2="70" stroke="var(--rule)" />
        <path d={`M14 40 C 50 ${up ? 46 : 34}, 90 ${up ? 30 : 52}, 146 ${end}`} stroke={up ? 'var(--good, #15803d)' : 'var(--bad, #be123c)'} strokeWidth="3" fill="none" />
        <circle cx="14" cy="40" r="4" fill="var(--ink)" />
        <circle cx="146" cy={end} r="4.5" fill={up ? 'var(--good, #15803d)' : 'var(--bad, #be123c)'} />
      </svg>
      <div>
        <div className="note-num note-display text-[22px] font-black leading-none text-[var(--text)]">{factor}x</div>
        <div className="text-[12px] font-bold text-[var(--text-muted)]">{up ? 'el precio sube' : 'el precio baja'}</div>
      </div>
    </div>
  )
}

const detectVisual = (prompt: string): React.ReactNode => {
  const pool = prompt.match(/([\d,]+(?:\.\d+)?)\s+(ETH|TOKA|TOKB|A)\b(?:\s*\/\s*|\s+y\s+)([\d,]+(?:\.\d+)?)\s+(USDC|B)\b/)
  if (pool) return <PoolVisual a={num(pool[1])} aLabel={pool[2]} b={num(pool[3])} bLabel={pool[4]} />

  const collateral = prompt.match(/[Cc]olateral\s+\$([\d,]+)/) || prompt.match(/\$([\d,]+)\s+de colateral/) || prompt.match(/\$([\d,]+)\s+en ETH/)
  const debt = prompt.match(/deuda(?: de)?\s+\$([\d,]+)/) || prompt.match(/\$([\d,]+)\s+de deuda/)
  if (collateral && debt) {
    const threshold = prompt.match(/umbral(?: de)?\s+([\d.]+)%/)
    return <LoanVisual collateral={num(collateral[1])} debt={num(debt[1])} threshold={threshold ? num(threshold[1]) / 100 : undefined} />
  }

  const pt = prompt.match(/PT[^.?]*?(?:cotiza a|a)\s+(0\.\d+)/)
  if (pt) return <PtVisual price={num(pt[1])} />

  const move = prompt.match(/(?:sube|multiplica por|cae a la mitad \(|cae un \d+% \(|se fue a|subida de)\s*(\d+(?:\.\d+)?)x/) || prompt.match(/\((\d+(?:\.\d+)?)x\)/)
  if (move && /impermanente|precio/i.test(prompt)) return <MoveVisual factor={num(move[1])} />

  const apr = prompt.match(/APR de (\d+)% capitalizado/)
  if (apr)
    return (
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Pill>
          <i className="fa-solid fa-percent text-[11px] text-[var(--ink)]"></i>APR {apr[1]}%
        </Pill>
        <i className="fa-solid fa-arrow-right text-[var(--text-muted)]"></i>
        <Pill>
          <i className="fa-solid fa-calendar-day text-[11px] text-[var(--ink)]"></i>365 capitalizaciones
        </Pill>
        <i className="fa-solid fa-arrow-right text-[var(--text-muted)]"></i>
        <Pill>APY ?</Pill>
      </div>
    )
  return null
}

export const QuestionVisual: React.FC<{ prompt: string }> = ({ prompt }) => {
  const visual = detectVisual(prompt)
  if (!visual) return null
  return <div className="mt-5 rounded-2xl border border-dashed border-[var(--rule)] bg-[var(--paper)] p-4">{visual}</div>
}
