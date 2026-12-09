import React from 'react'
import { LineChart } from './charts'
import { COMPOUNDING_FREQUENCIES, CONTRIBUTION_FREQUENCIES, projectCompound } from './calc/compound'
import { formatMoney, formatPercent, parseNumber } from './calc/money'
import { hasStrings, isObject, usePersistentState } from './calc/storage'
import type { ToolProps } from './toolTypes'
import { Assumptions, Block, Empty, Field, Notice, Select, Stat } from './ui'

interface CompoundState {
  principal: string
  contribution: string
  rate: string
  years: string
  contributionsPerYear: number
  compoundsPerYear: number
}

const FREQ_VALUES: number[] = COMPOUNDING_FREQUENCIES.map((f) => f.value)
const isCompoundState = (v: unknown): v is CompoundState =>
  isObject(v) &&
  FREQ_VALUES.includes(v.contributionsPerYear as number) &&
  FREQ_VALUES.includes(v.compoundsPerYear as number) &&
  hasStrings(v, ['principal', 'contribution', 'rate', 'years'])

const INITIAL: CompoundState = { principal: '', contribution: '', rate: '', years: '', contributionsPerYear: 12, compoundsPerYear: 12 }

const CONTRIBUTION_LABEL: Record<number, string> = { 12: 'mensual', 4: 'trimestral', 2: 'semestral', 1: 'anual' }

const CompoundCalculator: React.FC<ToolProps> = ({ currency }) => {
  const [s, setS] = usePersistentState<CompoundState>('interes-compuesto', INITIAL, isCompoundState)
  const set = (patch: Partial<CompoundState>) => setS((prev) => ({ ...prev, ...patch }))
  const money = (v: number) => formatMoney(v, currency)

  const principal = parseNumber(s.principal)
  const contribution = parseNumber(s.contribution)
  const rate = parseNumber(s.rate, { max: 100, required: true })
  const years = parseNumber(s.years, { min: 1, max: 100, integer: true, required: true })

  const touched = [s.rate, s.years].some((v) => v.trim() !== '')
  const hasCapital = (principal.value ?? 0) > 0 || (contribution.value ?? 0) > 0
  const valid = !principal.error && !contribution.error && rate.value !== null && years.value !== null

  const result =
    valid && hasCapital
      ? projectCompound({
          principal: principal.value ?? 0,
          contribution: contribution.value ?? 0,
          contributionsPerYear: s.contributionsPerYear,
          annualRatePercent: rate.value as number,
          compoundsPerYear: s.compoundsPerYear,
          years: years.value as number,
        })
      : null

  return (
    <div className="grid gap-6">
      <Block title="Datos" description="Los resultados se actualizan al escribir.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Field label="Capital inicial" prefix="$" value={s.principal} onChange={(principal) => set({ principal })} error={principal.error} placeholder="0.00" />
          <Field label="Aportación periódica" prefix="$" value={s.contribution} onChange={(contribution) => set({ contribution })} error={contribution.error} placeholder="0.00" />
          <Select
            label="Frecuencia de aportación"
            value={s.contributionsPerYear}
            options={CONTRIBUTION_FREQUENCIES}
            onChange={(contributionsPerYear) => set({ contributionsPerYear })}
          />
          <Field
            label="Tasa anual estimada"
            suffix="%"
            value={s.rate}
            onChange={(rate) => set({ rate })}
            error={touched ? rate.error : null}
            hint="Tasa nominal anual que tú supones."
            placeholder="0"
          />
          <Field label="Años" mode="numeric" value={s.years} onChange={(years) => set({ years })} error={touched ? years.error : null} placeholder="10" />
          <Select label="Frecuencia de capitalización" value={s.compoundsPerYear} options={COMPOUNDING_FREQUENCIES} onChange={(compoundsPerYear) => set({ compoundsPerYear })} />
        </div>
      </Block>

      {result ? (
        <>
          <Block title="Resultado">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Capital final" value={money(result.finalBalance)} emphasis />
              <Stat label="Total aportado" value={money(result.totalContributed)} note="Capital inicial + aportaciones" />
              <Stat
                label="Rendimiento generado"
                value={money(result.totalReturn)}
                note={result.totalContributed > 0 ? `${formatPercent((result.totalReturn / result.totalContributed) * 100)} sobre lo aportado` : undefined}
              />
            </div>
            <div className="mt-6">
              <LineChart
                currency={currency}
                ariaLabel={`Crecimiento del capital durante ${years.value} años: de ${money(result.yearly[0].balance)} a ${money(result.finalBalance)}`}
                series={[
                  { label: 'Saldo proyectado', values: result.yearly.map((y) => y.balance), tone: 'main' },
                  { label: 'Total aportado', values: result.yearly.map((y) => y.contributed), tone: 'muted' },
                ]}
                xLabel={(i) => `${i}`}
                pointLabel={(i) => (i === 0 ? 'Inicio' : `Año ${i}`)}
              />
            </div>
            <details className="fin-details mt-5">
              <summary>Ver detalle por año</summary>
              <div className="fin-scroll mt-3">
                <table className="fin-datatable w-full text-sm">
                  <thead>
                    <tr>
                      <th scope="col">Año</th>
                      <th scope="col" className="text-right">Aportado acumulado</th>
                      <th scope="col" className="text-right">Rendimiento acumulado</th>
                      <th scope="col" className="text-right">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.yearly.slice(1).map((y) => (
                      <tr key={y.year}>
                        <td>{y.year}</td>
                        <td className="text-right tabular-nums">{money(y.contributed)}</td>
                        <td className="text-right tabular-nums">{money(y.balance - y.contributed)}</td>
                        <td className="text-right tabular-nums font-medium text-[var(--text)]">{money(y.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </Block>
          {rate.value === 0 && <Notice>Con una tasa de 0% el capital solo crece por tus aportaciones.</Notice>}
        </>
      ) : (
        <Empty>
          {valid && !hasCapital
            ? 'Escribe un capital inicial o una aportación periódica mayor que cero.'
            : 'Escribe la tasa anual estimada y el número de años para ver la proyección.'}
        </Empty>
      )}

      <Assumptions
        items={[
          `Las aportaciones se hacen al final de cada periodo (${CONTRIBUTION_LABEL[s.contributionsPerYear]}) y la tasa se mantiene igual todo el plazo.`,
          result
            ? `La tasa nominal se convierte a una tasa equivalente por periodo de aportación: ${formatPercent(result.ratePerContributionPeriod * 100, 4)} por periodo (tasa efectiva anual de ${formatPercent(result.effectiveAnnualRate * 100, 2)}).`
            : 'La tasa nominal se convierte a una tasa equivalente por periodo de aportación, para no mezclar frecuencias.',
          'Los resultados son antes de impuestos, comisiones e inflación; no son un rendimiento garantizado.',
          'La tasa la defines tú: la herramienta no usa tasas reales de ningún producto.',
        ]}
      />
    </div>
  )
}

export default CompoundCalculator
