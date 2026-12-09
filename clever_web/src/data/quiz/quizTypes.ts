export type QuizKind = 'concept' | 'choice' | 'truefalse' | 'case'

export type BankQuestionRow = [id: string, kind: QuizKind, prompt: string, options: string[], answer: number, explanation: string]

export interface BankQuestion {
  id: string
  lessonId: string
  kind: QuizKind
  prompt: string
  options: string[]
  answer: number
  explanation: string
}

export interface QuizItem {
  question: BankQuestion
  options: string[]
  answer: number
}

export interface QuizAnswer {
  questionId: string
  lessonId: string
  kind: QuizKind
  chosen: number
  correct: boolean
}

export interface QuizAttemptRecord {
  attempts: number
  best: number
  last: number
  total: number
  passed: boolean
  missed: string[]
  updatedAt: number
}

export interface QuizProgress {
  seen: Record<string, number>
  lessons: Record<string, QuizAttemptRecord>
  topics: Record<string, QuizAttemptRecord>
}

export const KIND_LABELS: Record<QuizKind, string> = {
  concept: 'Concepto',
  choice: 'Opción múltiple',
  truefalse: 'Verdadero o falso',
  case: 'Caso práctico',
}

export const KIND_ICONS: Record<QuizKind, string> = {
  concept: 'fa-solid fa-book-open',
  choice: 'fa-solid fa-list-check',
  truefalse: 'fa-solid fa-scale-balanced',
  case: 'fa-solid fa-user-tie',
}

export interface QuizPassResult {
  score: number
  total: number
  attempt: number
}
