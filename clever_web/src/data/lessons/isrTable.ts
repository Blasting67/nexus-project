export interface IsrBracket {
  lower: number
  upper: number | null
  fixed: number
  rate: number
}

export const ISR_MONTHLY_2026: IsrBracket[] = [
  { lower: 0.01, upper: 844.59, fixed: 0, rate: 0.0192 },
  { lower: 844.6, upper: 7168.51, fixed: 16.22, rate: 0.064 },
  { lower: 7168.52, upper: 12598.02, fixed: 420.95, rate: 0.1088 },
  { lower: 12598.03, upper: 14644.64, fixed: 1011.68, rate: 0.16 },
  { lower: 14644.65, upper: 17533.64, fixed: 1339.14, rate: 0.1792 },
  { lower: 17533.65, upper: 35362.83, fixed: 1856.84, rate: 0.2136 },
  { lower: 35362.84, upper: 55736.68, fixed: 5665.16, rate: 0.2352 },
  { lower: 55736.69, upper: 106410.5, fixed: 10457.09, rate: 0.3 },
  { lower: 106410.51, upper: 141880.66, fixed: 25659.23, rate: 0.32 },
  { lower: 141880.67, upper: 425641.99, fixed: 37009.69, rate: 0.34 },
  { lower: 425642, upper: null, fixed: 133488.54, rate: 0.35 },
]

export const ISR_TABLE_SOURCE = 'tarifa mensual 2026 del Anexo 8 de la RMF 2026 (DOF 28/12/2025)'

export interface IsrResult {
  bracketIndex: number
  bracket: IsrBracket
  excess: number
  marginal: number
  tax: number
  effectiveRate: number
}

const round2 = (value: number) => Math.round(value * 100) / 100

export const findBracketIndex = (income: number) => {
  for (let index = ISR_MONTHLY_2026.length - 1; index >= 0; index--) {
    if (income >= ISR_MONTHLY_2026[index].lower) return index
  }
  return 0
}

export const computeMonthlyIsr = (income: number): IsrResult => {
  const safe = Math.max(0, income)
  const bracketIndex = findBracketIndex(safe)
  const bracket = ISR_MONTHLY_2026[bracketIndex]
  const excess = safe > 0 ? round2(safe - bracket.lower) : 0
  const marginal = round2(excess * bracket.rate)
  const tax = safe > 0 ? round2(marginal + bracket.fixed) : 0
  return { bracketIndex, bracket, excess, marginal, tax, effectiveRate: safe > 0 ? tax / safe : 0 }
}
