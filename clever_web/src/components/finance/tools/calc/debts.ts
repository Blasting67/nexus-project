import { round2 } from './money'

export type DebtType = 'tarjeta' | 'personal' | 'automotriz' | 'hipotecario' | 'departamental' | 'otro'

export const DEBT_TYPES: Array<{ id: DebtType; label: string }> = [
  { id: 'tarjeta', label: 'Tarjeta de crédito' },
  { id: 'personal', label: 'Préstamo personal' },
  { id: 'automotriz', label: 'Crédito automotriz' },
  { id: 'hipotecario', label: 'Crédito hipotecario' },
  { id: 'departamental', label: 'Tienda departamental' },
  { id: 'otro', label: 'Otro' },
]

export type PaymentKind = 'pago' | 'abono'

export interface DebtPayment {
  id: string
  /** AAAA-MM-DD */
  date: string
  amount: number
  /** pago = pago regular del mes; abono = abono adicional a capital */
  kind: PaymentKind
}

export interface Debt {
  id: string
  name: string
  type: DebtType
  /** saldo pendiente actual */
  balance: number
  /** saldo de referencia para medir el avance (el mayor saldo registrado) */
  initialBalance: number
  annualRatePercent: number
  minPayment: number
  plannedPayment: number
  /** día del mes en que vence el pago (1–31); null si no se registró */
  dueDay: number | null
  /** AAAA-MM-DD: desde cuándo se da seguimiento a la deuda */
  createdAt: string
  payments: DebtPayment[]
}

/* ---------- fechas ---------- */

export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/** Fecha de vencimiento de un mes: si el mes no tiene ese día (p. ej. 31), se usa el último día. */
export function dueDateIn(year: number, month: number, dueDay: number): Date {
  const last = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(dueDay, last))
}

export interface DueInfo {
  /** próximo vencimiento (hoy o después) */
  next: Date | null
  /** días que faltan para el próximo vencimiento */
  daysToNext: number | null
  /** último vencimiento ya pasado que todavía no tiene el pago mínimo registrado */
  overdueSince: Date | null
}

const DAY = 24 * 60 * 60 * 1000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/**
 * Vencimientos según el día de pago registrado.
 * Un vencimiento ya pasado se considera vencido si, desde el vencimiento anterior hasta hoy,
 * los pagos registrados suman menos que el pago mínimo. Solo se evalúan vencimientos
 * posteriores a la fecha en que se empezó a dar seguimiento a la deuda.
 */
export function dueInfo(debt: Debt, today: Date): DueInfo {
  if (debt.dueDay === null || debt.balance <= 0) return { next: null, daysToNext: null, overdueSince: null }
  const t = startOfDay(today)
  const thisMonth = dueDateIn(t.getFullYear(), t.getMonth(), debt.dueDay)
  const next = thisMonth >= t ? thisMonth : dueDateIn(t.getFullYear(), t.getMonth() + 1, debt.dueDay)
  const lastPassed = thisMonth < t ? thisMonth : dueDateIn(t.getFullYear(), t.getMonth() - 1, debt.dueDay)
  const previous = dueDateIn(lastPassed.getFullYear(), lastPassed.getMonth() - 1, debt.dueDay)

  let overdueSince: Date | null = null
  const tracked = fromISODate(debt.createdAt)
  if (debt.minPayment > 0 && lastPassed >= tracked) {
    const paid = debt.payments
      .filter((p) => {
        const d = fromISODate(p.date)
        return d > previous && d <= t
      })
      .reduce((s, p) => s + p.amount, 0)
    if (paid + 0.005 < Math.min(debt.minPayment, debt.balance + paid)) overdueSince = lastPassed
  }

  return { next, daysToNext: Math.round((next.getTime() - t.getTime()) / DAY), overdueSince }
}

/* ---------- pagos ---------- */

/** Registra un pago o abono: descuenta el monto del saldo (sin bajar de cero). */
export function applyPayment(debt: Debt, payment: DebtPayment): Debt {
  const amount = round2(Math.min(payment.amount, debt.balance))
  return {
    ...debt,
    balance: round2(debt.balance - amount),
    payments: [...debt.payments, { ...payment, amount }].sort((a, b) => a.date.localeCompare(b.date)),
  }
}

/** Elimina un pago registrado y devuelve su monto al saldo. */
export function removePayment(debt: Debt, paymentId: string): Debt {
  const p = debt.payments.find((x) => x.id === paymentId)
  if (!p) return debt
  const balance = round2(debt.balance + p.amount)
  return {
    ...debt,
    balance,
    initialBalance: Math.max(debt.initialBalance, balance),
    payments: debt.payments.filter((x) => x.id !== paymentId),
  }
}

/** Avance de liquidación (0–100) respecto al mayor saldo registrado. */
export function payoffProgress(debt: Debt): number {
  if (debt.initialBalance <= 0) return debt.balance <= 0 ? 100 : 0
  return Math.min(100, Math.max(0, round2(((debt.initialBalance - debt.balance) / debt.initialBalance) * 100)))
}

/* ---------- estrategias ---------- */

export type DebtMethod = 'bola-de-nieve' | 'avalancha'

/**
 * Orden de prioridad de las deudas activas.
 *  - Bola de nieve: de menor a mayor saldo pendiente.
 *  - Avalancha: de mayor a menor tasa de interés (empates: menor saldo primero).
 */
export function prioritize(debts: Debt[], method: DebtMethod): Debt[] {
  const active = debts.filter((d) => d.balance > 0)
  return [...active].sort((a, b) =>
    method === 'bola-de-nieve'
      ? a.balance - b.balance || b.annualRatePercent - a.annualRatePercent
      : b.annualRatePercent - a.annualRatePercent || a.balance - b.balance,
  )
}

export interface PayoffProjection {
  /** false si con los pagos planeados la deuda no baja (los intereses superan los pagos) */
  feasible: boolean
  months: number
  totalInterest: number
  totalPaid: number
  /** mes en que se liquida cada deuda */
  payoffMonth: Record<string, number>
  /** saldo total al final de cada mes, empezando por el saldo actual */
  series: number[]
  monthlyBudget: number
}

const MAX_MONTHS = 600

/**
 * Proyección mes a mes con un presupuesto mensual fijo para deudas
 * (la suma de los pagos planeados, o del mínimo si el planeado es menor):
 *  1. A cada saldo se le suman los intereses del mes: saldo × (tasa anual ÷ 12).
 *  2. Se paga el mínimo de cada deuda activa.
 *  3. Lo que sobra del presupuesto se abona a la deuda prioritaria según el método.
 *  4. Cuando una deuda se liquida, su pago se suma al de la siguiente (efecto cascada).
 * Supone tasas fijas, sin nuevos cargos, comisiones ni IVA.
 */
export function projectPayoff(debts: Debt[], method: DebtMethod): PayoffProjection {
  const active = debts.filter((d) => d.balance > 0)
  const monthlyBudget = round2(active.reduce((s, d) => s + Math.max(d.plannedPayment, d.minPayment), 0))
  const order = prioritize(active, method).map((d) => d.id)
  const state = new Map(active.map((d) => [d.id, { ...d }]))
  const series = [round2(active.reduce((s, d) => s + d.balance, 0))]
  const payoffMonth: Record<string, number> = {}
  let totalInterest = 0
  let totalPaid = 0
  let month = 0

  if (active.length === 0) return { feasible: true, months: 0, totalInterest: 0, totalPaid: 0, payoffMonth, series, monthlyBudget }
  if (monthlyBudget <= 0) return { feasible: false, months: 0, totalInterest: 0, totalPaid: 0, payoffMonth, series, monthlyBudget }

  while (month < MAX_MONTHS && [...state.values()].some((d) => d.balance > 0)) {
    month++
    let budget = monthlyBudget

    for (const d of state.values()) {
      if (d.balance <= 0) continue
      const interest = round2(d.balance * (d.annualRatePercent / 100 / 12))
      d.balance = round2(d.balance + interest)
      totalInterest += interest
    }
    for (const id of order) {
      const d = state.get(id)!
      if (d.balance <= 0) continue
      const pay = round2(Math.min(d.minPayment, d.balance, budget))
      d.balance = round2(d.balance - pay)
      budget = round2(budget - pay)
      totalPaid += pay
    }
    for (const id of order) {
      if (budget <= 0) break
      const d = state.get(id)!
      if (d.balance <= 0) continue
      const pay = round2(Math.min(d.balance, budget))
      d.balance = round2(d.balance - pay)
      budget = round2(budget - pay)
      totalPaid += pay
    }
    for (const [id, d] of state) if (d.balance <= 0 && payoffMonth[id] === undefined) payoffMonth[id] = month
    series.push(round2([...state.values()].reduce((s, d) => s + d.balance, 0)))

    // si después de un año el saldo total no baja, los pagos no alcanzan a cubrir los intereses
    if (month >= 12 && series[month] >= series[month - 12]) {
      return { feasible: false, months: month, totalInterest: round2(totalInterest), totalPaid: round2(totalPaid), payoffMonth, series, monthlyBudget }
    }
  }

  const feasible = [...state.values()].every((d) => d.balance <= 0)
  return { feasible, months: month, totalInterest: round2(totalInterest), totalPaid: round2(totalPaid), payoffMonth, series, monthlyBudget }
}
