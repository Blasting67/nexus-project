import { USER_ENDPOINTS } from '../config/api'
import type { DiagnosticResult } from '../types/platform'

const AUTH_TOKEN_KEY = 'clever_auth_token'

export const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export const setAuthToken = (token: string | undefined | null): void => {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token)
    else localStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    return
  }
}

export const clearAuthToken = (): void => setAuthToken(null)

export interface BackendUser {
  id: number
  name: string
  username: string
  email: string
  role: string
  is_active: number | boolean
  avatar: string | null
  bio?: string | null
  goal?: string | null
  learning_style?: string | null
  onboarding_completed?: number | boolean
  diagnostico_completed?: number | boolean
  level?: number
  level_label?: string
  xp?: number
  xp_to_next?: number
  coins?: number
  streak?: number
  last_active_date?: string | null
  cover?: string | null
  accent_color?: string | null
  theme?: string
  token?: string
  created_at: string
  updated_at?: string
}

export interface BackendResponse<T = unknown> {
  success: boolean
  message?: string
  error?: string
  data?: T
  details?: unknown
}

export interface BackendLessonCheckpoint {
  lesson_id: string
  step: number
  furthest: number
  total_steps: number
  checks: string[]
  plan: boolean[]
  self: boolean[]
  is_completed: boolean
  updated_at?: string
}

export interface BackendQuizEntry {
  attempts: number
  best: number
  last: number
  total: number
  passed: boolean
  missed: string[]
  updatedAt: number
}

export interface BackendProgress {
  stats: {
    level: number
    level_label: string
    xp: number
    xp_to_next: number
    coins: number
    streak: number
    last_active_date: string | null
    onboarding_completed: boolean
    diagnostico_completed: boolean
    learning_style: string | null
  }
  module_progress: Record<string, number[]>
  lesson_surveys: Record<string, Record<string, { clarity: number | null; nextStep: string; completedAt: number }>>
  checkpoints: Record<string, BackendLessonCheckpoint>
  quiz_progress: {
    lessons: Record<string, BackendQuizEntry>
    topics: Record<string, BackendQuizEntry>
  }
  activity: { text: string; date: number }[]
  interests?: string[]
  diagnostic?: DiagnosticResult | null
  tutorials?: string[]
}

export interface BackendCustomization {
  user_id: number
  banner_style: string
  banner_color_a: string | null
  banner_color_b: string | null
  banner_speed: number
  frame_style: string
  frame_color: string | null
  avatar_shape: string
  show_level_ring: boolean
  status_text: string | null
  status_icon: string
  profile_layout: string
  nav_style: string
  learn_world: string
  density: string
  glow: boolean
  tilt: boolean
  show_streak_calendar: boolean
  show_level_journey: boolean
  home_greeting: string
  home_greeting_text: string | null
  home_lesson_bg: string
  home_sidebar_left: boolean
  home_mascot: boolean
  home_credential_cover: boolean
  home_compact: boolean
  home_layout_config: Record<string, unknown> | null
  widgets_config: Record<string, boolean> | null
  public_profile_config: Record<string, boolean> | null
  theme: string
  accent_color: string | null
  owned: string[]
}

async function userRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  }
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(url, {
    ...options,
    headers,
  })

  const json: BackendResponse<T> = await res.json().catch(() => ({
    success: false,
    error: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
  }))

  if (res.status === 401 && token && !url.includes('/login') && !url.includes('/password') && !(options?.method === 'DELETE' && /\/api\/users\/\d+$/.test(url))) {
    clearAuthToken()
    window.dispatchEvent(new CustomEvent('clever:auth-expired'))
  }

  if (!res.ok || json.success === false) {
    const errorMsg = json.error || json.message || 'Ocurrió un problema. Inténtalo de nuevo.'
    throw new Error(errorMsg)
  }

  return (json.data ?? json) as T
}

export const userService = {
  createUser: async (payload: {
    name: string
    username: string
    email: string
    password: string
    avatar?: string | null
  }): Promise<BackendUser> => {
    return userRequest<BackendUser>(USER_ENDPOINTS.USERS, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  loginUser: async (payload: {
    identifier: string
    password: string
  }): Promise<BackendUser> => {
    return userRequest<BackendUser>(USER_ENDPOINTS.LOGIN, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  getMe: async (): Promise<BackendUser> => {
    return userRequest<BackendUser>(USER_ENDPOINTS.AUTH_ME)
  },

  logoutSession: async (): Promise<void> => {
    await userRequest<null>(USER_ENDPOINTS.AUTH_LOGOUT, { method: 'POST' })
  },

  updatePassword: async (id: number | string, currentPassword: string, newPassword: string): Promise<void> => {
    await userRequest<null>(USER_ENDPOINTS.USER_PASSWORD(id), {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  },

  deactivateAccount: async (id: number | string, password: string): Promise<void> => {
    await userRequest<null>(USER_ENDPOINTS.USER_DETAIL(id), {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    })
  },

  uploadImage: async (id: number | string, type: 'avatar' | 'cover', file: Blob, filename = 'image.jpg'): Promise<BackendUser> => {
    const token = getAuthToken()
    const form = new FormData()
    form.append('type', type)
    form.append('file', file, filename)

    const res = await fetch(USER_ENDPOINTS.USER_IMAGE(id), {
      method: 'POST',
      headers: token ? { Accept: 'application/json', Authorization: `Bearer ${token}` } : { Accept: 'application/json' },
      body: form,
    })

    const json: BackendResponse<BackendUser> = await res.json().catch(() => ({
      success: false,
      error: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
    }))

    if (!res.ok || json.success === false) {
      throw new Error(json.error || json.message || 'No se pudo subir la imagen.')
    }

    return (json.data ?? json) as BackendUser
  },

  saveInterests: async (id: number | string, interests: string[]): Promise<string[]> => {
    return userRequest<string[]>(USER_ENDPOINTS.INTERESTS(id), {
      method: 'PUT',
      body: JSON.stringify({ interests }),
    })
  },

  saveDiagnostic: async (id: number | string, result: DiagnosticResult): Promise<DiagnosticResult | null> => {
    return userRequest<DiagnosticResult | null>(USER_ENDPOINTS.DIAGNOSTICS(id), {
      method: 'POST',
      body: JSON.stringify(result),
    })
  },

  completeTutorial: async (id: number | string, pageKey: string): Promise<string[]> => {
    return userRequest<string[]>(USER_ENDPOINTS.TUTORIALS(id), {
      method: 'POST',
      body: JSON.stringify({ page_key: pageKey }),
    })
  },

  getUser: async (id: number | string): Promise<BackendUser> => {
    return userRequest<BackendUser>(USER_ENDPOINTS.USER_DETAIL(id))
  },

  listUsers: async (): Promise<BackendUser[]> => {
    return userRequest<BackendUser[]>(USER_ENDPOINTS.USERS)
  },

  updateUser: async (id: number | string, payload: Record<string, unknown>): Promise<BackendUser> => {
    return userRequest<BackendUser>(USER_ENDPOINTS.USER_DETAIL(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  getCustomization: async (id: number | string): Promise<BackendCustomization> => {
    return userRequest<BackendCustomization>(USER_ENDPOINTS.CUSTOMIZATION(id))
  },

  updateCustomization: async (id: number | string, payload: Record<string, unknown>): Promise<BackendCustomization> => {
    return userRequest<BackendCustomization>(USER_ENDPOINTS.CUSTOMIZATION(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  resetCustomization: async (id: number | string): Promise<BackendCustomization> => {
    return userRequest<BackendCustomization>(USER_ENDPOINTS.CUSTOMIZATION_RESET(id), { method: 'POST' })
  },

  addOwnedItem: async (id: number | string, itemKey: string): Promise<unknown> => {
    return userRequest<unknown>(USER_ENDPOINTS.OWNED_ITEMS(id), {
      method: 'POST',
      body: JSON.stringify({ item_key: itemKey }),
    })
  },

  getProgress: async (id: number | string): Promise<BackendProgress> => {
    return userRequest<BackendProgress>(USER_ENDPOINTS.PROGRESS(id))
  },

  updateProgressStats: async (id: number | string, payload: Record<string, unknown>): Promise<BackendProgress['stats']> => {
    return userRequest<BackendProgress['stats']>(USER_ENDPOINTS.PROGRESS_STATS(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  saveModuleProgress: async (id: number | string, payload: Record<string, unknown>): Promise<{ module_progress: Record<string, number[]>; lesson_surveys: BackendProgress['lesson_surveys'] }> => {
    return userRequest<{ module_progress: Record<string, number[]>; lesson_surveys: BackendProgress['lesson_surveys'] }>(USER_ENDPOINTS.PROGRESS_MODULES(id), {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  getLessonCheckpoint: async (id: number | string, lessonId: string): Promise<BackendLessonCheckpoint | null> => {
    return userRequest<BackendLessonCheckpoint | null>(USER_ENDPOINTS.LESSON_CHECKPOINT(id, lessonId))
  },

  saveLessonCheckpoint: async (
    id: number | string,
    lessonId: string,
    payload: {
      step: number
      furthest: number
      total_steps: number
      checks: string[]
      plan: boolean[]
      self: boolean[]
      is_completed?: boolean
    },
    options?: { keepalive?: boolean },
  ): Promise<BackendLessonCheckpoint | null> => {
    return userRequest<BackendLessonCheckpoint | null>(USER_ENDPOINTS.LESSON_CHECKPOINT(id, lessonId), {
      method: 'PUT',
      body: JSON.stringify(payload),
      keepalive: options?.keepalive,
    })
  },

  saveQuizProgress: async (
    id: number | string,
    payload: {
      scope: 'lesson' | 'topic'
      record_key: string
      attempts: number
      best: number
      last: number
      total: number
      passed: boolean
      missed: string[]
    },
  ): Promise<BackendProgress['quiz_progress']> => {
    return userRequest<BackendProgress['quiz_progress']>(USER_ENDPOINTS.PROGRESS_QUIZZES(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  logUserActivity: async (id: number | string, description: string): Promise<{ id: number; text: string; date: number }> => {
    return userRequest<{ id: number; text: string; date: number }>(USER_ENDPOINTS.ACTIVITY(id), {
      method: 'POST',
      body: JSON.stringify({ description }),
    })
  },

  checkHealth: async (): Promise<{ status: string; database: string }> => {
    return userRequest<{ status: string; database: string }>(USER_ENDPOINTS.HEALTH)
  },
}
