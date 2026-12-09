import { useEffect, useState } from 'react'

/**
 * Persistencia local de las herramientas (no hay backend para estas funciones).
 * Cada herramienta guarda sus datos en su propia clave:
 *   clever.finanzas.v1.<herramienta>
 * Si el almacenamiento no está disponible o los datos guardados no son válidos, se usan los valores iniciales.
 */
const PREFIX = 'clever.finanzas.v1.'

export function readStored<T>(key: string, initial: T, isValid: (v: unknown) => v is T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    if (!raw) return initial
    const parsed: unknown = JSON.parse(raw)
    return isValid(parsed) ? parsed : initial
  } catch {
    return initial
  }
}

export function usePersistentState<T>(key: string, initial: T, isValid: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(() => readStored(key, initial, isValid))

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
    } catch {
      /* almacenamiento lleno o bloqueado: la herramienta sigue funcionando sin guardar */
    }
  }, [key, value])

  return [value, setValue] as const
}

/* validadores sencillos */
export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const isString = (v: unknown): v is string => typeof v === 'string'
export const hasStrings = (v: unknown, keys: string[]): v is Record<string, string> =>
  isObject(v) && keys.every((k) => isString(v[k]))
