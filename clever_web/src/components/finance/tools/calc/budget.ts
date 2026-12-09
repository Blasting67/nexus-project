import { round2, safeDivide, sumMoney } from './money'

export type BudgetCategory = 'necesidad' | 'deseo' | 'ahorro'

export const BUDGET_CATEGORIES: Array<{ id: BudgetCategory; label: string; reference: number }> = [
  { id: 'necesidad', label: 'Necesidades', reference: 50 },
  { id: 'deseo', label: 'Deseos', reference: 30 },
  { id: 'ahorro', label: 'Ahorro', reference: 20 },
]

export interface BudgetExpense {
  amount: number
  category: BudgetCategory
}

export interface BudgetSummary {
  income: number
  totalExpenses: number
  /** ingreso − gastos (negativo si hay déficit) */
  available: number
  byCategory: Record<BudgetCategory, number>
  /** porcentaje del ingreso destinado a cada categoría (0 si no hay ingreso) */
  percentOfIncome: Record<BudgetCategory, number>
  /** porcentaje del ingreso que queda disponible */
  availablePercent: number
  /** diferencia en puntos porcentuales respecto a la referencia 50/30/20 */
  deltaFromReference: Record<BudgetCategory, number>
}

/** Resume un presupuesto mensual. Todo se expresa sobre el ingreso neto. */
export function summarizeBudget(income: number, expenses: BudgetExpense[]): BudgetSummary {
  const byCategory: Record<BudgetCategory, number> = { necesidad: 0, deseo: 0, ahorro: 0 }
  for (const e of expenses) byCategory[e.category] = round2(byCategory[e.category] + e.amount)

  const totalExpenses = sumMoney(expenses.map((e) => e.amount))
  const available = round2(income - totalExpenses)
  const pct = (v: number) => round2(safeDivide(v, income) * 100)

  const percentOfIncome = {
    necesidad: pct(byCategory.necesidad),
    deseo: pct(byCategory.deseo),
    ahorro: pct(byCategory.ahorro),
  }
  const deltaFromReference = Object.fromEntries(
    BUDGET_CATEGORIES.map((c) => [c.id, round2(percentOfIncome[c.id] - c.reference)]),
  ) as Record<BudgetCategory, number>

  return {
    income,
    totalExpenses,
    available,
    byCategory,
    percentOfIncome,
    availablePercent: pct(available),
    deltaFromReference,
  }
}

/** Monto sugerido por la referencia 50/30/20 para cada categoría. */
export function referenceAmounts(income: number): Record<BudgetCategory, number> {
  return {
    necesidad: round2(income * 0.5),
    deseo: round2(income * 0.3),
    ahorro: round2(income * 0.2),
  }
}
