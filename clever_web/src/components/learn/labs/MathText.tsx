import React from 'react'

const POWER = /\^\{([^}]*)\}|\^\(([^)]*)\)|\s*\^\s*([^\s)]+)/g

export const MathText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const nodes: React.ReactNode[] = []
  let cursor = 0
  for (const match of text.matchAll(POWER)) {
    const start = match.index ?? 0
    if (start > cursor) nodes.push(text.slice(cursor, start))
    nodes.push(
      <sup key={start} className="ml-px text-[0.68em] font-semibold">
        {match[1] ?? match[2] ?? match[3]}
      </sup>,
    )
    cursor = start + match[0].length
  }
  if (cursor < text.length) nodes.push(text.slice(cursor))
  return <span className={className}>{nodes}</span>
}
