import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ACHIEVEMENTS, MENTOR_KNOWLEDGE, MISSIONS_BY_CATEGORY, MODULES_BY_CATEGORY } from '../data/catalog'
import type { DiagnosticResult, MentorMessage, UserProfile } from '../types/platform'
import { clearAuthToken, getAuthToken, setAuthToken, userService } from '../services/userService'
import { syncProfileCustomization } from '../services/profileCustomizationService'

interface ToastItem {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

interface PlatformContextType {
  user: UserProfile
  isGuest: boolean
  toasts: ToastItem[]
  isMentorOpen: boolean
  mentorMessages: MentorMessage[]
  login: (identifier: string, pass: string) => Promise<boolean>
  register: (name: string, username: string, email: string, pass: string) => Promise<boolean>
  logout: () => void
  addXP: (amount: number) => void
  addCoins: (amount: number) => void
  unlockAchievement: (id: string) => void
  logActivity: (text: string) => void
  completeModule: (catId: string, idx: number) => void
  completeMission: (catId: string) => void
  saveDiagnostic: (result: DiagnosticResult) => void
  updateUserProfile: (updates: Partial<UserProfile>) => void
  addCommunityPost: (catId: string, text: string) => void
  likeCommunityPost: (postId: string) => void
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void
  dismissToast: (id: string) => void
  setIsMentorOpen: (open: boolean) => void
  sendMentorMessage: (text: string) => void
  setTheme: (theme: string) => void
  setAccentColor: (color: string) => void
}

const STORAGE_KEY_USERS = 'edu_users'
const STORAGE_KEY_SESSION = 'edu_session'

const getGuestUser = (): UserProfile => ({
  name: 'Invitado',
  username: 'guest',
  email: 'invitado@cleverkor.local',
  isGuest: true,
  createdAt: Date.now(),
  onboardingCompleted: true,
  diagnosticoCompleted: false,
  interests: ['trading', 'gaming'],
  goal: 'Aprender trading y finanzas de forma interactiva',
  level: 1,
  levelLabel: 'Explorador',
  xp: 0,
  xpToNext: 500,
  coins: 50,
  streak: 1,
  lastActiveDate: new Date().toDateString(),
  _lastMissionDate: null,
  achievements: [],
  diagnostico: null,
  theme: 'light',
  accentColor: '#0284c7',
  avatar: null,
  cover: null,
  widgets: { mision: true, mercado: true, progreso: true, mentor: true, recomendaciones: true, racha: true, comunidad: true },
  publicProfile: { logros: true, estadisticas: true, nivel: true, actividad: true, intereses: true },
  activity: [],
  moduleProgress: { trading: [] },
})

const createNewUser = (name: string, username: string, email: string, pass: string): UserProfile => ({
  name,
  username,
  email,
  isGuest: false,
  createdAt: Date.now(),
  onboardingCompleted: false,
  diagnosticoCompleted: false,
  interests: ['trading', 'gaming'],
  goal: 'Aprender desde cero',
  level: 1,
  levelLabel: 'Explorador',
  xp: 0,
  xpToNext: 500,
  coins: 100,
  streak: 1,
  lastActiveDate: new Date().toDateString(),
  _lastMissionDate: null,
  achievements: [],
  diagnostico: null,
  theme: 'light',
  accentColor: '#0284c7',
  avatar: null,
  cover: null,
  widgets: { mision: true, mercado: true, progreso: true, mentor: true, recomendaciones: true, racha: true, comunidad: true },
  publicProfile: { logros: true, estadisticas: true, nivel: true, actividad: true, intereses: true },
  activity: [{ text: 'Registro completado', date: Date.now() }],
  moduleProgress: {},
  _demoPassword: pass,
})

const getLevelTitle = (lvl: number): string => {
  if (lvl < 3) return 'Explorador'
  if (lvl < 6) return 'Aprendiz'
  if (lvl < 10) return 'Analista'
  if (lvl < 15) return 'Estratega'
  return 'Maestro'
}

const PlatformContext = createContext<PlatformContextType | null>(null)

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [isMentorOpen, setIsMentorOpen] = useState(false)
  const [mentorMessages, setMentorMessages] = useState<MentorMessage[]>([
    {
      id: 'init-msg',
      from: 'bot',
      text: 'Hola. Soy Kor. ¿Qué duda deseas resolver hoy?',
      timestamp: Date.now(),
    },
  ])

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const newToast: ToastItem = {
      id: Math.random().toString(36).substring(2, 9),
      message,
      type,
    }
    setToasts((prev) => [...prev, newToast])
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const activeUsername = localStorage.getItem(STORAGE_KEY_SESSION)
      if (activeUsername) {
        const storedUsers = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || '{}')
        if (storedUsers[activeUsername]) {
          if (storedUsers[activeUsername].id && !getAuthToken()) {
            localStorage.removeItem(STORAGE_KEY_SESSION)
            return getGuestUser()
          }
          return storedUsers[activeUsername]
        }
      }
    } catch {
      return getGuestUser()
    }
    return getGuestUser()
  })

  useEffect(() => {
    const onExpired = () => {
      localStorage.removeItem(STORAGE_KEY_SESSION)
      setUser(getGuestUser())
      showToast('Tu sesión expiró. Inicia sesión de nuevo.', 'info')
    }
    window.addEventListener('clever:auth-expired', onExpired)
    return () => window.removeEventListener('clever:auth-expired', onExpired)
  }, [showToast])

  useEffect(() => {
    if (!user.id || user.isGuest || !getAuthToken()) return
    let alive = true
    userService
      .getMe()
      .then((me) => {
        if (!alive) return
        setUser((prev) => {
          if (prev.id !== me.id) return prev
          return {
            ...prev,
            name: me.name,
            email: me.email,
            avatar: me.avatar ?? prev.avatar,
            cover: me.cover ?? prev.cover,
            bio: me.bio ?? prev.bio,
            goal: me.goal ?? prev.goal,
            streak: me.streak ?? prev.streak,
            lastActiveDate: me.last_active_date ?? prev.lastActiveDate,
          }
        })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [user.id, user.isGuest])

  useEffect(() => {
    if (!user.isGuest) {
      try {
        const storedUsers = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || '{}')
        storedUsers[user.username] = user
        localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(storedUsers))
      } catch (e) {
        console.error(e)
      }
    }
    document.documentElement.setAttribute('data-theme', user.theme || 'light')
    const accent = (user.accentColor || '').toLowerCase()
    if (accent && accent !== '#0284c7') {
      document.documentElement.style.setProperty('--primary', accent)
    } else {
      document.documentElement.style.removeProperty('--primary')
    }
  }, [user])

  useEffect(() => {
    if (!user.id || user.isGuest) return
    let alive = true
    syncProfileCustomization(user.id, user.username).catch(() => undefined)
    userService
      .getProgress(user.id)
      .then((progress) => {
        if (!alive) return
        Object.entries(progress.checkpoints || {}).forEach(([lessonId, cp]) => {
          const storageKey = `clever_lesson_${user.username || 'guest'}_${lessonId}`
          try {
            const rawLocal = localStorage.getItem(storageKey)
            const parsed = rawLocal ? (JSON.parse(rawLocal) as { step?: number; furthest?: number; checks?: string[]; plan?: boolean[]; self?: boolean[] }) : null
            const localFurthest = Number(parsed?.furthest ?? 0)
            const localStep = Number(parsed?.step ?? 0)
            if (!parsed || cp.furthest > localFurthest || (localStep === 0 && cp.step > 0)) {
              const merged = {
                step: cp.step,
                furthest: Math.max(cp.furthest, localFurthest),
                checks: Array.from(new Set([...(parsed?.checks || []), ...(cp.checks || [])])),
                plan: cp.plan?.length ? cp.plan : parsed?.plan || [],
                self: cp.self?.length ? cp.self : parsed?.self || [],
              }
              localStorage.setItem(storageKey, JSON.stringify(merged))
            }
          } catch {
            return
          }
        })
        window.dispatchEvent(new CustomEvent('clever:checkpoint-sync'))
        ;(progress.tutorials || []).forEach((pageKey) => {
          try {
            localStorage.setItem(`clever_tutorial_${pageKey}`, 'done')
          } catch {
            return
          }
        })

        setUser((prev) => {
          if (prev.id !== user.id) return prev
          const mergedModules: Record<string, number[]> = { ...prev.moduleProgress }
          Object.entries(progress.module_progress || {}).forEach(([cat, indices]) => {
            mergedModules[cat] = Array.from(new Set([...(mergedModules[cat] || []), ...indices])).sort((a, b) => a - b)
          })
          const mergedSurveys: NonNullable<UserProfile['lessonSurveys']> = { ...(prev.lessonSurveys || {}) }
          Object.entries(progress.lesson_surveys || {}).forEach(([cat, map]) => {
            mergedSurveys[cat] = { ...(mergedSurveys[cat] || {}) }
            Object.entries(map).forEach(([idx, val]) => {
              mergedSurveys[cat][Number(idx)] = val
            })
          })
          const prevQuiz = prev.quizProgress || { seen: {}, lessons: {}, topics: {} }
          return {
            ...prev,
            level: progress.stats.level,
            levelLabel: progress.stats.level_label,
            xp: progress.stats.xp,
            xpToNext: progress.stats.xp_to_next,
            coins: progress.stats.coins,
            streak: progress.stats.streak,
            lastActiveDate: progress.stats.last_active_date ?? prev.lastActiveDate,
            onboardingCompleted: progress.stats.onboarding_completed || prev.onboardingCompleted,
            diagnosticoCompleted: progress.stats.diagnostico_completed || prev.diagnosticoCompleted,
            learningStyle: progress.stats.learning_style ?? prev.learningStyle,
            interests: progress.interests?.length ? progress.interests : prev.interests,
            diagnostico: progress.diagnostic ?? prev.diagnostico,
            moduleProgress: mergedModules,
            lessonSurveys: mergedSurveys,
            quizProgress: {
              seen: prevQuiz.seen || {},
              lessons: { ...(progress.quiz_progress?.lessons || {}), ...prevQuiz.lessons },
              topics: { ...(progress.quiz_progress?.topics || {}), ...prevQuiz.topics },
            },
            activity: progress.activity?.length ? progress.activity : prev.activity,
          }
        })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [user.id, user.username, user.isGuest])

  const userRef = useRef(user)
  userRef.current = user
  const statsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const scheduleStatsPush = useCallback(() => {
    if (statsTimerRef.current) clearTimeout(statsTimerRef.current)
    statsTimerRef.current = setTimeout(() => {
      statsTimerRef.current = null
      const current = userRef.current
      if (!current.id || current.isGuest) return
      userService
        .updateProgressStats(current.id, {
          level: current.level,
          level_label: current.levelLabel,
          xp: current.xp,
          xp_to_next: current.xpToNext,
          coins: current.coins,
          streak: current.streak,
          onboarding_completed: current.onboardingCompleted,
          diagnostico_completed: current.diagnosticoCompleted,
          learning_style: current.learningStyle ?? null,
        })
        .catch(() => undefined)
    }, 400)
  }, [])

  const pushUserFields = useCallback((updates: Partial<UserProfile>) => {
    const current = userRef.current
    if (!current.id || current.isGuest) return
    const payload: Record<string, unknown> = {}
    if (typeof updates.name === 'string' && updates.name.trim()) payload.name = updates.name
    if (typeof updates.email === 'string' && updates.email.trim()) payload.email = updates.email
    if (typeof updates.bio === 'string') payload.bio = updates.bio
    if (typeof updates.goal === 'string') payload.goal = updates.goal
    if (typeof updates.theme === 'string') payload.theme = updates.theme
    if (typeof updates.accentColor === 'string') payload.accentColor = updates.accentColor
    if (updates.avatar === null || (typeof updates.avatar === 'string' && (updates.avatar.startsWith('preset:') || updates.avatar.startsWith('/uploads/')))) {
      payload.avatar = updates.avatar
    }
    if (updates.cover === null || (typeof updates.cover === 'string' && updates.cover.startsWith('/uploads/'))) {
      payload.cover = updates.cover
    }
    if (Object.keys(payload).length === 0) return
    userService.updateUser(current.id, payload).catch(() => undefined)
  }, [])

  const login = useCallback(async (identifier: string, pass: string): Promise<boolean> => {
    try {
      const backendUser = await userService.loginUser({ identifier, password: pass })
      const storedUsers: Record<string, UserProfile> = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || '{}')
      const existing = storedUsers[backendUser.username] || createNewUser(backendUser.name, backendUser.username, backendUser.email, pass)
      const mergedUser: UserProfile = {
        ...existing,
        id: backendUser.id,
        name: backendUser.name,
        username: backendUser.username,
        email: backendUser.email,
        avatar: backendUser.avatar ?? existing.avatar,
        cover: backendUser.cover ?? existing.cover,
        bio: backendUser.bio ?? existing.bio,
        goal: backendUser.goal || existing.goal,
        learningStyle: backendUser.learning_style ?? existing.learningStyle,
        onboardingCompleted: backendUser.onboarding_completed !== undefined ? Boolean(backendUser.onboarding_completed) : existing.onboardingCompleted,
        diagnosticoCompleted: backendUser.diagnostico_completed !== undefined ? Boolean(backendUser.diagnostico_completed) : existing.diagnosticoCompleted,
        level: backendUser.level ?? existing.level,
        levelLabel: backendUser.level_label || existing.levelLabel,
        xp: backendUser.xp ?? existing.xp,
        xpToNext: backendUser.xp_to_next ?? existing.xpToNext,
        coins: backendUser.coins ?? existing.coins,
        streak: backendUser.streak ?? existing.streak,
        lastActiveDate: backendUser.last_active_date || existing.lastActiveDate,
        accentColor: backendUser.accent_color || existing.accentColor,
        theme: (backendUser.theme && backendUser.theme !== 'default' ? backendUser.theme : existing.theme) || 'light',
        isGuest: false,
      }
      if (backendUser.token) setAuthToken(backendUser.token)
      storedUsers[backendUser.username] = mergedUser
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(storedUsers))
      localStorage.setItem(STORAGE_KEY_SESSION, backendUser.username)
      setUser(mergedUser)
      showToast(`Sesión iniciada: ${backendUser.name}`, 'success')
      return true
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al iniciar sesión'
      showToast(msg, 'error')
      return false
    }
  }, [showToast])

  const register = useCallback(async (name: string, username: string, email: string, pass: string): Promise<boolean> => {
    try {
      const backendUser = await userService.createUser({
        name,
        username,
        email,
        password: pass,
      })
      const storedUsers: Record<string, UserProfile> = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || '{}')
      const newUser: UserProfile = {
        ...createNewUser(backendUser.name, backendUser.username, backendUser.email, pass),
        id: backendUser.id,
        avatar: backendUser.avatar || null,
        level: backendUser.level ?? 1,
        levelLabel: backendUser.level_label || 'Explorador',
        xp: backendUser.xp ?? 0,
        xpToNext: backendUser.xp_to_next ?? 500,
        coins: backendUser.coins ?? 100,
        streak: backendUser.streak ?? 1,
        theme: backendUser.theme && backendUser.theme !== 'default' ? backendUser.theme : 'light',
      }
      if (backendUser.token) setAuthToken(backendUser.token)
      storedUsers[backendUser.username] = newUser
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(storedUsers))
      localStorage.setItem(STORAGE_KEY_SESSION, backendUser.username)
      setUser(newUser)
      showToast(`Cuenta registrada para ${backendUser.name}`, 'success')
      return true
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar cuenta'
      showToast(msg, 'error')
      return false
    }
  }, [showToast])

  const logout = useCallback(() => {
    if (getAuthToken()) {
      userService.logoutSession().catch(() => undefined)
    }
    clearAuthToken()
    localStorage.removeItem(STORAGE_KEY_SESSION)
    setUser(getGuestUser())
    showToast('Sesión cerrada.', 'info')
  }, [showToast])

  const addXP = useCallback((amount: number) => {
    setUser((prev) => {
      let newXP = prev.xp + amount
      let newLevel = prev.level
      let nextXP = prev.xpToNext

      while (newXP >= nextXP) {
        newXP -= nextXP
        newLevel += 1
        nextXP = Math.round(nextXP * 1.25)
      }

      return {
        ...prev,
        xp: newXP,
        level: newLevel,
        xpToNext: nextXP,
        levelLabel: getLevelTitle(newLevel),
      }
    })
    scheduleStatsPush()
  }, [scheduleStatsPush])

  const addCoins = useCallback((amount: number) => {
    setUser((prev) => ({
      ...prev,
      coins: prev.coins + amount,
    }))
    scheduleStatsPush()
  }, [scheduleStatsPush])

  const unlockAchievement = useCallback((achId: string) => {
    setUser((prev) => {
      if (prev.achievements.includes(achId) || !ACHIEVEMENTS.some((a) => a.id === achId)) return prev
      return {
        ...prev,
        achievements: [...prev.achievements, achId],
      }
    })
  }, [])

  const logActivity = useCallback((text: string) => {
    setUser((prev) => ({
      ...prev,
      activity: [{ text, date: Date.now() }, ...prev.activity].slice(0, 15),
    }))
    const current = userRef.current
    if (current.id && !current.isGuest) {
      userService.logUserActivity(current.id, text).catch(() => undefined)
    }
  }, [])

  const completeModule = useCallback((catId: string, idx: number) => {
    setUser((prev) => {
      const current = prev.moduleProgress[catId] || []
      if (current.includes(idx)) return prev
      const updated = [...current, idx]
      return {
        ...prev,
        moduleProgress: {
          ...prev.moduleProgress,
          [catId]: updated,
        },
      }
    })
    const current = userRef.current
    if (current.id && !current.isGuest) {
      userService.saveModuleProgress(current.id, { category_id: catId, module_index: idx }).catch(() => undefined)
    }
    addXP(35)
    addCoins(15)
    logActivity(`Lección completada en ${catId}`)
    showToast('Lección completada. Tu avance quedó guardado.', 'success')
  }, [addCoins, addXP, logActivity, showToast])

  const completeMission = useCallback((catId: string) => {
    const mission = MISSIONS_BY_CATEGORY[catId] || MISSIONS_BY_CATEGORY.trading
    const today = new Date().toDateString()
    setUser((prev) => ({
      ...prev,
      _lastMissionDate: today,
    }))
    addXP(mission.xp)
    addCoins(mission.coins)
    unlockAchievement('first_challenge')
    logActivity(`Misión cumplida en ${catId}`)
    showToast('Misión completada', 'success')
  }, [addCoins, addXP, logActivity, showToast, unlockAchievement])

  const saveDiagnostic = useCallback((result: DiagnosticResult) => {
    setUser((prev) => ({
      ...prev,
      diagnostico: result,
      diagnosticoCompleted: true,
    }))
    const current = userRef.current
    if (current.id && !current.isGuest) {
      userService.saveDiagnostic(current.id, result).catch(() => undefined)
    }
    addXP(60)
    addCoins(30)
    unlockAchievement('diagnostico_ace')
    logActivity(`Diagnóstico de nivel en ${result.category}`)
    showToast('Diagnóstico evaluado con éxito.', 'success')
  }, [addCoins, addXP, logActivity, showToast, unlockAchievement])

  const updateUserProfile = useCallback((updates: Partial<UserProfile>) => {
    const previous = userRef.current
    setUser((prev) => ({ ...prev, ...updates }))
    pushUserFields(updates)

    if (previous.id && !previous.isGuest) {
      if (updates.interests && updates.interests.length > 0) {
        userService.saveInterests(previous.id, updates.interests).catch(() => undefined)
      }
      if (updates.onboardingCompleted !== undefined || updates.diagnosticoCompleted !== undefined || updates.learningStyle !== undefined) {
        scheduleStatsPush()
      }
      if (updates.lessonSurveys) {
        Object.entries(updates.lessonSurveys).forEach(([catId, modMap]) => {
          const prevMap = previous.lessonSurveys?.[catId] || {}
          Object.entries(modMap).forEach(([idxStr, survey]) => {
            const prevSurvey = prevMap[Number(idxStr)]
            if (!prevSurvey || prevSurvey.completedAt !== survey.completedAt || prevSurvey.clarity !== survey.clarity || prevSurvey.nextStep !== survey.nextStep) {
              userService
                .saveModuleProgress(previous.id!, {
                  category_id: catId,
                  module_index: Number(idxStr),
                  clarity: survey.clarity ?? null,
                  nextStep: survey.nextStep ?? null,
                })
                .catch(() => undefined)
            }
          })
        })
      }
      if (updates.quizProgress) {
        const prevLessons = previous.quizProgress?.lessons || {}
        Object.entries(updates.quizProgress.lessons || {}).forEach(([recordKey, rec]) => {
          const prevRec = prevLessons[recordKey]
          if (!prevRec || prevRec.updatedAt !== rec.updatedAt) {
            userService
              .saveQuizProgress(previous.id!, {
                scope: 'lesson',
                record_key: recordKey,
                attempts: rec.attempts,
                best: rec.best,
                last: rec.last,
                total: rec.total,
                passed: rec.passed,
                missed: rec.missed || [],
              })
              .catch(() => undefined)
          }
        })
        const prevTopics = previous.quizProgress?.topics || {}
        Object.entries(updates.quizProgress.topics || {}).forEach(([recordKey, rec]) => {
          const prevRec = prevTopics[recordKey]
          if (!prevRec || prevRec.updatedAt !== rec.updatedAt) {
            userService
              .saveQuizProgress(previous.id!, {
                scope: 'topic',
                record_key: recordKey,
                attempts: rec.attempts,
                best: rec.best,
                last: rec.last,
                total: rec.total,
                passed: rec.passed,
                missed: rec.missed || [],
              })
              .catch(() => undefined)
          }
        })
      }
    }
  }, [pushUserFields, scheduleStatsPush])

  const addCommunityPost = useCallback((catId: string, text: string) => {
    const newPost = {
      id: Math.random().toString(36).substring(2, 9),
      user: user.name || user.username,
      category: catId,
      text,
      reactions: 0,
      createdAt: Date.now(),
    }
    const stored = JSON.parse(localStorage.getItem('edu_community_posts') || '[]')
    localStorage.setItem('edu_community_posts', JSON.stringify([newPost, ...stored]))
    addXP(15)
    addCoins(10)
    unlockAchievement('community_voice')
    logActivity(`Publicación en comunidad de ${catId}`)
    showToast('Aporte publicado', 'success')
  }, [addCoins, addXP, logActivity, showToast, unlockAchievement, user.name, user.username])

  const likeCommunityPost = useCallback((postId: string) => {
    const stored = JSON.parse(localStorage.getItem('edu_community_posts') || '[]')
    const updated = stored.map((p: any) => (p.id === postId ? { ...p, reactions: p.reactions + 1 } : p))
    localStorage.setItem('edu_community_posts', JSON.stringify(updated))
    showToast('Reacción guardada', 'info')
  }, [showToast])

  const sendMentorMessage = useCallback((text: string) => {
    const userMsg: MentorMessage = {
      id: Math.random().toString(36).substring(2, 9),
      from: 'user',
      text,
      timestamp: Date.now(),
    }
    setMentorMessages((prev) => [...prev, userMsg])

    const lower = text.toLowerCase()
    let reply = ''

    if (lower.includes('pelicula') || lower.includes('cine')) {
      reply = 'El análisis técnico funciona como el guion de una película: los soportes marcan los puntos de inflexión y las tendencias marcan el arco narrativo. ¿Qué concepto técnico deseas repasar?'
    } else if (lower.includes('videojuego') || lower.includes('gaming')) {
      reply = 'En el mercado, cada activo tiene patrones reconocibles como las mecánicas de un videojuego: identificar soportes te da ventaja antes de ejecutar cualquier orden.'
    } else if (lower.includes('siguiente') || lower.includes('aprender')) {
      const cat = user.interests[0] || 'trading'
      const modules = MODULES_BY_CATEGORY[cat] || []
      const done = user.moduleProgress[cat] || []
      const nextIdx = modules.findIndex((_, idx) => !done.includes(idx))
      const nextName = nextIdx >= 0 ? modules[nextIdx] : modules[0]
      reply = `Te sugiero continuar con el módulo: "${nextName}" en la sección Aprender.`
    } else {
      let matchedKey = Object.keys(MENTOR_KNOWLEDGE).find((k) => lower.includes(k))
      if (matchedKey) {
        reply = MENTOR_KNOWLEDGE[matchedKey]
      } else {
        reply = 'Puedo asistirte con conceptos de análisis técnico, gestión de riesgo o sugerencias de estudio. ¿Qué tema deseas explorar?'
      }
    }

    setTimeout(() => {
      const botMsg: MentorMessage = {
        id: Math.random().toString(36).substring(2, 9),
        from: 'bot',
        text: reply,
        timestamp: Date.now(),
      }
      setMentorMessages((prev) => [...prev, botMsg])
    }, 300)
  }, [user.interests, user.moduleProgress])

  const setTheme = useCallback((theme: string) => {
    setUser((prev) => ({ ...prev, theme }))
    pushUserFields({ theme })
    showToast(`Tema: ${theme}`, 'info')
  }, [pushUserFields, showToast])

  const setAccentColor = useCallback((color: string) => {
    setUser((prev) => ({ ...prev, accentColor: color }))
    pushUserFields({ accentColor: color })
    showToast('Color de acento aplicado', 'info')
  }, [pushUserFields, showToast])

  const value = useMemo(
    () => ({
      user,
      isGuest: !!user.isGuest,
      toasts,
      isMentorOpen,
      mentorMessages,
      login,
      register,
      logout,
      addXP,
      addCoins,
      unlockAchievement,
      logActivity,
      completeModule,
      completeMission,
      saveDiagnostic,
      updateUserProfile,
      addCommunityPost,
      likeCommunityPost,
      showToast,
      dismissToast,
      setIsMentorOpen,
      sendMentorMessage,
      setTheme,
      setAccentColor,
    }),
    [
      user,
      toasts,
      isMentorOpen,
      mentorMessages,
      login,
      register,
      logout,
      addXP,
      addCoins,
      unlockAchievement,
      logActivity,
      completeModule,
      completeMission,
      saveDiagnostic,
      updateUserProfile,
      addCommunityPost,
      likeCommunityPost,
      showToast,
      dismissToast,
      sendMentorMessage,
      setTheme,
      setAccentColor,
    ],
  )

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
}

export const usePlatform = (): PlatformContextType => {
  const ctx = useContext(PlatformContext)
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider')
  }
  return ctx
}
