import { COURSE_TOPICS } from '../courseOutline'
import type { BankQuestion, BankQuestionRow, QuizAnswer, QuizAttemptRecord, QuizItem, QuizKind, QuizProgress } from './quizTypes'

export const LESSON_QUIZ_SIZE = 10
export const LESSON_QUIZ_PASS = 8
export const TOPIC_EXAM_SIZE = 25
export const TOPIC_EXAM_PASS = 20

const KIND_ORDER: QuizKind[] = ['concept', 'choice', 'truefalse', 'case']

const rowToQuestion = ([id, kind, prompt, options, answer, explanation]: BankQuestionRow): BankQuestion => ({
  id,
  lessonId: id.split('-')[0],
  kind,
  prompt,
  options,
  answer,
  explanation,
})

const BANK_LOADERS: Record<number, () => Promise<BankQuestionRow[]>> = {
  1: () => import('./tema1Bank').then((module) => module.TEMA1_BANK),
  2: () => import('./tema2Bank').then((module) => module.TEMA2_BANK),
  3: () => import('./tema3Bank').then((module) => module.TEMA3_BANK),
  6: () => import('./tema6Bank').then((module) => module.TEMA6_BANK),
}

const LESSONS_WITH_BANK = new Set(['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3', '3.4', '6.1', '6.2', '6.3'])

const bankCache: Record<number, BankQuestion[]> = {}

export const topicOfLesson = (lessonId: string) => Number.parseInt(lessonId.split('.')[0], 10)

export const lessonHasQuiz = (lessonId: string) => LESSONS_WITH_BANK.has(lessonId) && Boolean(BANK_LOADERS[topicOfLesson(lessonId)])

export const topicHasBank = (topicNumber: number) => {
  const topic = COURSE_TOPICS.find((item) => item.number === topicNumber)
  return Boolean(topic && BANK_LOADERS[topicNumber] && topic.lessons.every((lesson) => lessonHasQuiz(lesson.id)))
}

export const loadTopicBank = async (topicNumber: number): Promise<BankQuestion[]> => {
  if (bankCache[topicNumber]) return bankCache[topicNumber]
  const loader = BANK_LOADERS[topicNumber]
  if (!loader) return []
  const rows = await loader()
  bankCache[topicNumber] = rows.map(rowToQuestion)
  return bankCache[topicNumber]
}

export const loadLessonBank = async (lessonId: string) => (await loadTopicBank(topicOfLesson(lessonId))).filter((question) => question.lessonId === lessonId)

const hashString = (value: string) => {
  let hash = 2166136261
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export const createRandom = (seed: string) => {
  let state = hashString(seed) || 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const shuffle = <T>(items: T[], random: () => number) => {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

const splitByWeight = (total: number, weights: number[], offset: number) => {
  const sum = weights.reduce((acc, weight) => acc + weight, 0) || 1
  const raw = weights.map((weight) => (weight / sum) * total)
  const counts = raw.map(Math.floor)
  let left = total - counts.reduce((acc, count) => acc + count, 0)
  const order = raw.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || ((a.index + offset) % weights.length) - ((b.index + offset) % weights.length))
  for (let step = 0; left > 0; step++, left--) counts[order[step % order.length].index] += 1
  return counts
}

interface Bucket {
  lessonId: string
  kind: QuizKind
  count: number
}

const planBuckets = (pool: BankQuestion[], total: number, attempt: number): Bucket[] => {
  const lessonIds = Array.from(new Set(pool.map((question) => question.lessonId)))
  const perLesson = splitByWeight(
    total,
    lessonIds.map(() => 1),
    attempt,
  )
  return lessonIds.flatMap((lessonId, lessonIndex) => {
    const sizes = KIND_ORDER.map((kind) => pool.filter((question) => question.lessonId === lessonId && question.kind === kind).length)
    const counts = splitByWeight(perLesson[lessonIndex], sizes, attempt + lessonIndex)
    return KIND_ORDER.map((kind, kindIndex) => ({ lessonId, kind, count: counts[kindIndex] }))
  })
}

const toItem = (question: BankQuestion, random: () => number): QuizItem => {
  if (question.kind === 'truefalse') return { question, options: question.options, answer: question.answer }
  const order = shuffle(
    question.options.map((_, index) => index),
    random,
  )
  return { question, options: order.map((index) => question.options[index]), answer: order.indexOf(question.answer) }
}

export const buildQuiz = (pool: BankQuestion[], total: number, seen: Record<string, number>, seed: string, attempt: number): QuizItem[] => {
  const random = createRandom(`${seed}:${attempt}`)
  const ranked = (questions: BankQuestion[]) =>
    questions
      .map((question) => ({ question, seen: seen[question.id] || 0, tie: random() }))
      .sort((a, b) => a.seen - b.seen || a.tie - b.tie)
      .map((entry) => entry.question)

  const picked: BankQuestion[] = []
  const used = new Set<string>()
  for (const bucket of planBuckets(pool, total, attempt)) {
    const candidates = ranked(pool.filter((question) => question.lessonId === bucket.lessonId && question.kind === bucket.kind && !used.has(question.id)))
    candidates.slice(0, bucket.count).forEach((question) => {
      picked.push(question)
      used.add(question.id)
    })
  }
  if (picked.length < total) {
    ranked(pool.filter((question) => !used.has(question.id)))
      .slice(0, total - picked.length)
      .forEach((question) => picked.push(question))
  }
  return shuffle(picked, random).map((question) => toItem(question, random))
}

export const markSeen = (seen: Record<string, number>, items: QuizItem[]) => {
  const next = { ...seen }
  items.forEach((item) => {
    next[item.question.id] = (next[item.question.id] || 0) + 1
  })
  return next
}

export const emptyQuizProgress = (): QuizProgress => ({ seen: {}, lessons: {}, topics: {} })

export const recordAttempt = (previous: QuizAttemptRecord | undefined, answers: QuizAnswer[], pass: number): QuizAttemptRecord => {
  const score = answers.filter((answer) => answer.correct).length
  return {
    attempts: (previous?.attempts || 0) + 1,
    best: Math.max(previous?.best || 0, score),
    last: score,
    total: answers.length,
    passed: Boolean(previous?.passed) || score >= pass,
    missed: answers.filter((answer) => !answer.correct).map((answer) => answer.questionId),
    updatedAt: Date.now(),
  }
}
