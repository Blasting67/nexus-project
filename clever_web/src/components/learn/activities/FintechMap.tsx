import React, { useState } from 'react'
import { LabShell } from '../labs/LabKit'

interface MapNode {
  id: string
  group: 'itf' | 'authority'
  short: string
  name: string
  icon: string
  does: string[]
  you: string
}

const NODES: MapNode[] = [
  {
    id: 'ifc',
    group: 'itf',
    short: 'Crowdfunding',
    name: 'Instituciones de Financiamiento Colectivo',
    icon: 'fa-solid fa-people-group',
    does: ['Conectan a muchas personas que invierten con quien necesita dinero.', 'Pueden ser de deuda (prestas y te pagan intereses), de capital (te vuelves socio) o de copropiedad y regalías.'],
    you: 'Revisa que te expliquen los riesgos: si el proyecto falla, puedes perder lo que invertiste.',
  },
  {
    id: 'ifpe',
    group: 'itf',
    short: 'Billeteras digitales',
    name: 'Instituciones de Fondos de Pago Electrónico',
    icon: 'fa-solid fa-wallet',
    does: ['Guardan tu dinero en una cuenta digital y te dejan pagar y transferir sin ser un banco.', 'Emiten, administran y devuelven esos fondos cuando los pides.'],
    you: 'Comprueba que aparezca como IFPE autorizada antes de guardar ahí tu dinero.',
  },
  {
    id: 'cnbv',
    group: 'authority',
    short: 'CNBV',
    name: 'Comisión Nacional Bancaria y de Valores',
    icon: 'fa-solid fa-gavel',
    does: ['Da la autorización para operar como ITF.', 'Supervisa y sanciona: revisa su capital, su forma de gobierno, sus controles y su ciberseguridad.'],
    you: 'Busca a la plataforma en el padrón de entidades supervisadas de la CNBV.',
  },
  {
    id: 'banxico',
    group: 'authority',
    short: 'Banxico',
    name: 'Banco de México',
    icon: 'fa-solid fa-building-columns',
    does: ['Regula los sistemas de pagos y la conexión con SPEI.', 'Decide con qué activos virtuales (criptoactivos) pueden operar las instituciones autorizadas.'],
    you: 'Si una app dice operar criptoactivos "autorizados", desconfía de lo que no puedas verificar.',
  },
  {
    id: 'condusef',
    group: 'authority',
    short: 'CONDUSEF',
    name: 'Comisión Nacional para la Protección y Defensa de los Usuarios de Servicios Financieros',
    icon: 'fa-solid fa-scale-balanced',
    does: ['Vigila que los contratos sean claros y atiende tus quejas.', 'Administra el SIPRES, el registro público de instituciones financieras.'],
    you: 'Antes de depositar, busca el nombre legal de la plataforma en el SIPRES.',
  },
  {
    id: 'shcp',
    group: 'authority',
    short: 'SHCP',
    name: 'Secretaría de Hacienda y Crédito Público',
    icon: 'fa-solid fa-magnifying-glass-dollar',
    does: ['Participa en la prevención de lavado de dinero junto con las otras autoridades.'],
    you: 'Por eso las plataformas legales te piden identificarte y vigilan movimientos raros.',
  },
]

export const FintechMap: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [selected, setSelected] = useState('ifc')
  const [visited, setVisited] = useState<string[]>(['ifc'])

  const open = (id: string) => {
    setSelected(id)
    if (visited.includes(id)) return
    const next = [...visited, id]
    setVisited(next)
    if (next.length === NODES.length) onComplete?.()
  }
  const node = NODES.find((item) => item.id === selected) || NODES[0]

  const tile = (item: MapNode) => {
    const active = item.id === selected
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => open(item.id)}
        aria-pressed={active}
        className={`flex min-h-[64px] w-full items-center gap-3 rounded-2xl border-[1.5px] px-3.5 py-3 text-left transition-colors ${active ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]' : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--ink)]'}`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] ${active ? 'bg-[color-mix(in_srgb,var(--bg)_18%,transparent)]' : 'border border-[var(--rule)] text-[var(--ink)]'}`}
        >
          <i className={item.icon}></i>
        </span>
        <span className="min-w-0 flex-1 text-[14.5px] font-bold leading-tight">{item.short}</span>
        {visited.includes(item.id) && !active && <i className="fa-solid fa-check text-[12px] text-[var(--good)]"></i>}
      </button>
    )
  }

  return (
    <LabShell
      icon="fa-solid fa-sitemap"
      title="Mapa de la Ley Fintech"
      text={`Toca cada institución y cada autoridad para ver qué hace y qué te toca revisar a ti. Exploradas: ${visited.length} de ${NODES.length}.`}
      free={
        <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-dashed border-[var(--ink)] p-3 text-center">
              <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">LEY FINTECH · 2018</div>
              <div className="mt-0.5 text-[14px] font-semibold text-[var(--text)]">Crea las Instituciones de Tecnología Financiera</div>
            </div>
            <div>
              <div className="mb-2 text-[13px] font-bold text-[var(--text-muted)]">Tipos de ITF</div>
              <div className="grid gap-2.5 @sm:grid-cols-2">{NODES.filter((item) => item.group === 'itf').map(tile)}</div>
            </div>
            <div>
              <div className="mb-2 text-[13px] font-bold text-[var(--text-muted)]">Quién las vigila</div>
              <div className="grid gap-2.5 @sm:grid-cols-2">{NODES.filter((item) => item.group === 'authority').map(tile)}</div>
            </div>
          </div>
          <div key={node.id} className="lab-pop rounded-[18px] border border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_6%,var(--surface))] p-5" aria-live="polite">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--ink)] text-[17px] text-[var(--bg)]">
                <i className={node.icon}></i>
              </span>
              <div>
                <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">{node.group === 'itf' ? 'TIPO DE ITF' : 'AUTORIDAD'}</div>
                <h4 className="note-display text-[17px] font-extrabold leading-snug text-[var(--text)]">{node.name}</h4>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {node.does.map((line) => (
                <li key={line} className="flex gap-2.5 text-[15px] leading-relaxed text-[var(--text)]">
                  <i className="fa-solid fa-circle-check mt-1 text-[13px] text-[var(--ink)]"></i>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--good)]">
                <i className="fa-solid fa-user-check text-[12px]"></i>
                Lo que te toca revisar
              </div>
              <p className="mt-1 text-[14.5px] leading-relaxed text-[var(--text)]">{node.you}</p>
            </div>
          </div>
        </div>
      }
    />
  )
}
