import React, { useState } from 'react'
import { LineChart } from './charts'
import {
  applyPayment,
  DEBT_TYPES,
  dueInfo,
  payoffProgress,
  prioritize,
  projectPayoff,
  removePayment,
  toISODate,
  type Debt,
  type DebtMethod,
  type DebtType,
  type PaymentKind,
} from './calc/debts'
import { formatMoney, formatPercent, newId, parseNumber, round2 } from './calc/money'
import { isObject, isString, usePersistentState } from './calc/storage'
import type { ToolProps } from './toolTypes'
import { Assumptions, Block, Button, Empty, Field, Notice, Progress, Segmented, Select, Stat } from './ui'

/* ---------- persistencia ---------- */

interface DebtsState {
  debts: Debt[]
  method: DebtMethod
}

const TYPE_IDS: string[] = DEBT_TYPES.map((t) => t.id)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isDebt = (d: unknown): d is Debt =>
  isObject(d) &&
  isString(d.id) &&
  isString(d.name) &&
  TYPE_IDS.includes(d.type as string) &&
  [d.balance, d.initialBalance, d.annualRatePercent, d.minPayment, d.plannedPayment].every(isNum) &&
  (d.dueDay === null || isNum(d.dueDay)) &&
  isString(d.createdAt) &&
  Array.isArray(d.payments) &&
  d.payments.every((p) => isObject(p) && isString(p.id) && isString(p.date) && isNum(p.amount) && (p.kind === 'pago' || p.kind === 'abono'))
const isDebtsState = (v: unknown): v is DebtsState =>
  isObject(v) && Array.isArray(v.debts) && v.debts.every(isDebt) && (v.method === 'bola-de-nieve' || v.method === 'avalancha')

const INITIAL: DebtsState = { debts: [], method: 'avalancha' }

const TYPE_LABEL = Object.fromEntries(DEBT_TYPES.map((t) => [t.id, t.label])) as Record<DebtType, string>
const TYPE_OPTIONS = DEBT_TYPES.map((t) => ({ value: t.id, label: t.label }))
const METHOD_OPTIONS: ReadonlyArray<{ value: DebtMethod; label: string }> = [
  { value: 'bola-de-nieve', label: 'Bola de nieve' },
  { value: 'avalancha', label: 'Avalancha' },
]
const METHOD_TEXT: Record<DebtMethod, string> = {
  'bola-de-nieve': 'Primero la deuda con menor saldo. Liquidas deudas antes y ganas impulso.',
  avalancha: 'Primero la deuda con mayor tasa de interés. Normalmente pagas menos intereses en total.',
}

const dateFormatter = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtDate = (d: Date) => dateFormatter.format(d)
const describeMonths = (n: number) => {
  if (n < 12) return `${n} ${n === 1 ? 'mes' : 'meses'}`
  const y = Math.floor(n / 12)
  const m = n % 12
  return `${y} ${y === 1 ? 'año' : 'años'}${m ? ` y ${m} ${m === 1 ? 'mes' : 'meses'}` : ''}`
}

/* ---------- formulario de deuda ---------- */

interface DebtDraft {
  name: string
  type: DebtType
  balance: string
  rate: string
  minPayment: string
  plannedPayment: string
  dueDay: string
}

const EMPTY_DRAFT: DebtDraft = { name: '', type: 'tarjeta', balance: '', rate: '', minPayment: '', plannedPayment: '', dueDay: '' }

const draftFrom = (d: Debt): DebtDraft => ({
  name: d.name,
  type: d.type,
  balance: String(d.balance),
  rate: String(d.annualRatePercent),
  minPayment: String(d.minPayment),
  plannedPayment: String(d.plannedPayment),
  dueDay: d.dueDay === null ? '' : String(d.dueDay),
})

type DraftErrors = Partial<Record<keyof DebtDraft, string>>

function validateDraft(d: DebtDraft) {
  const balance = parseNumber(d.balance, { required: true })
  const rate = parseNumber(d.rate, { max: 300, required: true })
  const min = parseNumber(d.minPayment, { required: true })
  const planned = parseNumber(d.plannedPayment)
  const due = parseNumber(d.dueDay, { min: 1, max: 31, integer: true })
  const errors: DraftErrors = {
    name: d.name.trim() ? undefined : 'Escribe el nombre o la institución.',
    balance: balance.error ?? (balance.value === 0 ? 'El saldo debe ser mayor que cero.' : undefined),
    rate: rate.error ?? undefined,
    minPayment: min.error ?? (min.value === 0 ? 'El pago mínimo debe ser mayor que cero.' : undefined),
    plannedPayment:
      planned.error ?? (planned.value !== null && min.value !== null && planned.value < min.value ? 'No puede ser menor que el pago mínimo.' : undefined),
    dueDay: due.error ?? undefined,
  }
  const ok = Object.values(errors).every((e) => !e)
  return {
    ok,
    errors,
    values: ok
      ? {
          name: d.name.trim(),
          type: d.type,
          balance: round2(balance.value as number),
          annualRatePercent: rate.value as number,
          minPayment: round2(min.value as number),
          plannedPayment: round2(planned.value ?? (min.value as number)),
          dueDay: due.value,
        }
      : null,
  }
}

const DebtForm: React.FC<{ editing: Debt | null; onSave: (values: NonNullable<ReturnType<typeof validateDraft>['values']>) => void; onCancel: () => void }> = ({
  editing,
  onSave,
  onCancel,
}) => {
  const [draft, setDraft] = useState<DebtDraft>(editing ? draftFrom(editing) : EMPTY_DRAFT)
  const [errors, setErrors] = useState<DraftErrors>({})
  const set = (patch: Partial<DebtDraft>) => setDraft((d) => ({ ...d, ...patch }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = validateDraft(draft)
    setErrors(r.errors)
    if (!r.values) return
    onSave(r.values)
    if (!editing) setDraft(EMPTY_DRAFT)
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Nombre o institución" mode="text" value={draft.name} onChange={(name) => set({ name })} error={errors.name} placeholder="Ej. Tarjeta Banco X" className="xl:col-span-2" />
        <Select label="Tipo de deuda" value={draft.type} options={TYPE_OPTIONS} onChange={(type) => set({ type })} />
        <Field label="Día de pago" mode="numeric" value={draft.dueDay} onChange={(dueDay) => set({ dueDay })} error={errors.dueDay} hint="Día del mes (1–31). Opcional." placeholder="—" />
        <Field label="Saldo pendiente" prefix="$" value={draft.balance} onChange={(balance) => set({ balance })} error={errors.balance} placeholder="0.00" />
        <Field label="Tasa de interés anual" suffix="%" value={draft.rate} onChange={(rate) => set({ rate })} error={errors.rate} hint="Escribe 0 si no cobra intereses." placeholder="0" />
        <Field label="Pago mínimo mensual" prefix="$" value={draft.minPayment} onChange={(minPayment) => set({ minPayment })} error={errors.minPayment} placeholder="0.00" />
        <Field
          label="Pago mensual planeado"
          prefix="$"
          value={draft.plannedPayment}
          onChange={(plannedPayment) => set({ plannedPayment })}
          error={errors.plannedPayment}
          hint="Si lo dejas vacío se usa el mínimo."
          placeholder="0.00"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{editing ? 'Guardar cambios' : 'Agregar deuda'}</Button>
        {editing && (
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}

/* ---------- registro de pagos ---------- */

const PaymentForm: React.FC<{ debt: Debt; currency: ToolProps['currency']; onSave: (kind: PaymentKind, amount: number, date: string) => void; onCancel: () => void }> = ({
  debt,
  currency,
  onSave,
  onCancel,
}) => {
  const [kind, setKind] = useState<PaymentKind>('pago')
  const [amount, setAmount] = useState(String(Math.min(debt.plannedPayment, debt.balance)))
  const [date, setDate] = useState(toISODate(new Date()))
  const [error, setError] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const a = parseNumber(amount, { required: true })
    if (a.error || a.value === null) return setError(a.error)
    if (a.value === 0) return setError('El monto debe ser mayor que cero.')
    if (a.value > debt.balance + 0.004) return setError(`El monto supera el saldo pendiente (${formatMoney(debt.balance, currency)}).`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Elige una fecha válida.')
    onSave(kind, round2(a.value), date)
  }

  return (
    <form onSubmit={submit} noValidate className="fin-subform mt-4 grid items-start gap-3 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <p className="fin-label">Tipo de movimiento</p>
        <Segmented
          label="Tipo de movimiento"
          value={kind}
          options={[
            { value: 'pago' as const, label: 'Pago del mes' },
            { value: 'abono' as const, label: 'Abono extra' },
          ]}
          onChange={setKind}
        />
      </div>
      <Field label="Monto" prefix="$" value={amount} onChange={(v) => {
          setAmount(v)
          setError(null)
        }} error={error} />
      <div className="min-w-0">
        <label className="fin-label" htmlFor={`pay-date-${debt.id}`}>
          Fecha
        </label>
        <div className="fin-input-wrap">
          <input id={`pay-date-${debt.id}`} type="date" className="fin-input" value={date} max={toISODate(new Date())} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-3">
        <Button type="submit">Registrar</Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

/* ---------- fila de deuda ---------- */

const DebtItem: React.FC<{
  debt: Debt
  today: Date
  currency: ToolProps['currency']
  priority: number | null
  onEdit: () => void
  onDelete: () => void
  onPay: (kind: PaymentKind, amount: number, date: string) => void
  onRemovePayment: (paymentId: string) => void
}> = ({ debt, today, currency, priority, onEdit, onDelete, onPay, onRemovePayment }) => {
  const [paying, setPaying] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const money = (v: number) => formatMoney(v, currency)
  const info = dueInfo(debt, today)
  const progress = payoffProgress(debt)
  const paidOff = debt.balance <= 0

  let status: { text: string; tone: 'warn' | 'ok' | 'muted' }
  if (paidOff) status = { text: 'Liquidada', tone: 'ok' }
  else if (info.overdueSince) status = { text: `Pago vencido desde el ${fmtDate(info.overdueSince)}`, tone: 'warn' }
  else if (info.next) status = { text: info.daysToNext === 0 ? 'Vence hoy' : `Próximo pago: ${fmtDate(info.next)} (en ${info.daysToNext} ${info.daysToNext === 1 ? 'día' : 'días'})`, tone: 'muted' }
  else status = { text: 'Sin fecha de pago registrada', tone: 'muted' }

  return (
    <li className="fin-debt">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            {priority !== null && <span className="fin-count" aria-label={`Prioridad ${priority}`}>{priority}</span>}
            <span className="font-semibold text-[var(--text)]">{debt.name}</span>
            <span className="text-xs text-[var(--text-dim)]">{TYPE_LABEL[debt.type]}</span>
          </p>
          <p className="fin-status mt-1 text-xs" data-tone={status.tone}>
            {status.text}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-lg font-semibold tabular-nums text-[var(--text)]">{money(debt.balance)}</p>
          <p className="text-xs text-[var(--text-dim)]">saldo pendiente</p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-[var(--text-dim)]">Tasa anual</dt>
          <dd className="tabular-nums text-[var(--text)]">{formatPercent(debt.annualRatePercent, 2)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-dim)]">Pago mínimo</dt>
          <dd className="tabular-nums text-[var(--text)]">{money(debt.minPayment)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-dim)]">Pago planeado</dt>
          <dd className="tabular-nums text-[var(--text)]">{money(debt.plannedPayment)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-dim)]">Día de pago</dt>
          <dd className="tabular-nums text-[var(--text)]">{debt.dueDay ?? '—'}</dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-3">
        <Progress value={progress} label={`Avance de liquidación de ${debt.name}`} />
        <span className="w-14 flex-none text-right text-xs font-semibold tabular-nums text-[var(--text-muted)]">{formatPercent(progress)}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {!paidOff && !paying && <Button onClick={() => setPaying(true)}>Registrar pago</Button>}
        <Button variant="ghost" onClick={onEdit}>
          Editar
        </Button>
        {confirmDelete ? (
          <>
            <Button variant="danger" onClick={onDelete}>
              Confirmar eliminación
            </Button>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancelar
            </Button>
          </>
        ) : (
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Eliminar
          </Button>
        )}
      </div>

      {paying && (
        <PaymentForm
          debt={debt}
          currency={currency}
          onCancel={() => setPaying(false)}
          onSave={(kind, amount, date) => {
            onPay(kind, amount, date)
            setPaying(false)
          }}
        />
      )}

      {debt.payments.length > 0 && (
        <details className="fin-details mt-3">
          <summary>Pagos registrados ({debt.payments.length})</summary>
          <ul className="mt-2 divide-y divide-[var(--border)] text-sm">
            {[...debt.payments].reverse().map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span className="text-[var(--text-muted)]">
                  {fmtDate(new Date(`${p.date}T00:00:00`))} · {p.kind === 'pago' ? 'Pago del mes' : 'Abono extra'}
                </span>
                <span className="flex items-center gap-3">
                  <span className="tabular-nums font-medium text-[var(--text)]">{money(p.amount)}</span>
                  <button type="button" className="fin-text-btn" onClick={() => onRemovePayment(p.id)} aria-label={`Deshacer pago de ${money(p.amount)}`}>
                    Deshacer
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  )
}

/* ---------- herramienta ---------- */

const DebtOrganizer: React.FC<ToolProps> = ({ currency }) => {
  const [s, setS] = usePersistentState<DebtsState>('deudas', INITIAL, isDebtsState)
  const [editingId, setEditingId] = useState<string | null>(null)
  const money = (v: number) => formatMoney(v, currency)
  const today = new Date()

  const updateDebt = (id: string, fn: (d: Debt) => Debt) => setS((prev) => ({ ...prev, debts: prev.debts.map((d) => (d.id === id ? fn(d) : d)) }))
  const editing = s.debts.find((d) => d.id === editingId) ?? null

  const save = (v: NonNullable<ReturnType<typeof validateDraft>['values']>) => {
    if (editing) {
      updateDebt(editing.id, (d) => {
        const paid = d.payments.reduce((sum, p) => sum + p.amount, 0)
        return { ...d, ...v, initialBalance: round2(v.balance + paid) }
      })
      setEditingId(null)
    } else {
      const debt: Debt = { id: newId(), ...v, initialBalance: v.balance, createdAt: toISODate(new Date()), payments: [] }
      setS((prev) => ({ ...prev, debts: [...prev.debts, debt] }))
    }
  }

  const active = s.debts.filter((d) => d.balance > 0)
  const totalDebt = round2(active.reduce((sum, d) => sum + d.balance, 0))
  const totalInitial = s.debts.reduce((sum, d) => sum + d.initialBalance, 0)
  const totalBalance = s.debts.reduce((sum, d) => sum + d.balance, 0)
  const overallProgress = totalInitial > 0 ? round2(((totalInitial - totalBalance) / totalInitial) * 100) : 0
  const infos = active.map((d) => ({ debt: d, info: dueInfo(d, today) }))
  const overdue = infos.filter((x) => x.info.overdueSince)
  const upcoming = infos.filter((x) => x.info.next).sort((a, b) => (a.info.next as Date).getTime() - (b.info.next as Date).getTime())

  const order = prioritize(s.debts, s.method)
  const priorityOf = new Map(order.map((d, i) => [d.id, i + 1]))
  const projections = { 'bola-de-nieve': projectPayoff(s.debts, 'bola-de-nieve'), avalancha: projectPayoff(s.debts, 'avalancha') }
  const current = projections[s.method]
  const bothFeasible = projections['bola-de-nieve'].feasible && projections.avalancha.feasible
  const savings = round2(projections['bola-de-nieve'].totalInterest - projections.avalancha.totalInterest)

  // lista: primero las activas en orden de prioridad, luego las liquidadas
  const listed = [...order, ...s.debts.filter((d) => d.balance <= 0)]

  return (
    <div className="grid gap-6">
      <Block title="Resumen">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Deuda total" value={money(totalDebt)} emphasis />
          <Stat label="Deudas activas" value={String(active.length)} note={s.debts.length > active.length ? `${s.debts.length - active.length} liquidada(s)` : undefined} />
          <Stat label="Avance de liquidación" value={formatPercent(overallProgress)} note="Respecto al saldo registrado" />
          <Stat
            label="Próximo pago"
            value={upcoming[0] ? fmtDate(upcoming[0].info.next as Date) : '—'}
            note={upcoming[0] ? `${upcoming[0].debt.name} · mínimo ${money(upcoming[0].debt.minPayment)}` : 'Registra un día de pago'}
          />
        </div>
        {s.debts.length > 0 && (
          <div className="mt-5">
            <Progress value={overallProgress} label="Avance total de liquidación" />
          </div>
        )}
        {overdue.length > 0 && (
          <div className="mt-4">
            <Notice tone="warn">
              <p className="font-semibold">Pagos vencidos</p>
              <ul className="mt-1">
                {overdue.map(({ debt, info }) => (
                  <li key={debt.id}>
                    {debt.name}: vencía el {fmtDate(info.overdueSince as Date)} y no hay un pago registrado por al menos el mínimo ({money(debt.minPayment)}).
                  </li>
                ))}
              </ul>
            </Notice>
          </div>
        )}
        {upcoming.length > 1 && (
          <details className="fin-details mt-4">
            <summary>Próximas fechas de pago</summary>
            <ul className="mt-2 divide-y divide-[var(--border)] text-sm">
              {upcoming.map(({ debt, info }) => (
                <li key={debt.id} className="flex flex-wrap justify-between gap-2 py-1.5">
                  <span className="text-[var(--text-muted)]">
                    {fmtDate(info.next as Date)} · {debt.name}
                  </span>
                  <span className="tabular-nums text-[var(--text)]">mínimo {money(debt.minPayment)}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Block>

      <div id="fin-debt-form" className="scroll-mt-28">
        <Block title={editing ? `Editar: ${editing.name}` : 'Agregar deuda'} description={editing ? 'Al cambiar el saldo, el avance se recalcula con los pagos ya registrados.' : undefined}>
          <DebtForm key={editing?.id ?? 'new'} editing={editing} onSave={save} onCancel={() => setEditingId(null)} />
        </Block>
      </div>

      <Block title="Tus deudas" description="Registrar un pago descuenta solo ese monto del saldo; los abonos extra van directo a capital.">
        {s.debts.length === 0 ? (
          <Empty>Aún no registras deudas. Agrega la primera con el formulario de arriba.</Empty>
        ) : (
          <ul className="grid gap-3">
            {listed.map((d) => (
              <DebtItem
                key={d.id}
                debt={d}
                today={today}
                currency={currency}
                priority={priorityOf.get(d.id) ?? null}
                onEdit={() => {
                  setEditingId(d.id)
                  document.getElementById('fin-debt-form')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
                }}
                onDelete={() => {
                  if (editingId === d.id) setEditingId(null)
                  setS((prev) => ({ ...prev, debts: prev.debts.filter((x) => x.id !== d.id) }))
                }}
                onPay={(kind, amount, date) => updateDebt(d.id, (x) => applyPayment(x, { id: newId(), kind, amount, date }))}
                onRemovePayment={(pid) => updateDebt(d.id, (x) => removePayment(x, pid))}
              />
            ))}
          </ul>
        )}
      </Block>

      <Block
        title="Estrategia de pago"
        description="Ambos métodos pagan el mínimo de todas las deudas y destinan el resto de tu presupuesto a una deuda prioritaria. Al liquidarla, su pago pasa a la siguiente."
      >
        <Segmented label="Método de pago" value={s.method} options={METHOD_OPTIONS} onChange={(method) => setS((prev) => ({ ...prev, method }))} />
        <p className="mt-2 text-sm text-[var(--text-muted)]">{METHOD_TEXT[s.method]}</p>

        {active.length === 0 ? (
          <div className="mt-4">
            <Empty>{s.debts.length ? 'Todas tus deudas están liquidadas.' : 'Agrega deudas para ver el orden de prioridad.'}</Empty>
          </div>
        ) : (
          <>
            <ol className="mt-4 grid gap-2">
              {order.map((d, i) => (
                <li key={d.id} className="fin-priority">
                  <span className="fin-count">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-[var(--text)]">{d.name}</span>
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    {money(d.balance)} · {formatPercent(d.annualRatePercent, 2)}
                  </span>
                  {current.feasible && current.payoffMonth[d.id] !== undefined && (
                    <span className="hidden text-xs text-[var(--text-dim)] sm:inline">≈ mes {current.payoffMonth[d.id]}</span>
                  )}
                </li>
              ))}
            </ol>

            <div className="fin-scroll mt-5">
              <table className="fin-datatable w-full text-sm">
                <thead>
                  <tr>
                    <th scope="col">Método</th>
                    <th scope="col" className="text-right">Tiempo estimado</th>
                    <th scope="col" className="text-right">Intereses estimados</th>
                    <th scope="col" className="text-right">Total a pagar</th>
                  </tr>
                </thead>
                <tbody>
                  {METHOD_OPTIONS.map((m) => {
                    const p = projections[m.value]
                    return (
                      <tr key={m.value} data-active={m.value === s.method ? '' : undefined}>
                        <td className="font-medium text-[var(--text)]">{m.label}</td>
                        {p.feasible ? (
                          <>
                            <td className="text-right tabular-nums">{describeMonths(p.months)}</td>
                            <td className="text-right tabular-nums">{money(p.totalInterest)}</td>
                            <td className="text-right tabular-nums">{money(p.totalPaid)}</td>
                          </>
                        ) : (
                          <td colSpan={3} className="text-right text-[var(--text-muted)]">
                            No se puede estimar con los pagos actuales
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4">
              {bothFeasible ? (
                <Notice>
                  Con un presupuesto de {money(current.monthlyBudget)} al mes,{' '}
                  {savings > 0
                    ? `la avalancha te ahorraría alrededor de ${money(savings)} en intereses frente a la bola de nieve.`
                    : savings < 0
                      ? `la bola de nieve pagaría ${money(-savings)} menos de intereses.`
                      : 'ambos métodos pagan prácticamente los mismos intereses.'}{' '}
                  La bola de nieve suele liquidar antes las deudas pequeñas.
                </Notice>
              ) : (
                <Notice tone="warn">
                  Con los pagos planeados ({money(current.monthlyBudget)} al mes) los intereses crecen igual o más rápido que tus pagos, así que no es posible estimar
                  cuándo terminarías. Aumenta el pago planeado de las deudas con tasa más alta.
                </Notice>
              )}
            </div>

            {bothFeasible && (
              <div className="mt-5">
                <LineChart
                  currency={currency}
                  ariaLabel="Saldo total proyectado por mes con cada método"
                  series={[
                    { label: s.method === 'avalancha' ? 'Avalancha' : 'Bola de nieve', values: current.series, tone: 'main' },
                    {
                      label: s.method === 'avalancha' ? 'Bola de nieve' : 'Avalancha',
                      values: projections[s.method === 'avalancha' ? 'bola-de-nieve' : 'avalancha'].series,
                      tone: 'soft',
                    },
                  ]}
                  xLabel={(i) => `${i}`}
                  pointLabel={(i) => (i === 0 ? 'Hoy' : `Mes ${i}`)}
                />
              </div>
            )}
          </>
        )}
      </Block>

      <Assumptions
        items={[
          'Interés mensual = saldo × (tasa anual ÷ 12). Tasas fijas, sin nuevos cargos, comisiones, IVA ni moratorios.',
          'El presupuesto mensual es la suma de los pagos planeados (o del mínimo si el planeado es menor) y se mantiene fijo.',
          'Las proyecciones se expresan en meses a partir de hoy; no se calculan fechas exactas de liquidación.',
          'Un pago se marca como vencido si, desde el vencimiento anterior, lo registrado no alcanza el pago mínimo.',
          'Tus datos se guardan solo en este navegador.',
        ]}
      />
    </div>
  )
}

export default DebtOrganizer
