import { round2 } from './money'

/** Veces por año. */
export const CONTRIBUTION_FREQUENCIES = [
  { value: 12, label: 'Mensual' },
  { value: 4, label: 'Trimestral' },
  { value: 2, label: 'Semestral' },
  { value: 1, label: 'Anual' },
] as const

export const COMPOUNDING_FREQUENCIES = [
  { value: 365, label: 'Diaria' },
  { value: 12, label: 'Mensual' },
  { value: 4, label: 'Trimestral' },
  { value: 2, label: 'Semestral' },
  { value: 1, label: 'Anual' },
] as const

export interface CompoundInput {
  /** capital inicial */
  principal: number
  /** aportación por periodo de aportación */
  contribution: number
  /** aportaciones por año */
  contributionsPerYear: number
  /** tasa nominal anual en porcentaje (p. ej. 10 = 10 %) */
  annualRatePercent: number
  /** capitalizaciones por año */
  compoundsPerYear: number
  years: number
}

export interface CompoundYear {
  year: number
  /** capital inicial + aportaciones acumuladas */
  contributed: number
  /** valor proyectado al final del año */
  balance: number
}

export interface CompoundResult {
  finalBalance: number
  totalContributed: number
  totalReturn: number
  /** tasa efectiva por periodo de aportación (decimal) */
  ratePerContributionPeriod: number
  /** tasa efectiva anual (decimal) */
  effectiveAnnualRate: number
  yearly: CompoundYear[]
}

/**
 * Tasa efectiva por periodo de aportación.
 * La tasa nominal anual r capitalizada k veces al año equivale, en un periodo de aportación
 * (f veces al año), a:  i = (1 + r/k)^(k/f) − 1
 * Así no se mezclan tasas ni frecuencias aunque aportación y capitalización sean distintas.
 */
export function periodRate(annualRatePercent: number, compoundsPerYear: number, contributionsPerYear: number): number {
  const r = annualRatePercent / 100
  if (r === 0) return 0
  return Math.pow(1 + r / compoundsPerYear, compoundsPerYear / contributionsPerYear) - 1
}

/**
 * Valor futuro con aportaciones al final de cada periodo (anualidad vencida):
 *   VF = P·(1+i)^n + A·[((1+i)^n − 1) / i]      si i > 0
 *   VF = P + A·n                                si i = 0
 * donde n = años × aportaciones por año.
 */
export function futureValue(principal: number, contribution: number, i: number, n: number): number {
  if (n <= 0) return principal
  if (i === 0) return principal + contribution * n
  const growth = Math.pow(1 + i, n)
  return principal * growth + contribution * ((growth - 1) / i)
}

export function projectCompound(input: CompoundInput): CompoundResult {
  const i = periodRate(input.annualRatePercent, input.compoundsPerYear, input.contributionsPerYear)
  const f = input.contributionsPerYear
  const years = Math.max(0, Math.floor(input.years))

  const yearly: CompoundYear[] = []
  for (let y = 0; y <= years; y++) {
    const n = y * f
    yearly.push({
      year: y,
      contributed: round2(input.principal + input.contribution * n),
      balance: round2(futureValue(input.principal, input.contribution, i, n)),
    })
  }

  const last = yearly[yearly.length - 1]
  return {
    finalBalance: last.balance,
    totalContributed: last.contributed,
    totalReturn: round2(last.balance - last.contributed),
    ratePerContributionPeriod: i,
    effectiveAnnualRate: Math.pow(1 + i, f) - 1,
    yearly,
  }
}
