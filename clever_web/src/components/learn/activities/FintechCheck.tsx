import React, { useState } from 'react'
import { LabShell } from '../labs/LabKit'

type Verdict = 'safe' | 'risky'

interface Platform {
  name: string
  kind: string
  icon: string
  promise: string
  facts: { icon: string; text: string }[]
  verdict: Verdict
  reasons: string[]
}

const PLATFORMS: Platform[] = [
  {
    name: 'Monedero Tlali',
    kind: 'Billetera digital',
    icon: 'fa-solid fa-wallet',
    promise: 'Envía y recibe dinero desde tu celular.',
    facts: [
      { icon: 'fa-solid fa-magnifying-glass', text: 'Aparece en el SIPRES como institución de fondos de pago electrónico autorizada.' },
      { icon: 'fa-solid fa-id-card', text: 'Te pide INE, CURP y una selfie para abrir tu cuenta.' },
      { icon: 'fa-solid fa-file-contract', text: 'Publica sus comisiones y su contrato.' },
    ],
    verdict: 'safe',
    reasons: ['Está registrada y la puedes verificar.', 'Aplica KYC: te pide identificarte.', 'No promete rendimientos irreales.'],
  },
  {
    name: 'RentaMax 15',
    kind: 'Fondo de inversión',
    icon: 'fa-solid fa-chart-line',
    promise: 'Gana 15% mensual garantizado, sin riesgo.',
    facts: [
      { icon: 'fa-solid fa-magnifying-glass', text: 'No aparece en el SIPRES ni en el padrón de la CNBV.' },
      { icon: 'fa-solid fa-user-plus', text: 'Te da bonos por cada amigo que invite.' },
      { icon: 'fa-solid fa-clock', text: 'Dice que la promoción termina hoy.' },
    ],
    verdict: 'risky',
    reasons: ['15% al mes es más de 400% al año: ninguna inversión legal lo garantiza.', 'Pagar por reclutar es la firma de un esquema Ponzi.', 'La prisa es una técnica de presión.'],
  },
  {
    name: 'Colecta Barrio',
    kind: 'Financiamiento colectivo',
    icon: 'fa-solid fa-people-group',
    promise: 'Presta a pequeños negocios y recibe intereses.',
    facts: [
      { icon: 'fa-solid fa-gavel', text: 'Autorizada por la CNBV como institución de financiamiento colectivo.' },
      { icon: 'fa-solid fa-triangle-exclamation', text: 'Te avisa que si un negocio no paga, puedes perder tu dinero.' },
      { icon: 'fa-solid fa-percent', text: 'Rendimiento estimado de 12% a 16% al año, no garantizado.' },
    ],
    verdict: 'safe',
    reasons: ['Tiene autorización verificable.', 'Te explica los riesgos en lugar de esconderlos.', 'Su rendimiento es alto pero razonable y no garantizado.'],
  },
  {
    name: 'CriptoJefe Elite',
    kind: 'Señales de trading',
    icon: 'fa-solid fa-robot',
    promise: 'Nuestro algoritmo nunca pierde.',
    facts: [
      { icon: 'fa-solid fa-money-bill', text: 'Solo acepta depósitos en efectivo o a la cuenta personal de un asesor.' },
      { icon: 'fa-solid fa-user-secret', text: 'No te pide ninguna identificación.' },
      { icon: 'fa-solid fa-comments', text: 'Todo se maneja por un grupo de mensajes.' },
    ],
    verdict: 'risky',
    reasons: ['Ningún sistema "nunca pierde".', 'Sin KYC ni AML no hay a quién reclamar.', 'Depositar a una cuenta personal es una alerta grave.'],
  },
  {
    name: 'PrestaYa Rayo',
    kind: 'Préstamos en minutos',
    icon: 'fa-solid fa-bolt',
    promise: '"Somos una Fintech regulada": préstamo sin buró en 10 minutos.',
    facts: [
      { icon: 'fa-solid fa-magnifying-glass', text: 'No encuentras su nombre en el SIPRES.' },
      { icon: 'fa-solid fa-address-book', text: 'La app pide acceso a todos tus contactos y fotos.' },
      { icon: 'fa-solid fa-file-circle-question', text: 'No muestra su costo anual total.' },
    ],
    verdict: 'risky',
    reasons: ['Decir "Fintech" no es estar autorizada: no se puede verificar.', 'Pedir tus contactos suele usarse para cobranza abusiva.', 'Sin costo total visible no sabes cuánto pagarás.'],
  },
  {
    name: 'Ahorro Nido',
    kind: 'Inversión en CETES',
    icon: 'fa-solid fa-landmark',
    promise: 'Invierte en CETES desde $100 con reinversión automática.',
    facts: [
      { icon: 'fa-solid fa-gavel', text: 'Opera a través de una casa de bolsa supervisada por la CNBV.' },
      { icon: 'fa-solid fa-chart-simple', text: 'El rendimiento cambia con la tasa de los CETES; no promete cifras fijas.' },
      { icon: 'fa-solid fa-id-card', text: 'Te pide identificarte para abrir la cuenta.' },
    ],
    verdict: 'safe',
    reasons: ['Está en el sistema financiero formal y supervisado.', 'Rendimiento variable y realista.', 'Aplica KYC.'],
  },
]

export const FintechCheck: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Verdict[]>([])
  const finished = answers.length === PLATFORMS.length
  const current = PLATFORMS[Math.min(index, PLATFORMS.length - 1)]
  const picked = answers[index]
  const score = answers.filter((answer, answerIndex) => answer === PLATFORMS[answerIndex].verdict).length

  const choose = (verdict: Verdict) => {
    if (picked) return
    setAnswers((list) => [...list, verdict])
  }

  const restart = () => {
    setAnswers([])
    setIndex(0)
  }

  return (
    <LabShell
      icon="fa-solid fa-user-shield"
      title="¿Está autorizada?"
      text="Revisa cada plataforma y decide si le confiarías tu dinero. Todas son ficticias, pero las señales son las mismas que verás en la vida real."
      free={
        finished && index >= PLATFORMS.length ? (
          <div className="lab-pop space-y-4 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--ink)] text-[28px] text-[var(--bg)]">
              <i className={`fa-solid ${score === PLATFORMS.length ? 'fa-trophy' : 'fa-shield-halved'}`}></i>
            </div>
            <div className="note-display note-num text-[28px] font-black text-[var(--text)]">
              {score} de {PLATFORMS.length}
            </div>
            <p className="mx-auto max-w-[52ch] text-[15.5px] leading-relaxed text-[var(--text)]">
              {score === PLATFORMS.length
                ? 'Detectaste todas las señales. Recuerda: registro verificable, identificación obligatoria y promesas realistas.'
                : 'Repasa las señales: registro que puedas comprobar, que te pidan identificarte y que no te garanticen rendimientos altos sin riesgo.'}
            </p>
            <button type="button" onClick={restart} className="note-btn note-btn-line !h-11 !px-5 text-[15px]">
              <i className="fa-solid fa-rotate-left text-[12px]"></i>
              Jugar otra vez
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="note-num text-[13px] font-bold text-[var(--text-muted)]">
                Plataforma {index + 1} de {PLATFORMS.length}
              </span>
              <div className="flex gap-1.5" aria-hidden="true">
                {PLATFORMS.map((item, itemIndex) => {
                  const answer = answers[itemIndex]
                  const tone = !answer ? 'bg-[var(--paper-2)]' : answer === item.verdict ? 'bg-[var(--good)]' : 'bg-[var(--bad)]'
                  return <span key={item.name} className={`h-2 w-6 rounded-full ${tone}`}></span>
                })}
              </div>
            </div>
            <article key={current.name} className="lab-pop rounded-[20px] border border-[var(--rule)] bg-[var(--surface)] p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--rule)] bg-[var(--paper)] text-[18px] text-[var(--ink)]">
                  <i className={current.icon}></i>
                </span>
                <div>
                  <div className="note-display text-[19px] font-black text-[var(--text)]">{current.name}</div>
                  <div className="text-[13px] font-semibold text-[var(--text-muted)]">{current.kind}</div>
                </div>
              </div>
              <p className="note-display mt-4 rounded-xl bg-[var(--paper)] px-4 py-3 text-[16.5px] font-bold text-[var(--text)]">«{current.promise}»</p>
              <ul className="mt-4 space-y-2">
                {current.facts.map((fact) => (
                  <li key={fact.text} className="flex gap-3 text-[15px] leading-relaxed text-[var(--text)]">
                    <i className={`${fact.icon} mt-1 w-4 shrink-0 text-center text-[13px] text-[var(--ink)]`}></i>
                    <span>{fact.text}</span>
                  </li>
                ))}
              </ul>
            </article>
            {!picked ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => choose('safe')}
                  className="flex items-center justify-center gap-2 rounded-2xl border-[1.5px] border-[var(--rule)] bg-[var(--surface)] py-3.5 text-[15.5px] font-bold text-[var(--text)] transition-colors hover:border-[var(--good)] hover:text-[var(--good)]"
                >
                  <i className="fa-solid fa-shield-halved"></i>
                  Confiable
                </button>
                <button
                  type="button"
                  onClick={() => choose('risky')}
                  className="flex items-center justify-center gap-2 rounded-2xl border-[1.5px] border-[var(--rule)] bg-[var(--surface)] py-3.5 text-[15.5px] font-bold text-[var(--text)] transition-colors hover:border-[var(--bad)] hover:text-[var(--bad)]"
                >
                  <i className="fa-solid fa-triangle-exclamation"></i>
                  Sospechosa
                </button>
              </div>
            ) : (
              <div
                className={`lab-pop rounded-[18px] border-[1.5px] p-4 ${picked === current.verdict ? 'border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_9%,var(--surface))]' : 'border-[var(--bad)] bg-[color-mix(in_srgb,var(--bad)_8%,var(--surface))]'}`}
                aria-live="polite"
              >
                <div className="flex items-center gap-2 text-[15.5px] font-extrabold" style={{ color: picked === current.verdict ? 'var(--good)' : 'var(--bad)' }}>
                  <i className={`fa-solid ${picked === current.verdict ? 'fa-circle-check' : 'fa-circle-xmark'}`}></i>
                  {picked === current.verdict ? 'Bien visto.' : 'Ojo.'} Es {current.verdict === 'safe' ? 'confiable' : 'sospechosa'}.
                </div>
                <ul className="mt-2 space-y-1.5">
                  {current.reasons.map((reason) => (
                    <li key={reason} className="flex gap-2.5 text-[14.5px] leading-relaxed text-[var(--text)]">
                      <i className="fa-solid fa-angle-right mt-1.5 text-[11px] text-[var(--ink)]"></i>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (index === PLATFORMS.length - 1) onComplete?.()
                      setIndex((value) => value + 1)
                    }}
                    className="note-btn note-btn-ink !h-10 !px-5 text-[14px]"
                  >
                    {index === PLATFORMS.length - 1 ? 'Ver resultado' : 'Siguiente'}
                    <i className="fa-solid fa-arrow-right text-[12px]"></i>
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      }
    />
  )
}
