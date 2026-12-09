import { USER_ENDPOINTS } from '../config/api'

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
  cover?: string | null
  accent_color?: string | null
  theme?: string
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
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options?.headers,
    },
  })

  const json: BackendResponse<T> = await res.json().catch(() => ({
    success: false,
    error: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
  }))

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

  checkHealth: async (): Promise<{ status: string; database: string }> => {
    return userRequest<{ status: string; database: string }>(USER_ENDPOINTS.HEALTH)
  },
}
