import React, { useState } from 'react'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer, type LabStep } from './LabKit'
import { fmt, fmtInt } from './labFormat'

interface Level {
  price: number
  size: number
}

interface Book {
  id: 'alta' | 'baja'
  label: string
  unit: string
  currency: string
  asks: Level[]
  bids: Level[]
  maxQty: number
}

const BOOKS: Book[] = [
  {
    id: 'alta',
    label: 'BTC/USD · alta liquidez',
    unit: 'BTC',
    currency: 'USD',
    asks: [
      { price: 60000, size: 1 },
      { price: 60100, size: 2 },
      { price: 60300, size: 2 },
      { price: 60550, size: 3 },
      { price: 60800, size: 4 },
    ],
    bids: [
      { price: 59990, size: 2 },
      { price: 59900, size: 3 },
      { price: 59750, size: 4 },
      { price: 59500, size: 5 },
    ],
    maxQty: 10,
  },
  {
    id: 'baja',
    label: 'Token X/MXN · baja liquidez',
    unit: 'tokens',
    currency: 'MXN',
    asks: [
      { price: 1000, size: 2 },
      { price: 1030, size: 3 },
      { price: 1080, size: 4 },
      { price: 1150, size: 6 },
    ],
    bids: [
      { price: 950, size: 2 },
      { price: 930, size: 3 },
      { price: 900, size: 5 },
      { price: 860, size: 6 },
    ],
    maxQty: 10,
  },
]

interface Fill {
  price: number
  qty: number
}

const fillMarket = (asks: Level[], qty: number) => {
  const fills: Fill[] = []
  let left = qty
  for (const level of asks) {
    if (left <= 0) break
    const take = Math.min(left, level.size)
    fills.push({ price: level.price, qty: take })
    left -= take
  }
  const total = fills.reduce((sum, fill) => sum + fill.price * fill.qty, 0)
  const filled = qty - left
  const average = filled ? total / filled : 0
  return { fills, total, average, slippage: average - asks[0].price, filled }
}

const OrderBookView: React.FC<{ book: Book; fills: Fill[]; limitPrice?: number; qty?: number }> = ({ book, fills, limitPrice, qty }) => {
  const asks = [...book.asks].reverse()
  const spread = book.asks[0].price - book.bids[0].price
  const filledAt = (price: number) => fills.find((fill) => fill.price === price)?.qty || 0
  const maxSize = Math.max(...book.asks.map((level) => level.size), ...book.bids.map((level) => level.size))
  return (
    <div className="border border-[var(--rule)] bg-[var(--surface)] p-3">
      <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-3 px-2 text-[11.5px] font-bold text-[var(--text-muted)]">
        <span>Precio ({book.currency})</span>
        <span>Cantidad</span>
        <span className="w-[72px] text-right">Tomado</span>
      </div>
      <div className="space-y-1">
        {asks.map((level) => {
          const taken = filledAt(level.price)
          return (
            <div key={level.price} className={`lab-anim relative grid grid-cols-[1fr_auto_auto] items-center gap-3 overflow-hidden px-2 py-1.5 ${taken ? 'ring-2 ring-[var(--bad)]' : ''}`}>
              <span className="absolute inset-y-0 right-0 bg-[color-mix(in_srgb,var(--bad)_14%,transparent)]" style={{ width: `${(level.size / maxSize) * 100}%` }}></span>
              <span className="note-num relative font-bold text-[var(--bad)]">${fmtInt(level.price)}</span>
              <span className="note-num relative text-[var(--text)]">
                {level.size} {book.unit}
              </span>
              <span className="note-num relative w-[72px] text-right font-bold text-[var(--bad)]">{taken ? `−${taken}` : ''}</span>
            </div>
          )
        })}
      </div>
      <div className="my-2 flex items-center justify-center gap-2 border border-dashed border-[var(--rule)] py-1.5 text-[13px] font-semibold text-[var(--text)]">
        Spread: <span className="note-num font-bold text-[var(--ink)]">${fmtInt(spread)}</span>
        <span className="text-[var(--text-muted)]">({fmt((spread / book.asks[0].price) * 100, 3)}%)</span>
      </div>
      <div className="space-y-1">
        {limitPrice !== undefined && (
          <div className="lab-pop grid grid-cols-[1fr_auto_auto] items-center gap-3 border-2 border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_8%,var(--surface))] px-2 py-1.5">
            <span className="note-num font-bold text-[var(--ink)]">${fmtInt(limitPrice)}</span>
            <span className="note-num text-[var(--text)]">
              {qty} {book.unit}
            </span>
            <span className="w-[72px] text-right text-[11.5px] font-bold text-[var(--ink)]">Tu orden</span>
          </div>
        )}
        {book.bids.map((level) => (
          <div key={level.price} className="relative grid grid-cols-[1fr_auto_auto] items-center gap-3 overflow-hidden px-2 py-1.5">
            <span className="absolute inset-y-0 right-0 bg-[color-mix(in_srgb,var(--good)_14%,transparent)]" style={{ width: `${(level.size / maxSize) * 100}%` }}></span>
            <span className="note-num relative font-bold text-[var(--good)]">${fmtInt(level.price)}</span>
            <span className="note-num relative text-[var(--text)]">
              {level.size} {book.unit}
            </span>
            <span className="w-[72px]"></span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between px-2 text-[11.5px] font-semibold text-[var(--text-muted)]">
        <span>
          <i className="fa-solid fa-arrow-up mr-1 text-[var(--bad)]"></i>Ask: venden
        </span>
        <span>
          <i className="fa-solid fa-arrow-down mr-1 text-[var(--good)]"></i>Bid: compran
        </span>
      </div>
    </div>
  )
}

interface BookStepState {
  fills: Fill[]
}

const SLIP_STEPS: LabStep<BookStepState>[] = [
  { title: 'Quieres comprar 5 BTC a mercado', text: 'En pantalla ves $60,000. Pero en ese precio solo hay 1 BTC a la venta. Veamos cómo se llena tu orden.', line: 0, state: { fills: [] } },
  { title: 'Nivel 1: el mejor precio', text: 'El motor toma el único BTC disponible a $60,000. Te faltan 4 BTC.', line: 1, state: { fills: [{ price: 60000, qty: 1 }] } },
  {
    title: 'Nivel 2: un poco más caro',
    text: 'Toma 2 BTC a $60,100 ($120,200). Te faltan 2 BTC.',
    line: 2,
    state: {
      fills: [
        { price: 60000, qty: 1 },
        { price: 60100, qty: 2 },
      ],
    },
  },
  {
    title: 'Nivel 3: más caro todavía',
    text: 'Toma los últimos 2 BTC a $60,300 ($120,600). Tu orden ya está completa.',
    line: 3,
    state: {
      fills: [
        { price: 60000, qty: 1 },
        { price: 60100, qty: 2 },
        { price: 60300, qty: 2 },
      ],
    },
  },
  {
    title: 'Tu precio real y el deslizamiento',
    text: 'Pagaste $300,800 por 5 BTC: en promedio $60,160 cada uno. Son $160 más por BTC ($800 en total) que el precio que viste. Eso es el slippage.',
    line: 5,
    state: {
      fills: [
        { price: 60000, qty: 1 },
        { price: 60100, qty: 2 },
        { price: 60300, qty: 2 },
      ],
    },
  },
]

const SLIP_CODE = [
  'Orden: comprar 5 BTC a mercado',
  'Nivel 1: 1 BTC × $60,000 = $60,000',
  'Nivel 2: 2 BTC × $60,100 = $120,200',
  'Nivel 3: 2 BTC × $60,300 = $120,600',
  'Total = $60,000 + $120,200 + $120,600 = $300,800',
  'Promedio = $300,800 ÷ 5 = $60,160  ·  slippage = $160 por BTC',
]

export const OrderBookLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [bookId, setBookId] = useState<Book['id']>('alta')
  const [type, setType] = useState<'market' | 'limit'>('market')
  const [qty, setQtyValue] = useState(1)
  const [goals, setGoals] = useState({ slip: false, limit: false })
  const book = BOOKS.find((item) => item.id === bookId) || BOOKS[0]
  const result = fillMarket(book.asks, qty)
  const limitPrice = book.bids[0].price + (book.asks[0].price - book.bids[0].price) / 2
  const isMxn = book.currency === 'MXN'

  const evaluate = (next: { bookId: Book['id']; type: 'market' | 'limit'; qty: number }) => {
    const slip = goals.slip || (next.bookId === 'baja' && next.type === 'market' && next.qty >= 5)
    const limit = goals.limit || (slip && next.type === 'limit')
    if (slip === goals.slip && limit === goals.limit) return
    setGoals({ slip, limit })
    if (slip && limit) onComplete?.()
  }
  const changeBook = (value: Book['id']) => {
    setBookId(value)
    evaluate({ bookId: value, type, qty })
  }
  const changeType = (value: 'market' | 'limit') => {
    setType(value)
    evaluate({ bookId, type: value, qty })
  }
  const setQty = (value: number) => {
    setQtyValue(value)
    evaluate({ bookId, type, qty: value })
  }

  return (
    <LabShell
      icon="fa-solid fa-book-open"
      title="Simulador de libro de órdenes"
      text="Mira cómo una orden a mercado se come los niveles del libro. Después cambia el tamaño, la liquidez y el tipo de orden."
      steps={<StepPlayer steps={SLIP_STEPS} code={SLIP_CODE} codeTitle="Cómo se llena tu orden" render={(state) => <OrderBookView book={BOOKS[0]} fills={state.fills} />} />}
      free={
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Libro">
            {BOOKS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={bookId === item.id}
                onClick={() => changeBook(item.id)}
                className={` border-[1.5px] px-4 py-2 text-[14px] font-bold transition-colors ${bookId === item.id ? 'border-[var(--ink)] bg-[var(--text)] text-[var(--bg)]' : 'border-[var(--rule)] text-[var(--text)] hover:border-[var(--ink)]'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <OrderBookView book={book} fills={type === 'market' ? result.fills : []} limitPrice={type === 'limit' ? limitPrice : undefined} qty={qty} />
            <div className="space-y-4">
              <div className="flex overflow-hidden border border-[var(--rule)]" role="group" aria-label="Tipo de orden">
                {(
                  [
                    ['market', 'Market (Taker)'],
                    ['limit', 'Limit (Maker)'],
                  ] as ['market' | 'limit', string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={type === id}
                    onClick={() => changeType(id)}
                    className={`flex-1 px-3 py-2.5 text-[14px] font-bold transition-colors ${type === id ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--ink)]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <LabSlider label="Cantidad a comprar" value={qty} min={1} max={book.maxQty} onChange={setQty} display={`${qty} ${book.unit}`} />
              {type === 'market' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <LabStat label="Precio promedio" value={`$${fmt(result.average, isMxn ? 2 : 2)}`} />
                  <LabStat label="Costo total" value={`$${fmtInt(result.total)}`} />
                  <LabStat label="Slippage por unidad" value={`$${fmt(result.slippage, 2)}`} tone={result.slippage > 0 ? 'bad' : 'good'} />
                  <LabStat
                    label="Pagaste de más"
                    value={`$${fmtInt(result.slippage * qty)}`}
                    tone={result.slippage > 0 ? 'bad' : 'good'}
                    sub={`${fmt((result.slippage / book.asks[0].price) * 100, 2)}% sobre el mejor Ask`}
                  />
                </div>
              ) : (
                <div className="lab-pop border border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_6%,var(--surface))] p-4 text-[14.5px] leading-relaxed text-[var(--text)]">
                  Tu orden queda esperando en el libro a <strong>${fmtInt(limitPrice)}</strong>, dentro del spread. No consume niveles, no hay slippage y pagas la comisión más baja (Maker). El riesgo:
                  si el precio no llega, tu orden puede no ejecutarse.
                </div>
              )}
            </div>
          </div>
          <div className="grid gap-3 @2xl:grid-cols-2">
            <LabChallenge
              title="Siente el deslizamiento"
              text="Elige el libro de baja liquidez, deja la orden a mercado y compra 5 tokens o más. Mira cuánto pagas de más."
              solved={goals.slip}
              successText="En un libro poco profundo, cada nivel es más caro: tu precio promedio sube rápido y pagas mucho más que el precio de pantalla."
            />
            <LabChallenge
              title="Evítalo con una orden Limit"
              text="Ahora cambia a orden Limit y mira qué pasa con tu precio."
              solved={goals.limit}
              successText="Con Limit fijas tu precio y no te comes el libro. A cambio, puede que tu orden tarde o no se ejecute."
            />
          </div>
        </div>
      }
    />
  )
}

interface PayoffProps {
  onComplete?: () => void
}

export const PayoffLab: React.FC<PayoffProps> = ({ onComplete }) => {
  const [price, setPriceValue] = useState(180)
  const [seen, setSeen] = useState<{ down: boolean; up: boolean }>({ down: false, up: false })
  const entry = 180
  const strike = 185
  const premium = 5
  const spot = price - entry
  const short = entry - price
  const call = Math.max(0, price - strike) - premium
  const setPrice = (value: number) => {
    setPriceValue(value)
    const next = { down: seen.down || value <= 165, up: seen.up || value >= 200 }
    if (next.down === seen.down && next.up === seen.up) return
    setSeen(next)
    if (next.down && next.up) onComplete?.()
  }
  const rows = [
    { name: 'Compra Spot (Long)', icon: 'fa-solid fa-arrow-trend-up', value: spot, note: 'Compraste 1 acción a $180. Ganas si sube y pierdes si baja, peso por peso.' },
    { name: 'Venta en corto (Short)', icon: 'fa-solid fa-arrow-trend-down', value: short, note: 'Vendiste prestada 1 acción a $180. Ganas si baja; si sube, tu pérdida no tiene techo.' },
    { name: 'Opción Call', icon: 'fa-solid fa-ticket', value: call, note: 'Pagaste $5 de prima por el derecho a comprar a $185. Lo peor que te pasa es perder los $5.' },
  ]
  const span = 40
  return (
    <LabShell
      icon="fa-solid fa-scale-unbalanced"
      title="Spot, corto y opción: ¿quién gana?"
      text="Mueve el precio final de la acción y compara el resultado de tres formas de operar la misma acción."
      free={
        <div className="space-y-5">
          <LabSlider
            label="Precio de la acción al final"
            value={price}
            min={150}
            max={215}
            onChange={setPrice}
            display={`$${price}`}
            hint="Precio de entrada: $180 · Precio de ejercicio de la Call: $185 · Prima: $5"
          />
          <div className="grid gap-3">
            {rows.map((row) => {
              const width = Math.min(1, Math.abs(row.value) / span) * 50
              const good = row.value >= 0
              return (
                <div key={row.name} className="border border-[var(--rule)] bg-[var(--surface)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-[15px] font-bold text-[var(--text)]">
                      <i className={`${row.icon} text-[var(--ink)]`}></i>
                      {row.name}
                    </span>
                    <span className="note-num lab-anim text-[20px] font-black" style={{ color: good ? 'var(--good)' : 'var(--bad)' }}>
                      {good ? '+' : '−'}${fmt(Math.abs(row.value), 0)}
                    </span>
                  </div>
                  <div className="relative mt-2.5 h-3 bg-[var(--paper)]">
                    <span className="absolute inset-y-0 left-1/2 w-px bg-[var(--rule)]"></span>
                    <span className="lab-anim absolute inset-y-0" style={{ background: good ? 'var(--good)' : 'var(--bad)', width: `${width}%`, left: good ? '50%' : `${50 - width}%` }}></span>
                  </div>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-muted)]">{row.note}</p>
                </div>
              )
            })}
          </div>
          <div className="grid gap-3 @2xl:grid-cols-2">
            <LabChallenge
              title="Caída fuerte"
              text="Baja el precio a $165 o menos. ¿Quién gana y quién pierde?"
              solved={seen.down}
              successText="El corto gana, el Spot pierde y la Call solo pierde su prima de $5."
            />
            <LabChallenge
              title="Subida fuerte"
              text="Sube el precio a $200 o más. Compara la Call con el Spot."
              solved={seen.up}
              successText="El Spot y la Call ganan; el corto pierde y su pérdida crece sin límite mientras más suba."
            />
          </div>
        </div>
      }
    />
  )
}
