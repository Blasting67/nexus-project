import React, { useState } from 'react'
import { DistributionBar } from './charts'
import { BUDGET_CATEGORIES, referenceAmounts, summarizeBudget, type BudgetCategory } from './calc/budget'
import { formatMoney, formatPercent, newId, parseNumber } from './calc/money'
import { isObject, isString, usePersistentState } from './calc/storage'
import type { ToolProps } from './toolTypes'
import { Assumptions, Block, Button, Empty, Field, Notice, Select, Stat } from './ui'

interface ExpenseRow {
  id: string
  name: string
  amount: string
  category: BudgetCategory
}

interface BudgetState {
  income: string
  expenses: ExpenseRow[]
}

const CATEGORY_IDS = BUDGET_CATEGORIES.map((c) => c.id) as string[]
const CATEGORY_OPTIONS = BUDGET_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))
const CATEGORY_LABEL: Record<BudgetCategory, string> = { necesidad: 'Necesidad', deseo: 'Deseo', ahorro: 'Ahorro' }

const isBudgetState = (v: unknown): v is BudgetState =>
  isObject(v) &&
  isString(v.income) &&
  Array.isArray(v.expenses) &&
  v.expenses.every((e) => isObject(e) && isString(e.id) && isString(e.name) && isString(e.amount) && CATEGORY_IDS.includes(e.category as string))

const INITIAL: BudgetState = { income: '', expenses: [] }

const BudgetCalculator: React.FC<ToolProps> = ({ currency }) => {
  const [state, setState] = usePersistentState<BudgetState>('presupuesto', INITIAL, isBudgetState)
  const [draft, setDraft] = useState<{ name: string; amount: string; category: BudgetCategory }>({ name: '', amount: '', category: 'necesidad' })
  const [draftErrors, setDraftErrors] = useState<{ name?: string; amount?: string }>({})
  const money = (v: number) => formatMoney(v, currency)

  const income = parseNumber(state.income)
  const rows = state.expenses.map((e) => ({ ...e, parsed: parseNumber(e.amount, { required: true }) }))
  const validExpenses = rows.filter((r) => r.parsed.value !== null).map((r) => ({ amount: r.parsed.value as number, category: r.category }))
  const summary = summarizeBudget(income.value ?? 0, validExpenses)
  const reference = referenceAmounts(income.value ?? 0)
  const hasIncome = (income.value ?? 0) > 0

  const updateRow = (id: string, patch: Partial<ExpenseRow>) =>
    setState((s) => ({ ...s, expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
  const removeRow = (id: string) => setState((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }))

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseNumber(draft.amount, { required: true })
    const errors = {
      name: draft.name.trim() ? undefined : 'Escribe un concepto.',
      amount: amount.error ?? (amount.value === 0 ? 'El monto debe ser mayor que cero.' : undefined),
    }
    setDraftErrors(errors)
    if (errors.name || errors.amount) return
    setState((s) => ({ ...s, expenses: [...s.expenses, { id: newId(), name: draft.name.trim(), amount: draft.amount.trim(), category: draft.category }] }))
    setDraft((d) => ({ ...d, name: '', amount: '' }))
  }

  const parts = [
    { label: 'Necesidades', value: summary.byCategory.necesidad, tone: '1' as const },
    { label: 'Deseos', value: summary.byCategory.deseo, tone: '2' as const },
    { label: 'Ahorro', value: summary.byCategory.ahorro, tone: '3' as const },
    { label: summary.available < 0 ? 'Déficit' : 'Disponible', value: Math.abs(summary.available), tone: summary.available < 0 ? ('warn' as const) : ('muted' as const) },
  ]

  return (
    <div className="grid gap-6">
      <Block title="Ingreso mensual" description="Usa tu ingreso neto: lo que realmente recibes después de impuestos y descuentos.">
        <Field
          label="Ingreso neto mensual"
          prefix="$"
          suffix={currency}
          value={state.income}
          onChange={(income) => setState((s) => ({ ...s, income }))}
          error={income.error}
          placeholder="0.00"
          className="max-w-sm"
        />
      </Block>

      <Block title="Gastos del mes" description="Clasifica cada gasto como necesidad, deseo o ahorro. Puedes editarlos directamente.">
        {rows.length === 0 ? (
          <Empty>Aún no registras gastos. Agrega el primero con el formulario de abajo.</Empty>
        ) : (
          <div className="fin-scroll">
            <table className="fin-grid-table">
              <thead>
                <tr>
                  <th scope="col">Concepto</th>
                  <th scope="col">Monto</th>
                  <th scope="col">Categoría</th>
                  <th scope="col">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <input aria-label="Concepto" className="fin-input fin-input-cell" value={r.name} onChange={(e) => updateRow(r.id, { name: e.target.value })} />
                    </td>
                    <td>
                      <input
                        aria-label={`Monto de ${r.name || 'gasto'}`}
                        inputMode="decimal"
                        className="fin-input fin-input-cell text-right tabular-nums"
                        data-invalid={r.parsed.error ? '' : undefined}
                        aria-invalid={r.parsed.error ? true : undefined}
                        title={r.parsed.error ?? undefined}
                        value={r.amount}
                        onChange={(e) => updateRow(r.id, { amount: e.target.value })}
                      />
                      {r.parsed.error && <p className="fin-error">{r.parsed.error}</p>}
                    </td>
                    <td>
                      <select
                        aria-label={`Categoría de ${r.name || 'gasto'}`}
                        className="fin-input fin-input-cell fin-select"
                        value={r.category}
                        onChange={(e) => updateRow(r.id, { category: e.target.value as BudgetCategory })}
                      >
                        {CATEGORY_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {CATEGORY_LABEL[o.value]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-right">
                      <Button variant="danger" onClick={() => removeRow(r.id)} aria-label={`Eliminar ${r.name || 'gasto'}`}>
                        Eliminar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={addExpense} noValidate className="fin-subform mt-4 grid items-start gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
          <Field label="Concepto" mode="text" value={draft.name} onChange={(name) => setDraft((d) => ({ ...d, name }))} error={draftErrors.name} placeholder="Ej. Renta" />
          <Field label="Monto" prefix="$" value={draft.amount} onChange={(amount) => setDraft((d) => ({ ...d, amount }))} error={draftErrors.amount} placeholder="0.00" />
          <Select label="Categoría" value={draft.category} options={CATEGORY_OPTIONS} onChange={(category) => setDraft((d) => ({ ...d, category }))} />
          <Button type="submit" className="sm:mt-[1.625rem]">
            Agregar gasto
          </Button>
        </form>
      </Block>

      <Block title="Resumen">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Ingresos totales" value={money(summary.income)} />
          <Stat label="Gastos totales" value={money(summary.totalExpenses)} note={hasIncome ? `${formatPercent((summary.totalExpenses / summary.income) * 100)} del ingreso` : undefined} />
          <Stat
            label="Dinero disponible"
            value={money(summary.available)}
            emphasis
            tone={summary.available < 0 ? 'warn' : 'ok'}
            note={hasIncome ? `${formatPercent(summary.availablePercent)} del ingreso` : undefined}
          />
        </div>

        {summary.available < 0 && (
          <div className="mt-4">
            <Notice tone="warn">
              Tus gastos superan tu ingreso por {money(-summary.available)}. Revisa primero los deseos y los gastos que puedes reducir.
            </Notice>
          </div>
        )}

        <div className="mt-6">
          {hasIncome || summary.totalExpenses > 0 ? (
            <DistributionBar
              parts={parts}
              total={Math.max(summary.income, summary.totalExpenses)}
              format={money}
              ariaLabel={`Distribución: necesidades ${money(summary.byCategory.necesidad)}, deseos ${money(summary.byCategory.deseo)}, ahorro ${money(summary.byCategory.ahorro)}`}
            />
          ) : (
            <Empty>Escribe tu ingreso y registra gastos para ver la distribución.</Empty>
          )}
        </div>
      </Block>

      <Block title="Comparación con la regla 50/30/20" description="Es una referencia flexible, no una regla obligatoria: ajústala a tu ciudad, tu familia y tus metas.">
        {hasIncome ? (
          <div className="fin-scroll">
            <table className="fin-datatable w-full text-sm">
              <thead>
                <tr>
                  <th scope="col">Categoría</th>
                  <th scope="col" className="text-right">Tu monto</th>
                  <th scope="col" className="text-right">Tu %</th>
                  <th scope="col" className="text-right">Referencia</th>
                  <th scope="col" className="text-right">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {BUDGET_CATEGORIES.map((c) => {
                  const delta = summary.deltaFromReference[c.id]
                  return (
                    <tr key={c.id}>
                      <td className="font-medium text-[var(--text)]">{c.label}</td>
                      <td className="text-right tabular-nums">{money(summary.byCategory[c.id])}</td>
                      <td className="text-right tabular-nums">{formatPercent(summary.percentOfIncome[c.id])}</td>
                      <td className="text-right tabular-nums">
                        {c.reference}% · {money(reference[c.id])}
                      </td>
                      <td className="text-right tabular-nums">
                        {delta === 0 ? 'Igual' : `${delta > 0 ? '+' : '−'}${formatPercent(Math.abs(delta))}`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>Escribe tu ingreso neto para comparar tu distribución con la referencia.</Empty>
        )}
      </Block>

      <Assumptions
        items={[
          'Los porcentajes se calculan sobre el ingreso neto mensual que escribiste.',
          'La diferencia está en puntos porcentuales: “+5%” significa cinco puntos más que la referencia.',
          'Tus datos se guardan solo en este navegador.',
        ]}
      />
    </div>
  )
}

export default BudgetCalculator
