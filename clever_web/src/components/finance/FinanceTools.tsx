import React, { Suspense, useEffect } from 'react'
import { HUD_ICONS } from '../hud/HudIcons'
import { FINANCE_TOOLS, TOOL_BY_ID, TOOL_COMPONENTS } from './tools'
import { CURRENCIES, type CurrencyCode } from './tools/calc/money'
import { usePersistentState } from './tools/calc/storage'
import { Select } from './tools/ui'
import './tools/tools.css'
import type { FinanceTool, FinanceToolId } from './types'

const CURRENCY_CODES: string[] = CURRENCIES.map((c) => c.code)
const isCurrency = (v: unknown): v is CurrencyCode => typeof v === 'string' && CURRENCY_CODES.includes(v)
const CURRENCY_OPTIONS = CURRENCIES.map((c) => ({ value: c.code, label: c.label }))

/* ---------- índice de herramientas ---------- */

const ToolCard: React.FC<{ tool: FinanceTool; focused: boolean; onOpen: () => void }> = ({ tool, focused, onOpen }) => {
  const Icon = HUD_ICONS[tool.icon]
  const available = Boolean(TOOL_COMPONENTS[tool.id])

  return (
    <section id={`fin-tool-${tool.id}`} aria-labelledby={`fin-tool-${tool.id}-title`} data-focus={focused ? '' : undefined} className="fin-tool scroll-mt-28 p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="fin-icon h-11 w-11">
          <Icon className="h-5 w-5" />
        </span>
        {!available && <span className="fin-badge">En desarrollo</span>}
      </div>

      <h3 id={`fin-tool-${tool.id}-title`} className="mt-4 text-lg font-semibold tracking-tight text-[var(--text)]">
        {tool.name}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">{tool.description}</p>

      {available && (
        <div className="mt-auto pt-6">
          <button type="button" onClick={onOpen} className="fin-btn w-full" data-variant="primary">
            Abrir herramienta
          </button>
        </div>
      )}
    </section>
  )
}

/* ---------- espacio de trabajo de una herramienta ---------- */

const ToolWorkspace: React.FC<{ tool: FinanceTool; onBack: () => void }> = ({ tool, onBack }) => {
  const Implementation = TOOL_COMPONENTS[tool.id]
  const Icon = HUD_ICONS[tool.icon]
  const Back = HUD_ICONS.chevronLeft
  const [currency, setCurrency] = usePersistentState<CurrencyCode>('moneda', 'MXN', isCurrency)

  if (!Implementation) return null

  return (
    <div id="hud-panel-herramientas" className="fin-panel hud-fade overflow-hidden">
      <span aria-hidden="true" className="fin-panel-top" />
      <div className="relative px-5 py-6 sm:px-8 sm:py-8 xl:px-10">
        <button type="button" onClick={onBack} className="fin-text-btn inline-flex items-center gap-1.5 text-sm">
          <Back className="h-4 w-4" />
          Todas las herramientas
        </button>

        <header className="mt-5 flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="fin-icon h-12 w-12">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="fin-eyebrow">Herramienta</p>
              <h2 className="fin-title mt-1 text-[1.5rem] font-semibold leading-tight sm:text-[1.875rem]">{tool.name}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">{tool.description}</p>
            </div>
          </div>
          <Select label="Moneda" value={currency} options={CURRENCY_OPTIONS} onChange={setCurrency} className="w-full sm:w-60" />
        </header>

        <div className="mt-8">
          <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Cargando herramienta…</p>}>
            <Implementation currency={currency} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

interface FinanceToolsProps {
  focusedTool: FinanceToolId | null
  /** abre una herramienta; sin argumento vuelve al índice */
  onOpenTool: (tool?: FinanceToolId) => void
}

/** Herramientas: índice de tarjetas o, si hay una seleccionada y disponible, su espacio de trabajo. */
export const FinanceTools: React.FC<FinanceToolsProps> = ({ focusedTool, onOpenTool }) => {
  const openTool = focusedTool && TOOL_COMPONENTS[focusedTool] ? TOOL_BY_ID[focusedTool] : null

  useEffect(() => {
    if (!focusedTool || openTool) return
    document.getElementById(`fin-tool-${focusedTool}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [focusedTool, openTool])

  if (openTool) return <ToolWorkspace key={openTool.id} tool={openTool} onBack={() => onOpenTool()} />

  return (
    <div id="hud-panel-herramientas" className="fin-panel hud-fade overflow-hidden">
      <span aria-hidden="true" className="fin-panel-top" />
      <div className="relative px-5 py-7 sm:px-9 sm:py-9 xl:px-12">
        <header className="max-w-3xl">
          <p className="fin-eyebrow">Herramientas educativas</p>
          <h2 className="fin-title mt-2 text-[1.75rem] font-semibold leading-tight sm:text-[2.125rem]">Practica con tus propios números</h2>
          <p className="fin-lead mt-3">
            Calculadoras y simuladores para aplicar lo que aprendes. Funcionan solo con los datos y supuestos que tú ingresas; no usan tasas ni
            rendimientos reales, y tus datos se guardan únicamente en este navegador.
          </p>
        </header>

        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {FINANCE_TOOLS.map((tool) => (
            <ToolCard key={tool.id} tool={tool} focused={tool.id === focusedTool} onOpen={() => onOpenTool(tool.id)} />
          ))}
        </div>
      </div>
    </div>
  )
}
