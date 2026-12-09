import type { RichLessonContent } from './richLessonTypes'

const RICH_LOADERS: Record<string, () => Promise<RichLessonContent>> = {
  '1.1': () => import('./lesson11').then((module) => module.LESSON_11),
  '1.2': () => import('./lesson12').then((module) => module.LESSON_12),
  '1.3': () => import('./lesson13').then((module) => module.LESSON_13),
  '1.4': () => import('./lesson14').then((module) => module.LESSON_14),
  '2.1': () => import('./lesson21').then((module) => module.LESSON_21),
  '2.2': () => import('./lesson22').then((module) => module.LESSON_22),
  '2.3': () => import('./lesson23').then((module) => module.LESSON_23),
  '3.1': () => import('./lesson31').then((module) => module.LESSON_31),
  '3.2': () => import('./lesson32').then((module) => module.LESSON_32),
  '3.3': () => import('./lesson33').then((module) => module.LESSON_33),
  '3.4': () => import('./lesson34').then((module) => module.LESSON_34),
}

export const hasRichLesson = (lessonId: string) => Boolean(RICH_LOADERS[lessonId])

export const loadRichLesson = (lessonId: string) => {
  const loader = RICH_LOADERS[lessonId]
  return loader ? loader() : Promise.reject(new Error('Lección sin contenido interactivo'))
}
