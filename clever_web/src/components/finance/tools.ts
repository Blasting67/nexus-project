import { lazy } from 'react'
import type React from 'react'
import type { ToolProps } from './tools/toolTypes'
import type { FinanceTool, FinanceToolId } from './types'

/** Herramientas de la sección, en el orden en que se muestran. */
export const FINANCE_TOOLS: FinanceTool[] = [
  {
    id: 'budget',
    name: 'Calculadora de presupuesto',
    icon: 'calculator',
    description: 'Registra tu ingreso neto y tus gastos, clasifícalos y compara tu distribución con la referencia 50/30/20.',
    features: ['Gastos por necesidad, deseo o ahorro', 'Dinero disponible y porcentajes', 'Comparación con 50/30/20'],
    status: 'disponible',
  },
  {
    id: 'compound',
    name: 'Calculadora de interés compuesto',
    icon: 'trendUp',
    description: 'Proyecta cómo crece un capital con aportaciones periódicas y la tasa que tú supongas.',
    features: ['Frecuencias de aportación y capitalización', 'Capital final y rendimiento', 'Gráfica de crecimiento'],
    status: 'disponible',
  },
  {
    id: 'credit',
    name: 'Simulador de créditos',
    icon: 'card',
    description: 'Estima la mensualidad, los intereses y el total a pagar, y compara plazos y tasas.',
    features: ['Mensualidad fija', 'Comparación de escenarios', 'Tabla de amortización'],
    status: 'disponible',
  },
  {
    id: 'emergency',
    name: 'Calculadora de fondo de emergencia',
    icon: 'shield',
    description: 'Calcula tu meta según tus gastos esenciales, cuánto te falta y en cuánto tiempo puedes reunirla.',
    features: ['Cobertura de 3, 6, 12 meses o personalizada', 'Avance de la meta', 'Tiempo estimado'],
    status: 'disponible',
  },
  {
    id: 'debts',
    name: 'Organizador de deudas',
    icon: 'layers',
    description: 'Registra tus deudas y pagos, vigila tus fechas y compara los métodos bola de nieve y avalancha.',
    features: ['Pagos y abonos extra', 'Fechas próximas y vencidas', 'Bola de nieve vs. avalancha'],
    status: 'disponible',
  },
  {
    id: 'investment',
    name: 'Simulador de inversiones',
    icon: 'bars',
    description: '¡Práctica tus inversiones mediante tendencias populares de la vida real!',
    features: [],
    status: 'en-desarrollo',
  },
]

export const TOOL_BY_ID: Record<FinanceToolId, FinanceTool> = Object.fromEntries(
  FINANCE_TOOLS.map((t) => [t.id, t]),
) as Record<FinanceToolId, FinanceTool>

/**
 * Implementaciones de las herramientas (se cargan solo al abrirlas).
 * Las que no aparezcan aquí se muestran como "En desarrollo" y no se pueden abrir.
 */
export const TOOL_COMPONENTS: Partial<Record<FinanceToolId, React.ComponentType<ToolProps>>> = {
  budget: lazy(() => import('./tools/BudgetCalculator')),
  compound: lazy(() => import('./tools/CompoundCalculator')),
  credit: lazy(() => import('./tools/CreditSimulator')),
  emergency: lazy(() => import('./tools/EmergencyFundCalculator')),
  debts: lazy(() => import('./tools/DebtOrganizer')),
}
