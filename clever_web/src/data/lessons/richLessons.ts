import type { RichLessonContent } from './richLessonTypes'

const RICH_LOADERS: Record<string, () => Promise<RichLessonContent>> = {
  '1.1': () => import('./lesson11').then((module) => module.LESSON_11),
}

export const hasRichLesson = (lessonId: string) => Boolean(RICH_LOADERS[lessonId])

export const loadRichLesson = (lessonId: string) => {
  const loader = RICH_LOADERS[lessonId]
  return loader ? loader() : Promise.reject(new Error('Lección sin contenido interactivo'))
}
