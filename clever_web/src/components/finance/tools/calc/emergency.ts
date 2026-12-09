import { round2, safeDivide } from './money'

export const EMERGENCY_PRESETS = [3, 6, 12] as const

export interface EmergencyInput {
  monthlyEssentials: number
  monthsToCover: number
  currentSavings: number
  monthlyContribution: number
}

export type EmergencyStatus =
  /** faltan datos para calcular la meta */
  | 'incompleto'
  /** el ahorro actual ya cubre la meta */
  | 'alcanzado'
  /** hay aportación: se puede estimar el tiempo */
  | 'en-progreso'
  /** no hay aportación mensual: no se puede estimar el tiempo */
  | 'sin-aportacion'

export interface EmergencyResult {
  goal: number
  remaining: number
  /** 0–100 */
  progressPercent: number
  /** meses enteros necesarios; null si no se puede estimar */
  monthsToGoal: number | null
  status: EmergencyStatus
}

/**
 * Meta = gastos esenciales × meses de cobertura
 * Faltante = max(0, meta − ahorro actual)
 * Meses = ⌈faltante ÷ aportación mensual⌉   (sin rendimientos)
 */
export function planEmergencyFund(input: EmergencyInput): EmergencyResult {
  const goal = round2(input.monthlyEssentials * input.monthsToCover)
  if (goal <= 0) return { goal: 0, remaining: 0, progressPercent: 0, monthsToGoal: null, status: 'incompleto' }

  const remaining = round2(Math.max(0, goal - input.currentSavings))
  const progressPercent = Math.min(100, round2(safeDivide(input.currentSavings, goal) * 100))

  if (remaining === 0) return { goal, remaining, progressPercent: 100, monthsToGoal: 0, status: 'alcanzado' }
  if (input.monthlyContribution <= 0) return { goal, remaining, progressPercent, monthsToGoal: null, status: 'sin-aportacion' }

  return {
    goal,
    remaining,
    progressPercent,
    monthsToGoal: Math.ceil(remaining / input.monthlyContribution),
    status: 'en-progreso',
  }
}

/** Fecha aproximada sumando meses a hoy. */
export function addMonths(from: Date, months: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth() + months, 1)
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(from.getDate(), lastDay))
  return d
}
