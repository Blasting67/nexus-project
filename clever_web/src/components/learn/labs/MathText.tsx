import React from 'react'

const POWER = /\^\{([^}]*)\}|\^\(([^)]*)\)|\s*\^\s*([^\s)]+)/g

const renderPowers = (text: string, prefix: string): React.ReactNode[] => {
  const nodes: React.ReactNode[] = []
  let cursor = 0
  for (const match of text.matchAll(POWER)) {
    const start = match.index ?? 0
    if (start > cursor) nodes.push(text.slice(cursor, start))
    nodes.push(
      <sup key={`${prefix}-${start}`} className="ml-px text-[0.68em] font-semibold">
        {match[1] ?? match[2] ?? match[3]}
      </sup>,
    )
    cursor = start + match[0].length
  }
  if (cursor < text.length) nodes.push(text.slice(cursor))
  return nodes
}

const renderSegment = (segment: string, keyPrefix: string): React.ReactNode => {
  const divIndex = segment.indexOf('÷')
  if (divIndex === -1) {
    return <React.Fragment key={keyPrefix}>{renderPowers(segment, keyPrefix)}</React.Fragment>
  }
  const num = segment.slice(0, divIndex).trim()
  const den = segment.slice(divIndex + 1).trim()
  if (!num || !den) {
    return <React.Fragment key={keyPrefix}>{renderPowers(segment, keyPrefix)}</React.Fragment>
  }
  return (
    <span key={keyPrefix} className="math-frac">
      <span className="math-frac-num">{renderPowers(num, `${keyPrefix}-n`)}</span>
      <span className="math-frac-bar" aria-hidden="true" />
      <span className="math-frac-den">{renderPowers(den, `${keyPrefix}-d`)}</span>
    </span>
  )
}

export const MathText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  if (!text.includes('÷')) {
    return <span className={className}>{renderPowers(text, 'p')}</span>
  }
  const parts = text.split(/(\s*=\s*)/)
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (/^\s*=\s*$/.test(part)) {
          return (
            <span key={`eq-${index}`} className="mx-1">
              =
            </span>
          )
        }
        return renderSegment(part, `seg-${index}`)
      })}
    </span>
  )
}
