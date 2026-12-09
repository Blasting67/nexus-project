export type RichWidgetId =
  | 'salary-flow'
  | 'inflation-lab'
  | 'compound-lab'
  | 'isr-lab'
  | 'fintech-map'
  | 'fintech-check'
  | 'orderbook-lab'
  | 'leverage-lab'
  | 'short-lab'
  | 'option-lab'
  | 'candle-lab'
  | 'scale-lab'
  | 'heikin-lab'
  | 'ma-lab'
  | 'rsi-lab'
  | 'bollinger-lab'
  | 'fib-lab'

export interface RichCheckQuestion {
  prompt: string
  options: string[]
  answer: number
  explanation: string
}

export interface RichCard {
  icon: string
  title: string
  front: string
  back: string
  tag?: string
}

export interface RichStep {
  title: string
  text: string
}

export interface RichCandle {
  o: number
  h: number
  l: number
  c: number
  v?: number
}

export interface RichChartSpec {
  candles: RichCandle[]
  levels?: { price: number; label: string; tone?: 'good' | 'bad' | 'ink' | 'warn'; to?: number }[]
  showVolume?: boolean
  volumeAverage?: number
  labels?: { index: number; text: string }[]
}

export type RichBlock =
  | { type: 'match'; title?: string; prompt: string; pairs: { left: string; right: string }[] }
  | { type: 'sort'; title?: string; prompt: string; bins: { id: string; label: string; icon: string }[]; items: { text: string; bin: string; why: string }[] }
  | { type: 'calc'; title?: string; prompt: string; data?: string[]; answer: number; tolerance?: number; prefix?: string; suffix?: string; hint: string; solution: string[] }
  | { type: 'order'; title?: string; prompt: string; steps: string[] }
  | { type: 'chart'; title?: string; prompt: string; chart: RichChartSpec; answer: number[]; explanation: string; hint?: string }
  | { type: 'figure'; chart: RichChartSpec; caption: string }
  | { type: 'step'; title: string }
  | { type: 'preview'; text: string }
  | { type: 'simple'; text: string; example?: string }
  | { type: 'text'; paragraphs: string[] }
  | { type: 'cards'; title?: string; hint?: string; flipLabel?: string; backLabel?: string; cards: RichCard[] }
  | { type: 'formula'; title: string; formula: string; parts: { symbol: string; meaning: string }[]; note?: string }
  | { type: 'widget'; widget: RichWidgetId }
  | { type: 'check'; title?: string; questions: RichCheckQuestion[] }
  | { type: 'more'; title: string; paragraphs: string[]; table?: { header: string[]; rows: string[][] } }
  | { type: 'warning'; title: string; text: string }
  | { type: 'myths'; title?: string; items: { myth: string; truth: string }[] }
  | { type: 'case'; icon: string; title: string; story: string; flags: string[]; lesson: string }
  | { type: 'plan'; title?: string; steps: RichStep[] }

export interface RichChapter {
  id: string
  kicker: string
  title: string
  icon: string
  blocks: RichBlock[]
}

export interface RichGlossaryEntry {
  term: string
  definition: string
}

export interface RichLessonContent {
  id: string
  hook: { title: string; text: string; widget?: RichWidgetId; question: RichCheckQuestion }
  chapters: RichChapter[]
  closing: {
    selfCheck: string[]
    practice: { title: string; text: string; url?: string; urlLabel?: string }[]
    sources: { label: string; url: string }[]
  }
  glossary: Record<string, RichGlossaryEntry>
}
