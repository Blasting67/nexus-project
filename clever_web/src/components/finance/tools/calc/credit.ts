import { round2 } from './money'

export interface CreditInput {
  amount: number
  /** tasa de interés anual en porcentaje */
  annualRatePercent: number
  months: number
  /** comisión por apertura en porcentaje del monto (opcional) */
  openingFeePercent: number
}

export interface AmortizationRow {
  number: number
  payment: number
  interest: number
  principal: number
  balance: number
}

export interface CreditResult {
  monthlyPayment: number
  totalInterest: number
  /** suma de todas las mensualidades */
  totalPayments: number
  openingFee: number
  /** mensualidades + comisión */
  totalCost: number
  schedule: AmortizationRow[]
}

/**
 * Mensualidad fija (sistema francés):
 *   PMT = M · i / (1 − (1 + i)^−n),  con i = tasa anual / 12
 *   PMT = M / n                       si i = 0
 */
export function monthlyPayment(amount: number, annualRatePercent: number, months: number): number {
  if (months <= 0) return 0
  const i = annualRatePercent / 100 / 12
  if (i === 0) return amount / months
  return (amount * i) / (1 - Math.pow(1 + i, -months))
}

/**
 * Tabla de amortización con montos redondeados a centavos.
 * La última mensualidad se ajusta para que el saldo termine exactamente en cero.
 */
export function simulateCredit(input: CreditInput): CreditResult {
  const { amount, months } = input
  const i = input.annualRatePercent / 100 / 12
  const payment = round2(monthlyPayment(amount, input.annualRatePercent, months))

  const schedule: AmortizationRow[] = []
  let balance = round2(amount)
  for (let k = 1; k <= months && balance > 0; k++) {
    const interest = round2(balance * i)
    let principal = round2(payment - interest)
    let rowPayment = payment
    if (k === months || principal >= balance) {
      principal = balance
      rowPayment = round2(principal + interest)
    }
    balance = round2(balance - principal)
    schedule.push({ number: k, payment: rowPayment, interest, principal, balance })
  }

  const totalInterest = round2(schedule.reduce((s, r) => s + r.interest, 0))
  const totalPayments = round2(schedule.reduce((s, r) => s + r.payment, 0))
  const openingFee = round2((amount * input.openingFeePercent) / 100)

  return {
    monthlyPayment: payment,
    totalInterest,
    totalPayments,
    openingFee,
    totalCost: round2(totalPayments + openingFee),
    schedule,
  }
}
