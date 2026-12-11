import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePlatform } from '../context/PlatformContext'
import { COURSE_ID, COURSE_LESSONS, COURSE_NAME, COURSE_TOPICS, TOTAL_LESSONS, getCourseProgress } from '../data/course'
import { GuestSignupGate } from '../components/GuestSignupGate'
import { TradingTrailMap, type TrailLessonStatus, type TrailScene } from '../components/learn/TradingTrailMap'
import { WorldMapGame, type MapSkin, type TopicGoal } from '../components/learn/game/WorldMapGame'
import { LessonView } from '../components/learn/LessonView'
import { LessonDoneModal } from '../components/learn/LessonDoneModal'
import type { QuizPassResult } from '../data/quiz/quizTypes'
import { useProfileCustomization } from '../services/profileCustomizationService'
import { Microtext, NOTE_STYLES, ROSETTE_SMALL, Rosette, SmallRosette } from '../components/note/NoteKit'
import { QuizFlow } from '../components/quiz/QuizFlow'
import { LESSON_QUIZ_PASS, LESSON_QUIZ_SIZE, TOPIC_EXAM_PASS, TOPIC_EXAM_SIZE, lessonHasQuiz, loadLessonBank, loadTopicBank, topicHasBank } from '../data/quiz/quizEngine'
import { PREVIEW_TOPIC, isPreviewTopic } from '../data/previewMode'

const STAGES = COURSE_TOPICS.map((topic) => ({ title: topic.shortTitle, objective: topic.summary }))

const LESSON_SCENES: Record<string, TrailScene> = {
  '1.1': 'company',
  '1.2': 'orders',
  '2.1': 'candles',
  '2.2': 'range',
  '3.3': 'simulator',
  '5.1': 'stoploss',
  '5.3': 'emotions',
  '5.5': 'backtest',
}

const LESSON_TITLES: Record<string, string> = Object.fromEntries(COURSE_LESSONS.map((lesson) => [lesson.id, lesson.title]))

const LESSONS = COURSE_LESSONS.map((lesson) => ({
  title: lesson.title,
  stageIndex: lesson.topicIndex,
  scene: LESSON_SCENES[lesson.id],
  code: lesson.id,
}))

const SURVEY_NEXT_STEPS = ['Repasarlo', 'Aplicarlo en un ejemplo', 'Continuar con el siguiente tema']

type View = 'path' | 'lesson' | 'exam'
type LessonStatus = TrailLessonStatus

// Aspectos del mapa de mundos (el usuario elige; se recuerda en este navegador)
const MAP_SKINS: { id: MapSkin; label: string; swatch: string }[] = [
  { id: 'bosque', label: 'Bosque', swatch: 'linear-gradient(135deg,#7ccf53 50%,#2fb0e8 50%)' },
  { id: 'futuro', label: 'Futuro', swatch: 'linear-gradient(135deg,#2ee6d6 50%,#160f45 50%)' },
  { id: 'sombras', label: 'Sombras', swatch: 'linear-gradient(135deg,#2a2f3c 50%,#ff8a2a 50%)' },
]
const SKIN_KEY = 'clever:mapa-skin'
const readSkin = (): MapSkin => {
  try {
    const saved = localStorage.getItem(SKIN_KEY)
    if (saved === 'papel' || saved === 'ciudad') return 'sombras'
    return saved === 'futuro' || saved === 'sombras' ? saved : 'bosque'
  } catch {
    return 'bosque'
  }
}

const pad = (value: number) => String(value).padStart(2, '0')


const ProgressSeal: React.FC<{ done: number; total: number }> = ({ done, total }) => {
  const radius = 64
  const circumference = 2 * Math.PI * radius
  const ratio = total ? done / total : 0
  return (
    <div className="relative h-52 w-52 shrink-0" role="img" aria-label={`${done} de ${total} lecciones completadas`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d={ROSETTE_SMALL} fill="none" stroke="var(--ink)" strokeWidth="0.35" strokeOpacity="0.55" />
      </svg>
      <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="80" cy="80" r={radius} fill="var(--surface)" stroke="var(--paper-2)" strokeWidth="7" />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${circumference * ratio} ${circumference}`}
          className="transition-[stroke-dasharray] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="note-display note-num text-5xl font-black leading-none text-[var(--text)]">
          {pad(done)}
          <span className="text-2xl text-[var(--text-muted)]">/{pad(total)}</span>
        </span>
        <span className="mt-1 text-sm text-[var(--text-muted)]">lecciones</span>
      </div>
    </div>
  )
}

const TopicDoneModal: React.FC<{ topicIndex: number; onClose: () => void; onExam: () => void; examPassed: boolean }> = ({ topicIndex, onClose, onExam, examPassed }) => {
  const topic = COURSE_TOPICS[topicIndex]
  const nextTopic = COURSE_TOPICS[topicIndex + 1]
  const hasExam = topicHasBank(topic.number) && !examPassed
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(5,10,20,0.55)] p-4 backdrop-blur-[3px]" role="presentation" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="learn-topic-title"
        onClick={(event) => event.stopPropagation()}
        className="note-paper relative isolate w-full max-w-md overflow-hidden rounded-[28px] bg-[var(--bg-alt)] p-8 text-center"
      >
        <Rosette className="pointer-events-none absolute left-1/2 top-0 -z-10 h-80 w-80 -translate-x-1/2 -translate-y-1/3 opacity-70" />
        <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--paper-2)]">
          <i className="fa-solid fa-xmark"></i>
        </button>
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--ink)] text-2xl text-[var(--bg)]">
          <i className="fa-solid fa-award"></i>
        </span>
        <div className="note-wide mt-5 text-xs font-extrabold text-[var(--ink)]">TEMA {topic.number} TERMINADO</div>
        <h2 id="learn-topic-title" className="note-display mt-2 text-3xl font-black leading-tight text-[var(--text)]">{topic.shortTitle}</h2>
        <p className="mt-3 text-base leading-relaxed text-[var(--text-muted)]">
          {hasExam
            ? `Completaste las ${topic.lessons.length} lecciones. Para cerrar el tema presenta el examen: ${TOPIC_EXAM_SIZE} preguntas de todo el tema y necesitas ${TOPIC_EXAM_PASS} correctas.`
            : nextTopic
              ? `Completaste las ${topic.lessons.length} lecciones de este tema. Lo que sigue: ${nextTopic.title}.`
              : 'Terminaste todos los temas del curso. Puedes repasar cualquier lección cuando quieras.'}
        </p>
        <div className="mt-7 grid gap-3">
          {hasExam && (
            <button type="button" onClick={onExam} className="note-btn note-btn-ink w-full">
              <i className="fa-solid fa-graduation-cap text-sm"></i>
              Presentar el examen del tema
            </button>
          )}
          <button type="button" onClick={onClose} className={`note-btn w-full ${hasExam ? 'note-btn-line' : 'note-btn-ink'}`}>
            {hasExam ? 'Más tarde' : nextTopic ? 'Seguir con el siguiente tema' : 'Volver al camino'}
            {!hasExam && <i className="fa-solid fa-arrow-right text-sm"></i>}
          </button>
        </div>
      </section>
    </div>
  )
}

export const LearnPage: React.FC = () => {
  const { user, isGuest, completeModule, logActivity, showToast, updateUserProfile } = usePlatform()
  const [customization] = useProfileCustomization(user.username)
  const [searchParams, setSearchParams] = useSearchParams()

  const [isGuestGateOpen, setIsGuestGateOpen] = useState(isGuest)
  const [finishedTopic, setFinishedTopic] = useState<number | null>(null)
  const [celebration, setCelebration] = useState<(QuizPassResult & { lesson: number }) | null>(null)
  const [surveyClarity, setSurveyClarity] = useState<number | null>(null)
  const [surveyNextStep, setSurveyNextStep] = useState('')

  const [mapSkin, setMapSkin] = useState<MapSkin>(readSkin)
  const chooseSkin = (next: MapSkin) => {
    setMapSkin(next)
    try {
      localStorage.setItem(SKIN_KEY, next)
    } catch {
      // sin almacenamiento: se queda solo en esta visita
    }
  }

  const requestedView = searchParams.get('view')
  const requestedLesson = Number.parseInt(searchParams.get('nivel') || '1', 10)
  const lesson = Number.isFinite(requestedLesson) ? Math.min(Math.max(requestedLesson - 1, 0), LESSONS.length - 1) : 0
  const requestedTopic = Number.parseInt(searchParams.get('tema') || '0', 10)
  const view: View = requestedView === 'lesson' && !isGuest ? 'lesson' : requestedView === 'exam' && !isGuest && topicHasBank(requestedTopic) ? 'exam' : 'path'

  const goTo = (next: View, options: { lessonIndex?: number; replace?: boolean; topic?: number } = {}) => {
    const params: Record<string, string> = {}
    if (next !== 'path') params.view = next
    if (next === 'lesson') params.nivel = String((options.lessonIndex ?? 0) + 1)
    if (next === 'exam') params.tema = String(options.topic ?? 1)
    setSearchParams(params, { replace: options.replace ?? false })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    if (view !== 'lesson') return
    const savedSurvey = user.lessonSurveys?.[COURSE_ID]?.[lesson]
    setSurveyClarity(savedSurvey?.clarity ?? null)
    setSurveyNextStep(savedSurvey?.nextStep ?? '')
  }, [view, lesson])

  const course = getCourseProgress(user.moduleProgress)
  const completedSet = course.completed
  const totalLessons = TOTAL_LESSONS
  const progress = course.percent
  const resumeIndex = course.resumeIndex
  const isCourseDone = course.isDone

  // Si alguien abre por URL una lección que aún no le toca, vuelve al mapa
  const lessonLocked = view === 'lesson' && !completedSet.has(lesson) && lesson !== resumeIndex && !isPreviewTopic(COURSE_LESSONS[lesson]?.topicNumber ?? -1)
  useEffect(() => {
    if (lessonLocked) setSearchParams({}, { replace: true })
  }, [lessonLocked, setSearchParams])

  const quizProgress = user.quizProgress
  const examPassed = (topicNumber: number) => Boolean(quizProgress?.topics[String(topicNumber)]?.passed)
  const blockedByExam = (index: number) => {
    const entry = COURSE_LESSONS[index]
    if (entry.topicIndex === 0 || isPreviewTopic(entry.topicNumber)) return false
    const previous = COURSE_TOPICS[entry.topicIndex - 1]
    return topicHasBank(previous.number) && !examPassed(previous.number)
  }

  const statusOf = (index: number): LessonStatus => {
    if (completedSet.has(index)) return 'completed'
    if (blockedByExam(index)) return 'locked'
    // Orden estricto: solo se juega la lección que te toca; la siguiente se abre al terminarla
    if (index === resumeIndex) return 'current'
    return 'locked'
  }

  const openPath = (replace = false) => goTo('path', { replace })

  function openLesson(index: number, options: { afterComplete?: boolean } = {}) {
    if (isGuest) {
      setIsGuestGateOpen(true)
      return
    }
    // No se puede saltar lecciones: hay que terminar la anterior (el modo prueba de desarrollo es la excepción)
    const unlocked = completedSet.has(index) || index === resumeIndex || options.afterComplete || isPreviewTopic(COURSE_LESSONS[index]?.topicNumber ?? -1)
    if (!unlocked) {
      showToast('Termina la lección anterior para abrir esta.', 'info')
      return
    }
    if (!completedSet.has(index) && blockedByExam(index)) {
      const previous = COURSE_TOPICS[COURSE_LESSONS[index].topicIndex - 1]
      showToast(`Aprueba el examen del Tema ${previous.number} para continuar.`, 'info')
      goTo('exam', { topic: previous.number })
      return
    }
    goTo('lesson', { lessonIndex: index })
  }

  const openExam = (topicNumber: number) => {
    if (isGuest) {
      setIsGuestGateOpen(true)
      return
    }
    setFinishedTopic(null)
    goTo('exam', { topic: topicNumber })
  }

  // La meta de cada mundo del mapa es el examen del tema (si aún no lo apruebas)
  const topicGoal = (topicIndex: number): TopicGoal | null => {
    const topic = COURSE_TOPICS[topicIndex]
    if (!topic || !topicHasBank(topic.number) || examPassed(topic.number)) return null
    return {
      title: `Examen del Tema ${topic.number}`,
      detail: 'El reto final de este mundo. Apruébalo para abrir el siguiente mundo.',
      action: 'Presentar examen',
      onEnter: () => openExam(topic.number),
    }
  }


  function markLessonDone(index: number) {
    const finished = user.moduleProgress[COURSE_ID] || []
    if (finished.includes(index)) return
    completeModule(COURSE_ID, index)
    logActivity(`Lección completada: ${COURSE_LESSONS[index].id} ${COURSE_LESSONS[index].title}`)
  }

  function completeCurrentLesson() {
    const finished = user.moduleProgress[COURSE_ID] || []
    if (finished.includes(lesson)) {
      openPath(true)
      return
    }
    completeModule(COURSE_ID, lesson)
    logActivity(`Lección completada: ${COURSE_LESSONS[lesson].id} ${COURSE_LESSONS[lesson].title}`)
    const topicIndex = COURSE_LESSONS[lesson].topicIndex
    const stageCompleted = COURSE_LESSONS.filter((item) => item.topicIndex === topicIndex).every((item) => finished.includes(item.index) || item.index === lesson)
    if (stageCompleted) setFinishedTopic(topicIndex)
    if (stageCompleted || lesson >= totalLessons - 1) {
      openPath(true)
      return
    }
    openLesson(lesson + 1, { afterComplete: true })
  }

  function submitLessonSurvey() {
    if (surveyClarity === null || !surveyNextStep) {
      showToast('Responde las dos preguntas para completar la lección.', 'info')
      return
    }
    const surveys = user.lessonSurveys || {}
    updateUserProfile({
      lessonSurveys: {
        ...surveys,
        [COURSE_ID]: { ...(surveys[COURSE_ID] || {}), [lesson]: { clarity: surveyClarity, nextStep: surveyNextStep, completedAt: Date.now() } },
      },
    })
    completeCurrentLesson()
  }

  if (view === 'lesson') {
    const isLessonDone = completedSet.has(lesson)
    const current = COURSE_LESSONS[lesson]
    const isTopicClosing = COURSE_LESSONS[lesson + 1]?.topicIndex !== current.topicIndex

    const survey = (
      <section className="note-card p-6 sm:p-9">
        <h2 className="note-display text-3xl font-black text-[var(--text)]">Antes de seguir, cuéntanos</h2>
        <p className="mt-2 text-base text-[var(--text-muted)]">Tu respuesta guarda tu avance y nos ayuda a mejorar cada lección.</p>

        <fieldset className="mt-7">
          <legend className="note-display text-lg font-bold text-[var(--text)]">¿Qué tan clara fue esta lección?</legend>
          <div className="mt-3 grid max-w-xl grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((value) => {
              const isSelected = surveyClarity === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSurveyClarity(value)}
                  className={`flex flex-col items-center justify-center rounded-2xl border-[1.5px] py-3 transition-colors ${
                    isSelected ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[color-mix(in_srgb,var(--ink)_45%,var(--border))]'
                  }`}
                >
                  <span className="note-display note-num text-xl font-extrabold">{value}</span>
                  <small className={`h-4 text-xs ${isSelected ? 'opacity-80' : 'text-[var(--text-muted)]'}`}>{value === 1 ? 'Poco' : value === 5 ? 'Mucho' : ''}</small>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="mt-7">
          <legend className="note-display text-lg font-bold text-[var(--text)]">¿Qué harás con lo aprendido?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {SURVEY_NEXT_STEPS.map((choice) => {
              const isSelected = surveyNextStep === choice
              return (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSurveyNextStep(choice)}
                  className={`rounded-full border-[1.5px] px-4 py-2 text-[15px] font-medium transition-colors ${
                    isSelected ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]' : 'border-[var(--border)] text-[var(--text)] hover:border-[color-mix(in_srgb,var(--ink)_45%,var(--border))]'
                  }`}
                >
                  {choice}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-6">
          <span className="text-[15px] text-[var(--text-muted)]">
            {isLessonDone ? 'Ya completaste esta lección. Puedes repasarla cuando quieras.' : isTopicClosing ? `Con esta lección terminas el Tema ${current.topicNumber}.` : `Siguiente: ${COURSE_LESSONS[lesson + 1]?.title}`}
          </span>
          {isLessonDone ? (
            <button type="button" onClick={() => (lesson < totalLessons - 1 ? openLesson(lesson + 1, { afterComplete: completedSet.has(lesson) }) : openPath())} className="note-btn note-btn-ink">
              {lesson < totalLessons - 1 ? 'Ir a la siguiente lección' : 'Volver al camino'}
              <i className="fa-solid fa-arrow-right text-sm"></i>
            </button>
          ) : (
            <button
              type="button"
              onClick={submitLessonSurvey}
              disabled={surveyClarity === null || !surveyNextStep}
              className="note-btn note-btn-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              Completar y continuar
              <i className="fa-solid fa-arrow-right text-sm"></i>
            </button>
          )}
        </div>
      </section>
    )

    const continueAfterQuiz = () => {
      if (isTopicClosing || lesson >= totalLessons - 1) {
        setFinishedTopic(current.topicIndex)
        openPath(true)
        return
      }
      openLesson(lesson + 1, { afterComplete: true })
    }

    const quiz = lessonHasQuiz(current.id) ? (
      <QuizFlow
        key={current.id}
        scope="lesson"
        recordKey={current.id}
        title={`Quiz de la lección ${current.id}`}
        heading="Demuestra lo que aprendiste"
        text={`Responde ${LESSON_QUIZ_SIZE} preguntas elegidas al azar del banco de la lección. Cada intento trae preguntas distintas y equilibradas entre conceptos, cálculos, verdadero o falso y casos prácticos. Necesitas ${LESSON_QUIZ_PASS} correctas para completar la lección.`}
        size={LESSON_QUIZ_SIZE}
        pass={LESSON_QUIZ_PASS}
        feedback="instant"
        loadPool={() => loadLessonBank(current.id)}
        lessonTitles={LESSON_TITLES}
        continueLabel={isTopicClosing ? 'Cerrar el tema' : 'Ir a la siguiente lección'}
        onPassed={(result) => {
          markLessonDone(lesson)
          setCelebration({ ...result, lesson })
        }}
        onContinue={continueAfterQuiz}
        onReview={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />
    ) : null

    return (
      <>
        <style>{NOTE_STYLES}</style>
        <LessonView key={current.id} lesson={current} isDone={isLessonDone} onOpenPath={() => openPath()} footer={quiz || survey} footerLabel={quiz ? 'Quiz final' : undefined} />
        {celebration && celebration.lesson === lesson && (
          <LessonDoneModal
            lesson={current}
            nextLesson={COURSE_LESSONS[lesson + 1] || null}
            score={celebration.score}
            total={celebration.total}
            attempt={celebration.attempt}
            topicNumber={current.topicNumber}
            topicDone={COURSE_LESSONS.filter((item) => item.topicIndex === current.topicIndex && (completedSet.has(item.index) || item.index === lesson)).length}
            topicTotal={COURSE_LESSONS.filter((item) => item.topicIndex === current.topicIndex).length}
            onStay={() => setCelebration(null)}
            onWorld={() => {
              setCelebration(null)
              openPath()
            }}
            onNext={() => {
              setCelebration(null)
              continueAfterQuiz()
            }}
          />
        )}
      </>
    )
  }

  if (view === 'exam') {
    const topicIndex = COURSE_TOPICS.findIndex((topic) => topic.number === requestedTopic)
    const topic = COURSE_TOPICS[topicIndex]
    const topicLessons = COURSE_LESSONS.filter((item) => item.topicIndex === topicIndex)
    const pending = topicLessons.filter((item) => !completedSet.has(item.index))
    const unlocked = pending.length === 0 || isPreviewTopic(topic.number)
    const nextTopic = COURSE_TOPICS[topicIndex + 1]
    return (
      <div className="note-home mx-auto max-w-6xl py-6">
        <div className="mx-auto max-w-4xl space-y-6 lg:pr-28">
          <style>{NOTE_STYLES}</style>
          <nav aria-label="Ruta" className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
            <button type="button" onClick={() => openPath()} className="font-semibold transition-colors hover:text-[var(--ink)]">
              Aprender
            </button>
            <i className="fa-solid fa-chevron-right text-[10px] text-[var(--text-dim)]"></i>
            <span>
              Tema {topic.number} · {topic.shortTitle}
            </span>
            <i className="fa-solid fa-chevron-right text-[10px] text-[var(--text-dim)]"></i>
            <span>Examen</span>
          </nav>
          {unlocked ? (
            <QuizFlow
              key={topic.number}
              scope="topic"
              recordKey={String(topic.number)}
              title={`Examen del Tema ${topic.number}`}
              heading={topic.shortTitle}
              text={`${TOPIC_EXAM_SIZE} preguntas de las ${topicLessons.length} lecciones del tema, repartidas por igual entre lecciones y tipos de pregunta. Necesitas ${TOPIC_EXAM_PASS} correctas para cerrar el tema${nextTopic ? ' y abrir el siguiente' : ''}. Si no apruebas, repasa lo que fallaste y vuelve a intentarlo con preguntas nuevas.`}
              size={TOPIC_EXAM_SIZE}
              pass={TOPIC_EXAM_PASS}
              feedback="end"
              loadPool={() => loadTopicBank(topic.number)}
              lessonTitles={LESSON_TITLES}
              continueLabel={nextTopic ? `Ir al Tema ${nextTopic.number}` : 'Volver al camino'}
              onPassed={() => logActivity(`Examen aprobado: Tema ${topic.number}`)}
              onContinue={() => openPath()}
              onReview={(lessonId) => openLesson(COURSE_LESSONS.findIndex((item) => item.id === lessonId))}
            />
          ) : (
            <section className="note-paper rounded-[28px] p-7 sm:p-9">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink)] text-[18px] text-[var(--bg)]">
                <i className="fa-solid fa-lock"></i>
              </span>
              <h1 className="note-display mt-4 text-3xl font-black text-[var(--text)]">Termina el tema para presentar el examen</h1>
              <p className="mt-2 text-[16px] text-[var(--text-muted)]">Te faltan estas lecciones:</p>
              <ul className="mt-4 space-y-2">
                {pending.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => openLesson(item.index)} className="note-card note-link flex w-full items-center gap-3 p-4 text-left">
                      <span className="note-num note-display text-[15px] font-extrabold text-[var(--ink)]">{item.id}</span>
                      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[var(--text)]">{item.title}</span>
                      <i className="fa-solid fa-arrow-right text-[12px] text-[var(--text-muted)]"></i>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="note-home mx-auto max-w-6xl space-y-14 py-6">
      <style>{NOTE_STYLES}</style>

      <header data-tour="learn-hero" className="note-bill note-paper note-enter relative isolate overflow-hidden rounded-[28px]">
        <Rosette className="pointer-events-none absolute -right-36 -top-44 -z-10 h-[520px] w-[520px] opacity-80" />
        <div className="absolute inset-x-6 top-4 sm:inset-x-8">
          <Microtext />
        </div>
        <div className="grid items-center gap-10 px-6 pb-10 pt-12 sm:px-10 lg:grid-cols-[1fr_auto] lg:px-14 lg:pb-12 lg:pt-14">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="note-wide text-sm font-extrabold text-[var(--ink)]">CLEVERKOR</span>
              <span className="h-px w-10 bg-[var(--rule)]"></span>
              <span className="note-num text-sm text-[var(--text-muted)]">
                {STAGES.length} temas &middot; {totalLessons} lecciones
              </span>
            </div>
            <h1 className="note-display mt-6 pr-16 text-[clamp(2.3rem,4.6vw,4rem)] font-black leading-[0.98] text-[var(--text)] [font-stretch:100%] [text-wrap:balance] sm:pr-0">{COURSE_NAME}</h1>
            <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[var(--text-muted)]">
              Un tema a la vez. Construye una base sólida en economía y mercados y avanza hasta las finanzas descentralizadas.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => openLesson(resumeIndex)} className="note-btn note-btn-ink">
                {isCourseDone ? 'Repasar el camino' : completedSet.size ? 'Continuar aprendizaje' : 'Empezar el camino'}
                <i className="fa-solid fa-arrow-right text-sm"></i>
              </button>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3">
            <ProgressSeal done={completedSet.size} total={totalLessons} />
            <div className="text-center">
              <div className="note-display text-lg font-extrabold text-[var(--text)]">
                {isCourseDone ? 'Curso completado' : `Tema ${course.currentTopic.number} · ${course.currentTopic.shortTitle}`}
              </div>
              <div className="note-num text-sm text-[var(--text-muted)]">{progress}% del camino</div>
            </div>
          </div>
        </div>
      </header>

      {PREVIEW_TOPIC !== null && !isGuest && (
        <section className="note-card flex flex-wrap items-center gap-4 border-dashed p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--rule)] text-[var(--ink)]">
            <i className="fa-solid fa-flask-vial"></i>
          </span>
          <div className="min-w-0 flex-1">
            <div className="note-display text-[17px] font-extrabold text-[var(--text)]">Modo prueba: Tema {PREVIEW_TOPIC} abierto</div>
            <p className="text-[14px] text-[var(--text-muted)]">Solo aparece con pnpm dev. En producción el tema se abre en orden.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {COURSE_LESSONS.filter((item) => item.topicNumber === PREVIEW_TOPIC).map((item) => (
              <button key={item.id} type="button" onClick={() => goTo('lesson', { lessonIndex: item.index })} className="rounded-full border border-[var(--rule)] px-3.5 py-2 text-[14px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--paper)]">
                {item.id}
              </button>
            ))}
            <button type="button" onClick={() => openExam(PREVIEW_TOPIC as number)} className="rounded-full bg-[var(--ink)] px-3.5 py-2 text-[14px] font-bold text-[var(--bg)]">
              Examen del tema
            </button>
          </div>
        </section>
      )}

      <section className="flex min-w-0 flex-col gap-6">
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="flex items-start justify-between gap-4">
            <h2 className="note-display min-w-0 text-[26px] font-black leading-tight text-[var(--text)] sm:text-4xl">Tu mapa de mundos</h2>
            <span className="note-num mt-2 shrink-0 text-sm font-semibold text-[var(--text-muted)]">
              {completedSet.size} de {totalLessons} lecciones
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <p className="max-w-[70ch] text-base text-[var(--text-muted)]">
              Cada tema es un mundo. Mueve a Kor con las flechas (o haz clic en un punto), entra con Enter y vuelve al mapa con Esc.
            </p>
            <div role="group" aria-label="Aspecto del mapa" className="flex shrink-0 gap-1 rounded-full border border-[var(--rule)] bg-[var(--surface,transparent)] p-1">
              {MAP_SKINS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={mapSkin === option.id}
                  onClick={() => chooseSkin(option.id)}
                  className={`flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                    mapSkin === option.id ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <span aria-hidden="true" className="h-4 w-4 rounded-full border border-white/60" style={{ background: option.swatch }}></span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div data-tour="learn-map" className="relative h-[min(78vh,760px)] min-h-[480px]">
          <WorldMapGame
            lessons={LESSONS}
            stages={STAGES}
            statusOf={statusOf}
            onOpenLesson={openLesson}
            isCourseDone={isCourseDone}
            completedCount={completedSet.size}
            topicGoal={topicGoal}
            skin={mapSkin}
            fallback={
              <TradingTrailMap
                lessons={LESSONS}
                stages={STAGES}
                statusOf={statusOf}
                onOpenLesson={openLesson}
                isCourseDone={isCourseDone}
                completedCount={completedSet.size}
                world={isGuest ? 'city' : customization.learnWorld}
              />
            }
          />
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <section data-tour="learn-progress" className="note-card p-6">
            <h2 className="note-display text-xl font-extrabold text-[var(--text)]">Tu progreso</h2>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="note-display note-num text-4xl font-black text-[var(--ink)]">{progress}%</span>
              <span className="note-num text-sm text-[var(--text-muted)]">
                {completedSet.size} de {totalLessons} lecciones
              </span>
            </div>
            <div className="mt-3 flex gap-1.5" aria-hidden="true">
              {COURSE_TOPICS.map((topic, topicIndex) => (
                <div key={topic.number} className="flex gap-[2px]" style={{ flexGrow: topic.lessons.length, flexBasis: 0 }}>
                  {COURSE_LESSONS.filter((item) => item.topicIndex === topicIndex).map((item) => (
                    <span key={item.id} className={`h-2 flex-1 rounded-full ${completedSet.has(item.index) ? 'bg-[var(--ink)]' : 'bg-[var(--paper-2)]'}`}></span>
                  ))}
                </div>
              ))}
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--text-muted)]">
              {isCourseDone ? 'Camino completado. Puedes repasar tus lecciones.' : `Siguiente: ${COURSE_LESSONS[resumeIndex].id} ${COURSE_LESSONS[resumeIndex].title}`}
            </p>
          </section>

          <section data-tour="learn-topics" className="note-card p-6">
            <h2 className="note-display text-xl font-extrabold text-[var(--text)]">Temas del curso</h2>
            <ol className="mt-4 space-y-3">
              {course.topicStats.map(({ topic, done, total }, topicIndex) => {
                const isCurrent = !isCourseDone && topicIndex === course.next.topicIndex
                return (
                  <li key={topic.number} className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] ${
                        done === total || isCurrent ? 'bg-[var(--ink)] text-[var(--bg)]' : 'border border-[var(--rule)] text-[var(--text-muted)]'
                      }`}
                    >
                      <i className={done === total ? 'fa-solid fa-check' : topic.icon}></i>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[15px] font-semibold ${isCurrent ? 'text-[var(--ink)]' : 'text-[var(--text)]'}`}>
                        {topic.number}. {topic.shortTitle}
                      </span>
                      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[var(--paper-2)]">
                        <span className="block h-full rounded-full bg-[var(--ink)]" style={{ width: `${(done / total) * 100}%` }}></span>
                      </span>
                    </span>
                    {topicHasBank(topic.number) && (done === total || isPreviewTopic(topic.number)) ? (
                      <button
                        type="button"
                        onClick={() => openExam(topic.number)}
                        aria-label={`Examen del Tema ${topic.number}`}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold ${examPassed(topic.number) ? 'bg-[var(--ink)] text-[var(--bg)]' : 'border border-[var(--ink)] text-[var(--ink)]'}`}
                      >
                        <i className={`fa-solid ${examPassed(topic.number) ? 'fa-check' : 'fa-graduation-cap'} text-[10px]`}></i>
                        Examen
                      </button>
                    ) : (
                      <span className="note-num shrink-0 text-xs text-[var(--text-muted)]">
                        {done}/{total}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>

          {!isGuest && user.diagnostico?.topics && (
            <section className="note-card p-6">
              <div className="note-wide text-[10px] font-extrabold text-[var(--ink)]">TU DIAGNÓSTICO</div>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <span className="note-display text-2xl font-black text-[var(--text)]">{user.diagnostico.level}</span>
                <span className="note-num text-sm font-semibold text-[var(--text-muted)]">{user.diagnostico.knowledge}% de dominio</span>
              </div>
              <div className="mt-3 flex gap-1" aria-hidden="true">
                {user.diagnostico.topics.map((item) => (
                  <span key={item.topic} className="h-2 flex-1 rounded-full" style={{ background: item.correct / item.total >= 0.67 ? 'var(--ink)' : item.correct / item.total >= 0.34 ? 'color-mix(in srgb,var(--ink) 45%,var(--paper-2))' : 'var(--paper-2)' }}></span>
                ))}
              </div>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text-muted)]">
                Pon atención desde la lección {COURSE_LESSONS[user.diagnostico.startLesson || 0]?.id}: ahí empiezan los temas que aún no dominas.
              </p>
              <Link to="/diagnostico" className="mt-3 inline-flex items-center gap-2 text-[14px] font-bold text-[var(--ink)]">
                Repetir diagnóstico
                <i className="fa-solid fa-arrow-right text-[11px]"></i>
              </Link>
            </section>
          )}

          <section className="note-paper relative isolate overflow-hidden rounded-[20px] p-6">
            <SmallRosette className="pointer-events-none absolute -bottom-10 -right-10 -z-10 h-36 w-36 opacity-50" />
            <h2 className="note-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)]">
              <i className="fa-solid fa-signal text-base text-[var(--ink)]"></i>
              Tres niveles, un camino
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-muted)]">
              Empiezas como principiante con economía y mercados, pasas a intermedio con indicadores, blockchain y riesgo, y terminas en avanzado con DeFi.
            </p>
          </section>
      </div>

      {finishedTopic !== null && (
        <TopicDoneModal
          topicIndex={finishedTopic}
          examPassed={examPassed(COURSE_TOPICS[finishedTopic].number)}
          onExam={() => openExam(COURSE_TOPICS[finishedTopic].number)}
          onClose={() => setFinishedTopic(null)}
        />
      )}
      {isGuest && isGuestGateOpen && <GuestSignupGate onClose={() => setIsGuestGateOpen(false)} />}
    </div>
  )
}
