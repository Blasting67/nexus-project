import React from 'react'
import { addMonths, EMERGENCY_PRESETS, planEmergencyFund } from './calc/emergency'
import { formatMoney, formatPercent, parseNumber } from './calc/money'
import { hasStrings, isObject, usePersistentState } from './calc/storage'
import type { ToolProps } from './toolTypes'
import { Assumptions, Block, Empty, Field, Notice, Progress, Segmented, Stat } from './ui'

type Coverage = 3 | 6 | 12 | 'custom'

interface EmergencyState {
  essentials: string
  coverage: Coverage
  customMonths: string
  savings: string
  contribution: string
}

const COVERAGE_VALUES: unknown[] = [...EMERGENCY_PRESETS, 'custom']
const isEmergencyState = (v: unknown): v is EmergencyState =>
  hasStrings(v, ['essentials', 'customMonths', 'savings', 'contribution']) && isObject(v) && COVERAGE_VALUES.includes(v.coverage)

const INITIAL: EmergencyState = { essentials: '', coverage: 3, customMonths: '', savings: '', contribution: '' }

const COVERAGE_OPTIONS: ReadonlyArray<{ value: Coverage; label: string }> = [
  { value: 3, label: '3 meses' },
  { value: 6, label: '6 meses' },
  { value: 12, label: '12 meses' },
  { value: 'custom', label: 'Personalizado' },
]

const monthFormatter = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' })

function describeMonths(n: number): string {
  if (n < 12) return `${n} ${n === 1 ? 'mes' : 'meses'}`
  const y = Math.floor(n / 12)
  const m = n % 12
  return `${y} ${y === 1 ? 'año' : 'años'}${m ? ` y ${m} ${m === 1 ? 'mes' : 'meses'}` : ''}`
}

const EmergencyFundCalculator: React.FC<ToolProps> = ({ currency }) => {
  const [s, setS] = usePersistentState<EmergencyState>('fondo-emergencia', INITIAL, isEmergencyState)
  const set = (patch: Partial<EmergencyState>) => setS((prev) => ({ ...prev, ...patch }))
  const money = (v: number) => formatMoney(v, currency)

  const essentials = parseNumber(s.essentials, { required: true })
  const custom = parseNumber(s.customMonths, { min: 1, max: 60, integer: true, required: true })
  const savings = parseNumber(s.savings)
  const contribution = parseNumber(s.contribution)
  const months = s.coverage === 'custom' ? custom.value : s.coverage

  const valid = essentials.value !== null && essentials.value > 0 && months !== null && !savings.error && !contribution.error
  const result = valid
    ? planEmergencyFund({
        monthlyEssentials: essentials.value as number,
        monthsToCover: months as number,
        currentSavings: savings.value ?? 0,
        monthlyContribution: contribution.value ?? 0,
      })
    : null

  return (
    <div className="grid gap-6">
      <Block title="Datos" description="Considera solo los gastos indispensables: vivienda, comida, servicios, transporte, salud y pagos mínimos de deudas.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Gastos esenciales mensuales"
            prefix="$"
            value={s.essentials}
            onChange={(v) => set({ essentials: v })}
            error={s.essentials.trim() ? essentials.error ?? (essentials.value === 0 ? 'Debe ser mayor que cero.' : null) : null}
            placeholder="0.00"
          />
          <div className="min-w-0">
            <p className="fin-label">Meses a cubrir</p>
            <Segmented label="Meses a cubrir" value={s.coverage} options={COVERAGE_OPTIONS} onChange={(coverage) => set({ coverage })} />
            {s.coverage === 'custom' && (
              <Field
                className="mt-3"
                label="Número de meses"
                mode="numeric"
                suffix="meses"
                value={s.customMonths}
                onChange={(v) => set({ customMonths: v })}
                error={s.customMonths.trim() ? custom.error : null}
                hint="Entre 1 y 60 meses."
              />
            )}
          </div>
          <Field label="Ahorro actual para emergencias" prefix="$" value={s.savings} onChange={(v) => set({ savings: v })} error={savings.error} placeholder="0.00" />
          <Field label="Aportación mensual" prefix="$" value={s.contribution} onChange={(v) => set({ contribution: v })} error={contribution.error} placeholder="0.00" />
        </div>
      </Block>

      {result ? (
        <Block title="Tu meta">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Meta del fondo" value={money(result.goal)} emphasis note={`${months} ${months === 1 ? 'mes' : 'meses'} de gastos esenciales`} />
            <Stat label="Faltante" value={money(result.remaining)} tone={result.status === 'alcanzado' ? 'ok' : undefined} />
            <Stat label="Avance" value={formatPercent(result.progressPercent)} />
            <Stat
              label="Tiempo estimado"
              value={result.status === 'alcanzado' ? 'Meta cumplida' : result.monthsToGoal !== null ? describeMonths(result.monthsToGoal) : 'Sin estimación'}
              note={
                result.status === 'en-progreso' && result.monthsToGoal !== null
                  ? `Hacia ${monthFormatter.format(addMonths(new Date(), result.monthsToGoal))}`
                  : result.status === 'sin-aportacion'
                    ? 'Agrega una aportación mensual'
                    : undefined
              }
            />
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-[var(--text-muted)]">
                {money(Math.min(savings.value ?? 0, result.goal))} de {money(result.goal)}
              </span>
              <span className="font-semibold tabular-nums text-[var(--text)]">{formatPercent(result.progressPercent)}</span>
            </div>
            <Progress value={result.progressPercent} label="Avance del fondo de emergencia" />
          </div>

          <div className="mt-5">
            {result.status === 'alcanzado' && (
              <Notice tone="ok">
                Tu ahorro actual ya cubre la meta de {months} {months === 1 ? 'mes' : 'meses'}.
                {(savings.value ?? 0) > result.goal && ` Tienes ${money((savings.value ?? 0) - result.goal)} por encima de la meta.`}
              </Notice>
            )}
            {result.status === 'sin-aportacion' && (
              <Notice tone="warn">Sin una aportación mensual no es posible estimar cuándo alcanzarás la meta. Te faltan {money(result.remaining)}.</Notice>
            )}
            {result.status === 'en-progreso' && result.monthsToGoal !== null && (
              <Notice>
                Aportando {money(contribution.value ?? 0)} al mes reunirías el faltante en {describeMonths(result.monthsToGoal)}.
              </Notice>
            )}
          </div>
        </Block>
      ) : (
        <Empty>Escribe tus gastos esenciales mensuales y elige cuántos meses quieres cubrir.</Empty>
      )}

      <Assumptions
        items={[
          'Meta = gastos esenciales mensuales × meses a cubrir.',
          'El tiempo estimado redondea hacia arriba y no considera rendimientos ni cambios en tus gastos.',
          'Para este fondo conviene un instrumento con liquidez inmediata y bajo riesgo.',
        ]}
      />
    </div>
  )
}

export default EmergencyFundCalculator
