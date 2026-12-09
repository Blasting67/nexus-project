export type RichWidgetId = 'salary-flow' | 'inflation-lab' | 'compound-lab' | 'isr-lab' | 'fintech-map' | 'fintech-check'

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

export type RichBlock =
  | { type: 'step'; title: string }
  | { type: 'preview'; text: string }
  | { type: 'simple'; text: string; example?: string }
  | { type: 'text'; paragraphs: string[] }
  | { type: 'cards'; title?: string; hint?: string; cards: RichCard[] }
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
