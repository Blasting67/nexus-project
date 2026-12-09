import { useCallback, useSyncExternalStore } from 'react'
import {
  AVATAR_SHAPES,
  BANNER_STYLES,
  DEFAULT_CUSTOMIZATION,
  FRAME_STYLES,
  HOME_GREETINGS,
  HOME_LESSON_BACKGROUNDS,
  HOME_MAIN_SECTIONS,
  HOME_SIDE_SECTIONS,
  MAX_GREETING_LENGTH,
  LEARN_WORLDS,
  MAX_PINNED_ACHIEVEMENTS,
  MAX_STATUS_LENGTH,
  NAV_STYLES,
  PROFILE_LAYOUTS,
  STAT_OPTIONS,
} from '../data/profileCustomizationOptions'
import type { ProfileCustomization, StatId, UnlockRule } from '../types/profileCustomization'
import { userService } from './userService'
import type { BackendCustomization } from './userService'

const orderList = <T extends string>(raw: unknown, valid: { id: T }[]): T[] => {
  const ids = valid.map((item) => item.id)
  const given = Array.isArray(raw) ? (raw.filter((id, index, all) => ids.includes(id as T) && all.indexOf(id) === index) as T[]) : []
  return [...given, ...ids.filter((id) => !given.includes(id))]
}

const STORAGE_PREFIX = 'clever_profile_customization_'

const buildKey = (username: string) => `${STORAGE_PREFIX}${username || 'guest'}`

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const isHexColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)

const pick = <T extends string>(value: unknown, options: { id: T }[], fallback: T): T =>
  options.some((option) => option.id === value) ? (value as T) : fallback

export const sanitizeCustomization = (raw: Partial<ProfileCustomization>): ProfileCustomization => {
  const base = DEFAULT_CUSTOMIZATION
  const validStats = STAT_OPTIONS.map((option) => option.id)
  const visibleStats = Array.isArray(raw.visibleStats)
    ? (raw.visibleStats.filter((id) => validStats.includes(id as StatId)) as StatId[])
    : base.visibleStats

  return {
    bannerStyle: pick(raw.bannerStyle, BANNER_STYLES, base.bannerStyle),
    bannerColorA: isHexColor(raw.bannerColorA) ? raw.bannerColorA : '',
    bannerColorB: isHexColor(raw.bannerColorB) ? raw.bannerColorB : '',
    bannerSpeed: clamp(Number(raw.bannerSpeed ?? base.bannerSpeed) || base.bannerSpeed, 0.4, 2.5),
    frameStyle: pick(raw.frameStyle, FRAME_STYLES, base.frameStyle),
    frameColor: isHexColor(raw.frameColor) ? raw.frameColor : '',
    avatarShape: pick(raw.avatarShape, AVATAR_SHAPES, base.avatarShape),
    showLevelRing: typeof raw.showLevelRing === 'boolean' ? raw.showLevelRing : base.showLevelRing,
    status: String(raw.status ?? '').slice(0, MAX_STATUS_LENGTH),
    statusIcon: typeof raw.statusIcon === 'string' && raw.statusIcon ? raw.statusIcon : base.statusIcon,
    pinnedAchievements: Array.isArray(raw.pinnedAchievements) ? raw.pinnedAchievements.map(String).slice(0, MAX_PINNED_ACHIEVEMENTS) : [],
    visibleStats: visibleStats.length > 0 ? visibleStats : base.visibleStats,
    showStreakCalendar: typeof raw.showStreakCalendar === 'boolean' ? raw.showStreakCalendar : base.showStreakCalendar,
    showLevelJourney: typeof raw.showLevelJourney === 'boolean' ? raw.showLevelJourney : base.showLevelJourney,
    glow: typeof raw.glow === 'boolean' ? raw.glow : base.glow,
    tilt: typeof raw.tilt === 'boolean' ? raw.tilt : base.tilt,
    density: raw.density === 'compact' ? 'compact' : 'comfortable',
    profileLayout: pick(raw.profileLayout, PROFILE_LAYOUTS, base.profileLayout),
    navStyle: pick(raw.navStyle, NAV_STYLES, base.navStyle),
    learnWorld: pick(raw.learnWorld, LEARN_WORLDS, base.learnWorld),
    owned: Array.isArray(raw.owned) ? Array.from(new Set(raw.owned.map(String))).slice(0, 80) : [],
    adminMode: raw.adminMode === true,
    homeMain: orderList(raw.homeMain, HOME_MAIN_SECTIONS),
    homeSide: orderList(raw.homeSide, HOME_SIDE_SECTIONS),
    homeHidden: Array.isArray(raw.homeHidden) ? raw.homeHidden.map(String).filter((id) => id !== 'lesson') : [],
    homeGreeting: pick(raw.homeGreeting, HOME_GREETINGS, base.homeGreeting),
    homeGreetingText: String(raw.homeGreetingText ?? '').slice(0, MAX_GREETING_LENGTH),
    homeSidebarLeft: raw.homeSidebarLeft === true,
    homeMascot: typeof raw.homeMascot === 'boolean' ? raw.homeMascot : base.homeMascot,
    homeCredentialCover: raw.homeCredentialCover === true,
    homeCompact: raw.homeCompact === true,
    homeLessonBg: pick(raw.homeLessonBg, HOME_LESSON_BACKGROUNDS, base.homeLessonBg),
  }
}

export const loadProfileCustomization = (username: string): ProfileCustomization => {
  try {
    const stored = window.localStorage.getItem(buildKey(username))
    if (!stored) return DEFAULT_CUSTOMIZATION
    return sanitizeCustomization(JSON.parse(stored) as Partial<ProfileCustomization>)
  } catch {
    return DEFAULT_CUSTOMIZATION
  }
}

export const saveProfileCustomization = (username: string, value: ProfileCustomization): boolean => {
  try {
    window.localStorage.setItem(buildKey(username), JSON.stringify(sanitizeCustomization(value)))
    return true
  } catch {
    return false
  }
}

const listeners = new Set<() => void>()
let cache: { username: string; value: ProfileCustomization } | null = null

const notify = () => listeners.forEach((listener) => listener())

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getProfileCustomization = (username: string): ProfileCustomization => {
  if (!cache || cache.username !== username) cache = { username, value: loadProfileCustomization(username) }
  return cache.value
}

const userIds = new Map<string, number>()
const serverOwned = new Map<string, Set<string>>()
const pushTimers = new Map<string, ReturnType<typeof setTimeout>>()

const toBackendPayload = (value: ProfileCustomization) => ({
  banner_style: value.bannerStyle,
  banner_color_a: value.bannerColorA || null,
  banner_color_b: value.bannerColorB || null,
  banner_speed: value.bannerSpeed,
  frame_style: value.frameStyle,
  frame_color: value.frameColor || null,
  avatar_shape: value.avatarShape,
  show_level_ring: value.showLevelRing,
  status_text: value.status || null,
  status_icon: value.statusIcon,
  profile_layout: value.profileLayout,
  nav_style: value.navStyle,
  learn_world: value.learnWorld,
  density: value.density,
  glow: value.glow,
  tilt: value.tilt,
  show_streak_calendar: value.showStreakCalendar,
  show_level_journey: value.showLevelJourney,
  home_greeting: value.homeGreeting,
  home_greeting_text: value.homeGreetingText || null,
  home_lesson_bg: value.homeLessonBg,
  home_sidebar_left: value.homeSidebarLeft,
  home_mascot: value.homeMascot,
  home_credential_cover: value.homeCredentialCover,
  home_compact: value.homeCompact,
  home_layout_config: {
    homeMain: value.homeMain,
    homeSide: value.homeSide,
    homeHidden: value.homeHidden,
    visibleStats: value.visibleStats,
    pinnedAchievements: value.pinnedAchievements,
  },
})

const fromBackendCustomization = (data: BackendCustomization, local: ProfileCustomization): ProfileCustomization => {
  const layout = (data.home_layout_config || {}) as Partial<ProfileCustomization>
  return sanitizeCustomization({
    bannerStyle: data.banner_style as ProfileCustomization['bannerStyle'],
    bannerColorA: data.banner_color_a || '',
    bannerColorB: data.banner_color_b || '',
    bannerSpeed: data.banner_speed,
    frameStyle: data.frame_style as ProfileCustomization['frameStyle'],
    frameColor: data.frame_color || '',
    avatarShape: data.avatar_shape as ProfileCustomization['avatarShape'],
    showLevelRing: data.show_level_ring,
    status: data.status_text || '',
    statusIcon: data.status_icon,
    profileLayout: data.profile_layout as ProfileCustomization['profileLayout'],
    navStyle: data.nav_style as ProfileCustomization['navStyle'],
    learnWorld: data.learn_world as ProfileCustomization['learnWorld'],
    density: data.density as ProfileCustomization['density'],
    glow: data.glow,
    tilt: data.tilt,
    showStreakCalendar: data.show_streak_calendar,
    showLevelJourney: data.show_level_journey,
    homeGreeting: data.home_greeting as ProfileCustomization['homeGreeting'],
    homeGreetingText: data.home_greeting_text || '',
    homeLessonBg: data.home_lesson_bg as ProfileCustomization['homeLessonBg'],
    homeSidebarLeft: data.home_sidebar_left,
    homeMascot: data.home_mascot,
    homeCredentialCover: data.home_credential_cover,
    homeCompact: data.home_compact,
    homeMain: layout.homeMain,
    homeSide: layout.homeSide,
    homeHidden: layout.homeHidden,
    visibleStats: layout.visibleStats,
    pinnedAchievements: layout.pinnedAchievements,
    owned: Array.from(new Set([...data.owned, ...local.owned])),
    adminMode: local.adminMode,
  })
}

const pushToBackend = async (username: string) => {
  const userId = userIds.get(username)
  if (!userId) return
  const value = getProfileCustomization(username)
  try {
    await userService.updateCustomization(userId, toBackendPayload(value))
    const known = serverOwned.get(username) || new Set<string>()
    for (const key of value.owned) {
      if (known.has(key)) continue
      await userService.addOwnedItem(userId, key)
      known.add(key)
    }
    serverOwned.set(username, known)
  } catch {
    return
  }
}

const schedulePush = (username: string) => {
  if (!userIds.has(username)) return
  const existing = pushTimers.get(username)
  if (existing) clearTimeout(existing)
  pushTimers.set(
    username,
    setTimeout(() => {
      pushTimers.delete(username)
      void pushToBackend(username)
    }, 600),
  )
}

export const syncProfileCustomization = async (userId: number, username: string): Promise<void> => {
  userIds.set(username, userId)
  const local = getProfileCustomization(username)
  const data = await userService.getCustomization(userId)
  serverOwned.set(username, new Set(data.owned))
  const next = fromBackendCustomization(data, local)
  saveProfileCustomization(username, next)
  cache = { username, value: next }
  notify()
  if (next.owned.some((key) => !data.owned.includes(key))) schedulePush(username)
}

export const updateProfileCustomization = (username: string, patch: Partial<ProfileCustomization>): boolean => {
  const next = sanitizeCustomization({ ...getProfileCustomization(username), ...patch })
  const ok = saveProfileCustomization(username, next)
  cache = { username, value: next }
  notify()
  schedulePush(username)
  return ok
}

export const resetProfileCustomization = (username: string): boolean => {
  const owned = getProfileCustomization(username).owned
  const adminMode = getProfileCustomization(username).adminMode
  return updateProfileCustomization(username, { ...DEFAULT_CUSTOMIZATION, owned, adminMode })
}

export const useProfileCustomization = (username: string) => {
  const value = useSyncExternalStore(
    subscribe,
    () => getProfileCustomization(username),
    () => DEFAULT_CUSTOMIZATION,
  )
  const update = useCallback((patch: Partial<ProfileCustomization>) => updateProfileCustomization(username, patch), [username])
  return [value, update] as const
}

export type UnlockState = { unlocked: true } | { unlocked: false; reason: 'price'; price: number } | { unlocked: false; reason: 'level'; level: number }

export const getUnlockState = (key: string, rule: UnlockRule | undefined, owned: string[], userLevel: number, adminMode = false): UnlockState => {
  if (!rule || adminMode) return { unlocked: true }
  if (rule.level && userLevel < rule.level) return { unlocked: false, reason: 'level', level: rule.level }
  if (rule.price && !owned.includes(key)) return { unlocked: false, reason: 'price', price: rule.price }
  return { unlocked: true }
}
