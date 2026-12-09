import React from 'react'
import { simulateCredit } from './calc/credit'
import { formatMoney, newId, parseNumber } from './calc/money'
import { hasStrings, isObject, isString, usePersistentState } from './calc/storage'
import type { ToolProps } from './toolTypes'
import { Assumptions, Block, Button, Empty, Field, Notice, Stat } from './ui'

interface Scenario {
  id: string
  rate: string
  months: string
}

interface CreditState {
  amount: string
  rate: string
  months: string
  fee: string
  scenarios: Scenario[]
}

const isCreditState = (v: unknown): v is CreditState =>
  hasStrings(v, ['amount', 'rate', 'months', 'fee']) &&
  isObject(v) &&
  Array.isArray(v.scenarios) &&
  v.scenarios.every((x) => isObject(x) && isString(x.id) && isString(x.rate) && isString(x.months))

const INITIAL: CreditState = { amount: '', rate: '', months: '', fee: '', scenarios: [] }
const MAX_SCENARIOS = 3
const MAX_MONTHS = 600

const parseRate = (s: string) => parseNumber(s, { max: 300, required: true })
const parseMonths = (s: string) => parseNumber(s, { min: 1, max: MAX_MONTHS, integer: true, required: true })

const CreditSimulator: React.FC<ToolProps> = ({ currency }) => {
  const [s, setS] = usePersistentState<CreditState>('creditos', INITIAL, isCreditState)
  const set = (patch: Partial<CreditState>) => setS((prev) => ({ ...prev, ...patch }))
  const money = (v: number) => formatMoney(v, currency)

  const amount = parseNumber(s.amount, { required: true })
  const rate = parseRate(s.rate)
  const months = parseMonths(s.months)
  const fee = parseNumber(s.fee, { max: 100 })
  const touched = [s.amount, s.rate, s.months].some((v) => v.trim() !== '')
  const amountError = amount.error ?? (amount.value === 0 ? 'El monto debe ser mayor que cero.' : null)
  const valid = !amountError && amount.value !== null && rate.value !== null && months.value !== null && !fee.error

  const result = valid
    ? simulateCredit({ amount: amount.value as number, annualRatePercent: rate.value as number, months: months.value as number, openingFeePercent: fee.value ?? 0 })
    : null

  const updateScenario = (id: string, patch: Partial<Scenario>) => set({ scenarios: s.scenarios.map((x) => (x.id === id ? { ...x, ...patch } : x)) })
  const addScenario = () => set({ scenarios: [...s.scenarios, { id: newId(), rate: s.rate, months: s.months }] })
  const removeScenario = (id: string) => set({ scenarios: s.scenarios.filter((x) => x.id !== id) })

  const scenarioRows = result
    ? [
        { id: 'base', label: 'Escenario base', rate: rate.value as number, months: months.value as number, r: result, error: null as string | null },
        ...s.scenarios.map((x, i) => {
          const r = parseRate(x.rate)
          const m = parseMonths(x.months)
          const ok = r.value !== null && m.value !== null
          return {
            id: x.id,
            label: `Escenario ${i + 2}`,
            rate: r.value ?? 0,
            months: m.value ?? 0,
            r: ok ? simulateCredit({ amount: amount.value as number, annualRatePercent: r.value as number, months: m.value as number, openingFeePercent: fee.value ?? 0 }) : null,
            error: r.error ?? m.error,
          }
        }),
      ]
    : []

  return (
    <div className="grid gap-6">
      <Block title="Datos del crédito">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Monto del crédito" prefix="$" value={s.amount} onChange={(v) => set({ amount: v })} error={touched ? amountError : null} placeholder="0.00" />
          <Field label="Tasa de interés anual" suffix="%" value={s.rate} onChange={(v) => set({ rate: v })} error={touched ? rate.error : null} placeholder="0" />
          <Field label="Plazo" suffix="meses" mode="numeric" value={s.months} onChange={(v) => set({ months: v })} error={touched ? months.error : null} placeholder="12" />
          <Field label="Comisión por apertura (opcional)" suffix="%" value={s.fee} onChange={(v) => set({ fee: v })} error={fee.error} hint="Porcentaje del monto, pagado al inicio." placeholder="0" />
        </div>
      </Block>

      {result ? (
        <>
          <Block title="Resultado">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Mensualidad estimada" value={money(result.monthlyPayment)} emphasis note={`${result.schedule.length} pagos fijos`} />
              <Stat label="Total de intereses" value={money(result.totalInterest)} />
              <Stat
                label="Total pagado"
                value={money(result.totalCost)}
                note={result.openingFee > 0 ? `Incluye ${money(result.openingFee)} de comisión` : 'Suma de todas las mensualidades'}
              />
            </div>
            {rate.value === 0 && (
              <div className="mt-4">
                <Notice>Con tasa de 0% la mensualidad es el monto dividido entre el número de meses y no se pagan intereses.</Notice>
              </div>
            )}
          </Block>

          <Block
            title="Comparar escenarios"
            description="Cambia la tasa o el plazo para ver cómo cambian la mensualidad y el costo total. El monto y la comisión son los del escenario base."
            actions={
              s.scenarios.length < MAX_SCENARIOS ? (
                <Button variant="ghost" onClick={addScenario}>
                  Agregar escenario
                </Button>
              ) : undefined
            }
          >
            <div className="fin-scroll">
              <table className="fin-grid-table">
                <thead>
                  <tr>
                    <th scope="col">Escenario</th>
                    <th scope="col">Tasa anual</th>
                    <th scope="col">Plazo (meses)</th>
                    <th scope="col" className="text-right">Mensualidad</th>
                    <th scope="col" className="text-right">Intereses</th>
                    <th scope="col" className="text-right">Total pagado</th>
                    <th scope="col">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {scenarioRows.map((row) => {
                    const sc = s.scenarios.find((x) => x.id === row.id)
                    return (
                      <tr key={row.id}>
                        <td className="whitespace-nowrap font-medium text-[var(--text)]">{row.label}</td>
                        <td>
                          {sc ? (
                            <input aria-label={`Tasa del ${row.label}`} inputMode="decimal" className="fin-input fin-input-cell w-24" value={sc.rate} onChange={(e) => updateScenario(sc.id, { rate: e.target.value })} />
                          ) : (
                            `${row.rate}%`
                          )}
                        </td>
                        <td>
                          {sc ? (
                            <input aria-label={`Plazo del ${row.label}`} inputMode="numeric" className="fin-input fin-input-cell w-24" value={sc.months} onChange={(e) => updateScenario(sc.id, { months: e.target.value })} />
                          ) : (
                            row.months
                          )}
                        </td>
                        {row.r ? (
                          <>
                            <td className="text-right tabular-nums">{money(row.r.monthlyPayment)}</td>
                            <td className="text-right tabular-nums">{money(row.r.totalInterest)}</td>
                            <td className="text-right tabular-nums font-medium text-[var(--text)]">{money(row.r.totalCost)}</td>
                          </>
                        ) : (
                          <td colSpan={3} className="fin-error">
                            {row.error}
                          </td>
                        )}
                        <td className="text-right">
                          {sc && (
                            <Button variant="danger" onClick={() => removeScenario(sc.id)} aria-label={`Quitar ${row.label}`}>
                              Quitar
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Block>

          <Block title="Tabla de amortización" description="Cómo se reparte cada mensualidad entre intereses y capital.">
            <div className="fin-scroll fin-scroll-y">
              <table className="fin-datatable w-full text-sm">
                <thead>
                  <tr>
                    <th scope="col">Pago</th>
                    <th scope="col" className="text-right">Mensualidad</th>
                    <th scope="col" className="text-right">Intereses</th>
                    <th scope="col" className="text-right">Capital amortizado</th>
                    <th scope="col" className="text-right">Saldo pendiente</th>
                  </tr>
                </thead>
                <tbody>
                  {result.schedule.map((r) => (
                    <tr key={r.number}>
                      <td>{r.number}</td>
                      <td className="text-right tabular-nums">{money(r.payment)}</td>
                      <td className="text-right tabular-nums">{money(r.interest)}</td>
                      <td className="text-right tabular-nums">{money(r.principal)}</td>
                      <td className="text-right tabular-nums font-medium text-[var(--text)]">{money(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Block>
        </>
      ) : (
        <Empty>Escribe el monto, la tasa anual y el plazo para simular el crédito.</Empty>
      )}

      <Assumptions
        items={[
          'Mensualidad fija (sistema francés) con tasa periódica mensual = tasa anual ÷ 12.',
          'La tasa que escribes no es el CAT: el CAT incluye comisiones, seguros y otros costos, y lo informa cada institución.',
          'No incluye IVA de los intereses, seguros ni otros cargos. La última mensualidad se ajusta por redondeo.',
          'Es una simulación educativa, no una cotización oficial.',
        ]}
      />
    </div>
  )
}

export default CreditSimulator
