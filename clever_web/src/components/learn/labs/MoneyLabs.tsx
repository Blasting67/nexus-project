import React, { useMemo, useState } from 'react'
import { futureValue } from '../../finance/tools/calc/compound'
import { CompoundFormulaBoard, InflationFormulaBoard } from './FormulaSketch'
import { LabChallenge, LabShell, LabSlider, LabStat, StepPlayer, type LabStep } from './LabKit'
import { LabLineChart } from './LabLineChart'
import { fmt, fmtInt } from './labFormat'

const BASKET_PRICE = 100
const BASKET_ICONS = 10

const BasketGrid: React.FC<{ baskets: number; perIcon: number }> = ({ baskets, perIcon }) => (
  <div className="grid grid-cols-5 gap-2 sm:gap-3" aria-hidden="true">
    {Array.from({ length: BASKET_ICONS }, (_, index) => {
      const fill = Math.max(0, Math.min(1, baskets / perIcon - index))
      return (
        <div key={index} className="relative flex aspect-square items-center justify-center border border-[var(--rule)] bg-[var(--paper)]">
          <i className="fa-solid fa-basket-shopping text-[clamp(18px,4.2vw,30px)] text-[var(--paper-2)]"></i>
          <span className="lab-anim absolute inset-0 flex items-center justify-center overflow-hidden" style={{ clipPath: `inset(${(1 - fill) * 100}% 0 0 0)` }}>
            <i className="fa-solid fa-basket-shopping text-[clamp(18px,4.2vw,30px)] text-[var(--ink)]"></i>
          </span>
        </div>
      )
    })}
  </div>
)

interface InflationState {
  year: number
  price: number
  baskets: number
  real: number
}

const INFLATION_STEPS: LabStep<InflationState>[] = (() => {
  const steps: LabStep<InflationState>[] = []
  const money = 10000
  const rate = 0.04
  for (let year = 0; year <= 5; year++) {
    const price = BASKET_PRICE * Math.pow(1 + rate, year)
    const baskets = money / price
    const real = money / Math.pow(1 + rate, year)
    steps.push({
      title: year === 0 ? 'Hoy: $10,000 en tu cuenta' : `Año ${year}: los precios subieron 4%`,
      text:
        year === 0
          ? 'Una canasta de despensa cuesta $100. Con tus $10,000 te alcanza para 100 canastas. Tu cuenta paga 0%.'
          : `La canasta ya cuesta $${fmt(price)}. Tu saldo sigue en $10,000, pero solo te alcanza para ${fmt(baskets, 1)} canastas.`,
      line: year === 0 ? 0 : year === 1 ? 1 : 2,
      state: { year, price, baskets, real },
    })
  }
  const last = steps[steps.length - 1].state
  steps.push({
    title: 'El ladrón invisible',
    text: `En 5 años perdiste ${fmt(100 - last.baskets, 1)} canastas sin que tu saldo bajara un solo peso. Tus $10,000 ahora compran lo que $${fmtInt(last.real)} compraban al inicio.`,
    line: 3,
    state: last,
  })
  return steps
})()

const INFLATION_CODE = ['dinero = $10,000  ·  inflación = 4% anual', 'precio = $100 × (1 + 0.04)^{año}', 'canastas = dinero ÷ precio', 'poder de compra = dinero ÷ (1 + 0.04)^{año}']

const InflationVisual: React.FC<{ state: InflationState }> = ({ state }) => (
  <div className="grid gap-4 @xl:grid-cols-[minmax(0,1fr)_220px] @xl:items-center">
    <BasketGrid baskets={state.baskets} perIcon={10} />
    <div className="grid grid-cols-2 gap-3 @xl:grid-cols-1">
      <LabStat label="Precio de la canasta" value={`$${fmt(state.price)}`} sub={state.year === 0 ? 'Hoy' : `Año ${state.year}`} tone={state.year === 0 ? 'ink' : 'warn'} />
      <LabStat label="Te alcanza para" value={`${fmt(state.baskets, 1)}`} sub="canastas con $10,000" tone={state.year === 0 ? 'ink' : 'bad'} />
    </div>
  </div>
)

export const InflationLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [money, setMoney] = useState(10000)
  const [inflation, setInflationValue] = useState(4.5)
  const [rate, setRateValue] = useState(0)
  const [years, setYears] = useState(10)
  const [solvedOnce, setSolvedOnce] = useState(false)

  const evaluate = (nextInflation: number, nextRate: number) => {
    if (solvedOnce || nextInflation < 3 || nextRate < nextInflation) return
    setSolvedOnce(true)
    onComplete?.()
  }
  const setInflation = (value: number) => {
    setInflationValue(value)
    evaluate(value, rate)
  }
  const setRate = (value: number) => {
    setRateValue(value)
    evaluate(inflation, value)
  }

  const data = useMemo(() => {
    const nominal: number[] = []
    const real: number[] = []
    for (let year = 0; year <= years; year++) {
      const balance = money * Math.pow(1 + rate / 100, year)
      nominal.push(balance)
      real.push(balance / Math.pow(1 + inflation / 100, year))
    }
    return { nominal, real }
  }, [money, inflation, rate, years])

  const finalNominal = data.nominal[data.nominal.length - 1]
  const finalReal = data.real[data.real.length - 1]
  const change = finalReal / money - 1
  const inBand = inflation >= 2 && inflation <= 4

  return (
    <LabShell
      icon="fa-solid fa-user-secret"
      title="El ladrón invisible"
      text="Mira cómo la inflación se lleva tu poder de compra aunque tu saldo no baje. Después mueve los controles y busca cómo protegerte."
      steps={
        <StepPlayer
          steps={INFLATION_STEPS}
          code={INFLATION_CODE}
          render={(state) => <InflationVisual state={state} />}
          renderFormula={(state, stepIndex) => (
            <InflationFormulaBoard
              year={state.year}
              price={state.price}
              baskets={state.baskets}
              real={state.real}
              activeLine={INFLATION_STEPS[stepIndex].line}
            />
          )}
        />
      }
      free={
        <div className="space-y-5">
          <div className="grid gap-5 @2xl:grid-cols-2">
            <LabSlider label="Dinero que guardas" value={money} min={1000} max={100000} step={1000} onChange={setMoney} display={`$${fmtInt(money)}`} />
            <LabSlider
              label="Inflación anual"
              value={inflation}
              min={0}
              max={15}
              step={0.5}
              onChange={setInflation}
              display={`${fmt(inflation, 1)}%`}
              hint={inBand ? 'Dentro de la meta de Banxico (2% a 4%).' : inflation > 4 ? 'Por arriba de la meta de Banxico (2% a 4%).' : 'Por debajo de la meta de Banxico (2% a 4%).'}
            />
            <LabSlider label="Lo que te paga tu cuenta al año" value={rate} min={0} max={15} step={0.5} onChange={setRate} display={`${fmt(rate, 1)}%`} />
            <LabSlider label="Años" value={years} min={1} max={30} onChange={setYears} display={`${years} ${years === 1 ? 'año' : 'años'}`} />
          </div>
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
            <LabLineChart
              ariaLabel={`Saldo y poder de compra durante ${years} años`}
              xLabel="Año"
              baseline={{ value: money, label: 'Lo que pusiste' }}
              series={[
                { label: 'Saldo en tu cuenta', color: 'var(--ink)', values: data.nominal },
                { label: 'Lo que realmente puede comprar (pesos de hoy)', color: change >= 0 ? 'var(--good)' : 'var(--bad)', values: data.real, dashed: true },
              ]}
            />
          </div>
          <div className="grid gap-3 @xl:grid-cols-3">
            <LabStat label="Saldo en tu cuenta" value={`$${fmtInt(finalNominal)}`} sub={`Dentro de ${years} ${years === 1 ? 'año' : 'años'}`} />
            <LabStat label="Lo que compra en pesos de hoy" value={`$${fmtInt(finalReal)}`} tone={change >= 0 ? 'good' : 'bad'} />
            <LabStat label="Cambio en tu poder de compra" value={`${change >= 0 ? '+' : '−'}${fmt(Math.abs(change) * 100, 1)}%`} tone={change >= 0 ? 'good' : 'bad'} />
          </div>
          <LabChallenge
            title="Protege tu dinero"
            text="Deja la inflación en 3% o más y encuentra la tasa mínima que debe pagarte tu cuenta para que tu poder de compra no baje."
            solved={solvedOnce}
            successText="Lo lograste: si tu dinero rinde al menos lo mismo que la inflación, conservas tu poder de compra. Todo lo que rinda arriba de eso es ganancia real."
          />
        </div>
      }
    />
  )
}

interface CompoundState {
  year: number
  simple: number[]
  compound: number[]
}

const BASE = 10000
const RATE = 0.06

const COMPOUND_STEPS: LabStep<CompoundState>[] = (() => {
  const simple: number[] = []
  const compound: number[] = []
  const steps: LabStep<CompoundState>[] = [
    {
      title: 'Pones $10,000 al 6% anual',
      text: 'Abrimos dos cuentas iguales: una paga interés simple y la otra reinvierte los intereses. Veamos qué pasa en 3 años.',
      line: 0,
      state: { year: 0, simple: [], compound: [] },
    },
  ]
  let balance = BASE
  for (let year = 1; year <= 3; year++) {
    const interest = Math.round(balance * RATE * 100) / 100
    simple.push(BASE * RATE)
    compound.push(interest)
    balance = Math.round((balance + interest) * 100) / 100
    const extra = Math.round((interest - BASE * RATE) * 100) / 100
    steps.push({
      title: `Año ${year}`,
      text:
        year === 1
          ? 'El primer año las dos ganan lo mismo: $10,000 × 0.06 = $600. La simple separa sus $600; la compuesta los suma al capital.'
          : `La simple vuelve a ganar $600. La compuesta calcula sobre $${fmt(balance - interest)} y gana $${fmt(interest)}: $${fmt(extra)} son interés sobre interés.`,
      line: year + 1,
      state: { year, simple: [...simple], compound: [...compound] },
    })
  }
  steps.push({
    title: 'Resultado a 3 años',
    text: `Simple: $11,800. Compuesto: $${fmt(balance)}. La diferencia de $${fmt(balance - 11800)} salió solo de reinvertir. Con más años y tasas más altas, la brecha se vuelve enorme.`,
    line: 5,
    state: { year: 3, simple: [...simple], compound: [...compound] },
  })
  return steps
})()

const COMPOUND_CODE = [
  'Capital: $10,000  ·  tasa: 6% (0.06)',
  'Simple: interés de cada año = $10,000 × 0.06 = $600',
  'Compuesto, año 1: $10,000 × 0.06 = $600, saldo $10,600',
  'Compuesto, año 2: $10,600 × 0.06 = $636, saldo $11,236',
  'Compuesto, año 3: $11,236 × 0.06 = $674.16, saldo $11,910.16',
  'Diferencia: $11,910.16 − $11,800 = $110.16',
]

const PX_PER_PESO = 0.085

const InterestColumn: React.FC<{ title: string; blocks: number[]; reinvests: boolean }> = ({ title, blocks, reinvests }) => {
  const total = BASE + blocks.reduce((sum, value) => sum + value, 0)
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <div className="flex h-[280px] w-full max-w-[150px] flex-col justify-end">
        <div className="note-num note-display lab-anim mb-2 text-center text-[clamp(15px,4.2vw,20px)] font-black text-[var(--text)]">${fmt(total)}</div>
        <div className="flex w-full flex-col-reverse items-stretch">
          <div className="flex h-[70px] items-center justify-center border-2 border-[var(--ink)] bg-[color-mix(in_srgb,var(--ink)_14%,var(--surface))] text-center text-[12.5px] font-bold text-[var(--ink)]">
            Capital
            <br />
            $10,000
          </div>
          {blocks.map((value, index) => {
            const extra = reinvests ? value - BASE * RATE : 0
            return (
              <div key={index} className="lab-pop flex flex-col-reverse">
                <div
                  className="flex items-center justify-center border-2 border-b-0 border-[var(--good)] bg-[color-mix(in_srgb,var(--good)_16%,var(--surface))] text-[12px] font-bold text-[var(--good)]"
                  style={{ height: BASE * RATE * PX_PER_PESO }}
                >
                  +$600
                </div>
                {extra > 0 && (
                  <div className="relative border-2 border-b-0 border-[var(--warn)] bg-[var(--warn)]" style={{ height: Math.max(4, extra * PX_PER_PESO) }}>
                    <span className="absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap text-[12px] font-bold text-[var(--warn)]">+${fmt(extra)}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="mt-2 text-[14px] font-bold text-[var(--text)]">{title}</div>
      <div className="text-[12.5px] text-[var(--text-muted)]">{reinvests ? 'Reinvierte los intereses' : 'Separa los intereses'}</div>
    </div>
  )
}

const CompoundVisual: React.FC<{ state: CompoundState }> = ({ state }) => (
  <div>
    <div className="flex items-start justify-center gap-4 pr-14 @xl:gap-12 @xl:px-2 @xl:pr-16">
      <InterestColumn title="Interés simple" blocks={state.simple} reinvests={false} />
      <InterestColumn title="Interés compuesto" blocks={state.compound} reinvests />
    </div>
    <div className="mt-3 flex flex-wrap justify-center gap-4 text-[12.5px] font-semibold text-[var(--text)]">
      <span className="inline-flex items-center gap-2">
        <span className="h-3 w-3 border-2 border-[var(--good)]"></span>
        Interés sobre el capital
      </span>
      <span className="inline-flex items-center gap-2">
        <span className="h-3 w-3 bg-[var(--warn)]"></span>
        Interés sobre interés
      </span>
    </div>
  </div>
)

export const CompoundLab: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [capital, setCapitalValue] = useState(10000)
  const [rate, setRateValue] = useState(6)
  const [years, setYearsValue] = useState(10)
  const [solved, setSolved] = useState({ activity: false, double: false })

  const evaluate = (nextCapital: number, nextRate: number, nextYears: number) => {
    const next = {
      activity: solved.activity || (nextCapital === 20000 && nextRate === 10 && nextYears === 5),
      double: solved.double || (nextRate === 8 && nextYears === 10),
    }
    if (next.activity === solved.activity && next.double === solved.double) return
    setSolved(next)
    if (next.activity && next.double) onComplete?.()
  }
  const setCapital = (value: number) => {
    setCapitalValue(value)
    evaluate(value, rate, years)
  }
  const setRate = (value: number) => {
    setRateValue(value)
    evaluate(capital, value, years)
  }
  const setYears = (value: number) => {
    setYearsValue(value)
    evaluate(capital, rate, value)
  }
  const [inflation, setInflation] = useState(0)

  const data = useMemo(() => {
    const simple: number[] = []
    const compound: number[] = []
    const real: number[] = []
    for (let year = 0; year <= years; year++) {
      const value = futureValue(capital, 0, rate / 100, year)
      simple.push(capital * (1 + (rate / 100) * year))
      compound.push(value)
      real.push(value / Math.pow(1 + inflation / 100, year))
    }
    return { simple, compound, real }
  }, [capital, rate, years, inflation])

  const finalSimple = data.simple[data.simple.length - 1]
  const finalCompound = data.compound[data.compound.length - 1]
  const finalReal = data.real[data.real.length - 1]

  return (
    <LabShell
      icon="fa-solid fa-snowflake"
      title="Simple contra compuesto"
      text="Reproduce el ejemplo de la lección año por año y mira de dónde sale el interés sobre interés. Luego experimenta con tus propios números."
      steps={
        <StepPlayer
          steps={COMPOUND_STEPS}
          code={COMPOUND_CODE}
          codeTitle="Cálculo año por año"
          render={(state) => <CompoundVisual state={state} />}
          renderFormula={(state, stepIndex) => (
            <CompoundFormulaBoard
              year={state.year}
              simple={state.simple}
              compound={state.compound}
              activeLine={COMPOUND_STEPS[stepIndex].line}
            />
          )}
        />
      }
      free={
        <div className="space-y-5">
          <div className="grid gap-5 @2xl:grid-cols-2">
            <LabSlider label="Capital inicial" value={capital} min={1000} max={100000} step={1000} onChange={setCapital} display={`$${fmtInt(capital)}`} />
            <LabSlider label="Tasa anual" value={rate} min={0.5} max={20} step={0.5} onChange={setRate} display={`${fmt(rate, 1)}%`} />
            <LabSlider label="Años" value={years} min={1} max={40} onChange={setYears} display={`${years} ${years === 1 ? 'año' : 'años'}`} />
            <LabSlider
              label="Inflación anual (para ver el rendimiento real)"
              value={inflation}
              min={0}
              max={10}
              step={0.5}
              onChange={setInflation}
              display={inflation === 0 ? 'Sin inflación' : `${fmt(inflation, 1)}%`}
            />
          </div>
          <div className="border border-[var(--rule)] bg-[var(--surface)] p-3 sm:p-4">
            <LabLineChart
              ariaLabel={`Crecimiento de ${fmtInt(capital)} pesos durante ${years} años`}
              xLabel="Año"
              baseline={{ value: capital, label: 'Capital inicial' }}
              series={[
                { label: 'Interés simple', color: 'var(--text-muted)', values: data.simple },
                { label: 'Interés compuesto', color: 'var(--ink)', values: data.compound },
                ...(inflation > 0 ? [{ label: 'Compuesto en pesos de hoy', color: 'var(--warn)', values: data.real, dashed: true }] : []),
              ]}
            />
          </div>
          <div className={`grid gap-3 ${inflation > 0 ? '@xl:grid-cols-2 @4xl:grid-cols-4' : '@xl:grid-cols-3'}`}>
            <LabStat label="Con interés simple" value={`$${fmt(finalSimple)}`} />
            <LabStat label="Con interés compuesto" value={`$${fmt(finalCompound)}`} tone="good" />
            <LabStat
              label="Ventaja del compuesto"
              value={`+$${fmt(finalCompound - finalSimple)}`}
              tone="good"
              sub={`${fmt(((finalCompound - finalSimple) / Math.max(1, finalSimple - capital)) * 100, 0)}% más intereses`}
            />
            {inflation > 0 && <LabStat label="Compuesto en pesos de hoy" value={`$${fmt(finalReal)}`} tone={finalReal >= capital ? 'good' : 'bad'} sub="Después de la inflación" />}
          </div>
          <div className="grid gap-3 @2xl:grid-cols-2">
            <LabChallenge
              title="Actividad de la lección"
              text="¿Cuánto dan $20,000 al 10% compuesto durante 5 años? Configura capital, tasa y años para comprobarlo."
              solved={solved.activity}
              successText="Exacto: $20,000 × (1.10)⁵ = $32,210.20. Con interés simple al mismo 10% serían $30,000, y al 4% simple solo $24,000."
            />
            <LabChallenge
              title="¿Cuándo se duplica?"
              text="Pon la tasa en 8% y busca el primer año en que el interés compuesto llega al doble de tu capital."
              solved={solved.double}
              successText="En el año 10 (al año 9 te faltaba muy poco). Un truco rápido es la regla del 72: 72 ÷ 8 = 9 años, aproximadamente."
            />
          </div>
        </div>
      }
    />
  )
}
