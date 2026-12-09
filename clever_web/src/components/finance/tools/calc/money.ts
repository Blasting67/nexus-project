/** Utilidades numéricas y de formato compartidas por las herramientas. */

export type CurrencyCode = 'MXN' | 'USD' | 'EUR'

export const CURRENCIES: Array<{ code: CurrencyCode; label: string }> = [
  { code: 'MXN', label: 'Peso mexicano (MXN)' },
  { code: 'USD', label: 'Dólar estadounidense (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
]

/** Redondeo monetario a centavos, consistente en todas las herramientas. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

const formatters = new Map<string, Intl.NumberFormat>()

/** Formato monetario mexicano: $12,345.67 (MXN), USD 12,345.67, EUR 12,345.67. */
export function formatMoney(value: number, currency: CurrencyCode = 'MXN'): string {
  const key = currency
  let fmt = formatters.get(key)
  if (!fmt) {
    fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 })
    formatters.set(key, fmt)
  }
  return fmt.format(round2(Number.isFinite(value) ? value : 0))
}

/** Porcentaje con un decimal: 12.5% */
export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '—'
  return `${value.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: decimals })}%`
}

export interface ParseOptions {
  /** valor mínimo permitido (por defecto 0: no se aceptan negativos) */
  min?: number
  max?: number
  /** si es obligatorio, el campo vacío es un error */
  required?: boolean
  /** solo enteros */
  integer?: boolean
}

export type ParseResult = { value: number | null; error: string | null }

/**
 * Convierte el texto de un campo a número y valida.
 * Acepta separadores de miles con coma ("1,500.50"). Un campo vacío devuelve value = null.
 */
export function parseNumber(raw: string, { min = 0, max, required = false, integer = false }: ParseOptions = {}): ParseResult {
  const text = raw.trim().replace(/,/g, '').replace(/\s/g, '')
  if (text === '') return { value: null, error: required ? 'Este campo es obligatorio.' : null }
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(text)) return { value: null, error: 'Escribe solo números.' }
  const value = Number(text)
  if (!Number.isFinite(value)) return { value: null, error: 'Escribe un número válido.' }
  if (integer && !Number.isInteger(value)) return { value: null, error: 'Escribe un número entero.' }
  if (value < min) return { value: null, error: min === 0 ? 'No puede ser negativo.' : `El mínimo es ${min}.` }
  if (max !== undefined && value > max) return { value: null, error: `El máximo es ${max.toLocaleString('es-MX')}.` }
  return { value, error: null }
}

/** División segura: devuelve `fallback` si el divisor es 0 o no es finito. */
export function safeDivide(a: number, b: number, fallback = 0): number {
  return b === 0 || !Number.isFinite(b) ? fallback : a / b
}

/** Suma redondeada a centavos. */
export function sumMoney(values: number[]): number {
  return round2(values.reduce((acc, v) => acc + v, 0))
}

/** Identificador simple para filas creadas por el usuario. */
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
