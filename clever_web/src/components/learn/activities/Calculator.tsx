import React, { useState } from 'react'

type Token = { type: 'num'; value: number } | { type: 'op'; value: string } | { type: 'paren'; value: '(' | ')' }

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3 }

const tokenize = (expression: string): Token[] | null => {
  const tokens: Token[] = []
  const source = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '')
  let index = 0
  while (index < source.length) {
    const char = source[index]
    if (char === ' ') {
      index += 1
      continue
    }
    if (/[0-9.]/.test(char)) {
      let end = index
      while (end < source.length && /[0-9.]/.test(source[end])) end += 1
      const value = Number(source.slice(index, end))
      if (!Number.isFinite(value)) return null
      tokens.push({ type: 'num', value })
      index = end
      continue
    }
    if (char === '%') {
      const last = tokens[tokens.length - 1]
      if (!last || last.type !== 'num') return null
      last.value /= 100
      index += 1
      continue
    }
    if ('+-*/'.includes(char)) {
      const last = tokens[tokens.length - 1]
      const unary = !last || last.type === 'op' || (last.type === 'paren' && last.value === '(')
      tokens.push({ type: 'op', value: unary && char === '-' ? 'neg' : char })
      if (unary && char !== '-') return null
      index += 1
      continue
    }
    if (char === '(' || char === ')') {
      tokens.push({ type: 'paren', value: char })
      index += 1
      continue
    }
    return null
  }
  return tokens
}

const evaluate = (expression: string): number | null => {
  const tokens = tokenize(expression)
  if (!tokens || !tokens.length) return null
  const output: Token[] = []
  const stack: Token[] = []
  for (const token of tokens) {
    if (token.type === 'num') output.push(token)
    else if (token.type === 'op') {
      while (stack.length) {
        const top = stack[stack.length - 1]
        if (top.type !== 'op') break
        const higher = token.value === 'neg' ? PRECEDENCE[top.value] > PRECEDENCE.neg : PRECEDENCE[top.value] >= PRECEDENCE[token.value]
        if (!higher) break
        output.push(stack.pop() as Token)
      }
      stack.push(token)
    } else if (token.value === '(') stack.push(token)
    else {
      while (stack.length && !(stack[stack.length - 1].type === 'paren')) output.push(stack.pop() as Token)
      if (!stack.length) return null
      stack.pop()
    }
  }
  while (stack.length) {
    const top = stack.pop() as Token
    if (top.type === 'paren') return null
    output.push(top)
  }
  const values: number[] = []
  for (const token of output) {
    if (token.type === 'num') values.push(token.value)
    else if (token.type === 'op' && token.value === 'neg') {
      if (!values.length) return null
      values.push(-(values.pop() as number))
    } else if (token.type === 'op') {
      if (values.length < 2) return null
      const right = values.pop() as number
      const left = values.pop() as number
      if (token.value === '+') values.push(left + right)
      else if (token.value === '-') values.push(left - right)
      else if (token.value === '*') values.push(left * right)
      else {
        if (right === 0) return null
        values.push(left / right)
      }
    }
  }
  return values.length === 1 && Number.isFinite(values[0]) ? values[0] : null
}

const formatResult = (value: number) => {
  const rounded = Math.round(value * 1e6) / 1e6
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 6 })
}

const KEYS: { label: string; insert?: string; action?: 'clear' | 'back' | 'equals'; tone?: 'op' | 'fn' | 'eq'; aria?: string }[] = [
  { label: 'C', action: 'clear', tone: 'fn', aria: 'Borrar todo' },
  { label: '(', insert: '(', tone: 'fn' },
  { label: ')', insert: ')', tone: 'fn' },
  { label: '÷', insert: ' ÷ ', tone: 'op', aria: 'Dividir' },
  { label: '7', insert: '7' },
  { label: '8', insert: '8' },
  { label: '9', insert: '9' },
  { label: '×', insert: ' × ', tone: 'op', aria: 'Multiplicar' },
  { label: '4', insert: '4' },
  { label: '5', insert: '5' },
  { label: '6', insert: '6' },
  { label: '−', insert: ' − ', tone: 'op', aria: 'Restar' },
  { label: '1', insert: '1' },
  { label: '2', insert: '2' },
  { label: '3', insert: '3' },
  { label: '+', insert: ' + ', tone: 'op', aria: 'Sumar' },
  { label: '0', insert: '0' },
  { label: '.', insert: '.', aria: 'Punto decimal' },
  { label: '%', insert: '%', tone: 'fn', aria: 'Por ciento' },
  { label: '=', action: 'equals', tone: 'eq', aria: 'Calcular' },
]

const KEY_TONES = {
  base: 'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--paper)]',
  fn: 'bg-[var(--paper)] text-[var(--text-muted)] hover:text-[var(--text)]',
  op: 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-2)]',
  eq: 'bg-[var(--text)] text-[var(--bg)] hover:bg-[var(--ink)]',
}

export const Calculator: React.FC<{ onUse?: (value: number) => void; className?: string }> = ({ onUse, className = '' }) => {
  const [expression, setExpression] = useState('')
  const [last, setLast] = useState<{ expression: string; value: number } | null>(null)
  const [error, setError] = useState(false)
  const preview = expression ? evaluate(expression) : null

  const press = (key: (typeof KEYS)[number]) => {
    setError(false)
    if (key.action === 'clear') {
      setExpression('')
      setLast(null)
      return
    }
    if (key.action === 'back') {
      setExpression((current) => current.replace(/\s*[^\s]\s*$/, ''))
      return
    }
    if (key.action === 'equals') {
      const value = evaluate(expression)
      if (value === null) {
        setError(true)
        return
      }
      setLast({ expression, value })
      setExpression(formatResult(value))
      return
    }
    const insert = key.insert || ''
    setExpression((current) => {
      if (last && current === formatResult(last.value) && /^[0-9.(]/.test(insert)) {
        setLast(null)
        return insert
      }
      return current + insert
    })
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, string> = { '/': '÷', '*': '×', x: '×', '-': '−', '+': '+', Enter: '=', '=': '=', Escape: 'C', '%': '%', '(': '(', ')': ')', '.': '.', ',': '.' }
    if (event.key === 'Backspace') {
      event.preventDefault()
      event.stopPropagation()
      press({ label: '', action: 'back' })
      return
    }
    const label = /^[0-9]$/.test(event.key) ? event.key : map[event.key]
    const key = KEYS.find((item) => item.label === label)
    if (!key) return
    event.preventDefault()
    event.stopPropagation()
    press(key)
  }

  const result = last && expression === formatResult(last.value) ? last.value : preview

  return (
    <div className={`border-[1.5px] border-[var(--text)] bg-[var(--surface)] ${className}`} role="group" aria-label="Calculadora" data-calculator="" tabIndex={0} onKeyDown={onKeyDown}>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5">
        <span className="flex items-center gap-2 text-[13.5px] font-bold text-[var(--text)]">
          <i className="fa-solid fa-calculator text-[var(--ink)]"></i>
          Calculadora
        </span>
        <span className="text-[12px] text-[var(--text-muted)]">Usa el teclado o toca</span>
      </div>
      <div className="px-4 pt-4">
        <div className="border border-[var(--rule)] bg-[var(--paper)] px-4 py-3 text-right" aria-live="polite">
          <div className="note-num min-h-[20px] truncate text-[13px] text-[var(--text-muted)]">{last && expression === formatResult(last.value) ? `${last.expression} =` : ' '}</div>
          <div className={`note-num mt-0.5 break-all text-[26px] font-bold leading-tight ${error ? 'text-[var(--bad)]' : 'text-[var(--text)]'}`}>
            {error ? 'Revisa la operación' : expression || '0'}
          </div>
          <div className="note-num mt-1 min-h-[18px] text-[13px] text-[var(--text-muted)]">
            {!error && preview !== null && expression && !(last && expression === formatResult(last.value)) ? `= ${formatResult(preview)}` : ' '}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 p-4">
        {KEYS.map((key) => (
          <button
            key={key.label}
            type="button"
            aria-label={key.aria || key.label}
            onClick={() => press(key)}
            className={`note-num flex h-12 items-center justify-center border border-[var(--rule)] text-[18px] font-bold transition-colors active:translate-y-px ${KEY_TONES[key.tone || 'base']}`}
          >
            {key.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2 px-4 pb-4">
        <button
          type="button"
          onClick={() => press({ label: '', action: 'back' })}
          title="Borrar el último"
          aria-label="Borrar el último"
          className="inline-flex h-11 w-14 shrink-0 items-center justify-center border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[16px] text-[var(--text)] transition-colors hover:bg-[var(--paper)]"
        >
          <i className="fa-solid fa-delete-left"></i>
        </button>
        {onUse && (
          <button
            type="button"
            disabled={result === null}
            onClick={() => result !== null && onUse(result)}
            className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 text-[14.5px] font-bold text-[var(--text)] transition-colors hover:bg-[var(--paper)] flex-1 whitespace-nowrap disabled:opacity-50"
          >
            <i className="fa-solid fa-arrow-turn-down text-[13px]"></i>
            Usar resultado
          </button>
        )}
      </div>
    </div>
  )
}
