import type {
  AppLanguage,
  AppSettings,
  AppState,
  CookingPreferences,
  CuisineType,
  DietaryPreference,
  SpiceLevel,
} from '../types/appState'

/**
 * Device-local customer preferences. There is no customer preferences or
 * settings API, so these values never leave the browser. Account data
 * (profile, saved recipes, history) comes from the Laravel API instead.
 */
export const APP_STATE_STORAGE_KEY = 'rasalanka.app-state.v1'
export const APP_VERSION = '1.0.0'

export const DEFAULT_PREFERENCES: CookingPreferences = {
  dietary: 'none',
  spice: 'medium',
  cuisine: 'Sri Lankan',
}

export const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: false,
  darkMode: false,
  language: 'English',
}

const DIETARY_VALUES: DietaryPreference[] = ['none', 'vegetarian', 'vegan']
const SPICE_VALUES: SpiceLevel[] = ['mild', 'medium', 'spicy']
const CUISINE_VALUES: CuisineType[] = ['Sri Lankan', 'Other Asian']
const LANGUAGE_VALUES: AppLanguage[] = ['English', 'Sinhala', 'Tamil']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends string>(value: unknown, values: T[]): value is T {
  return typeof value === 'string' && values.includes(value as T)
}

export function createDefaultAppState(): AppState {
  return {
    preferences: { ...DEFAULT_PREFERENCES },
    settings: { ...DEFAULT_SETTINGS },
  }
}

function parsePreferences(value: unknown): CookingPreferences | null {
  if (
    !isRecord(value) ||
    !isOneOf(value.dietary, DIETARY_VALUES) ||
    !isOneOf(value.spice, SPICE_VALUES) ||
    !isOneOf(value.cuisine, CUISINE_VALUES)
  ) {
    return null
  }
  return { dietary: value.dietary, spice: value.spice, cuisine: value.cuisine }
}

function parseSettings(value: unknown): AppSettings | null {
  if (
    !isRecord(value) ||
    typeof value.notificationsEnabled !== 'boolean' ||
    typeof value.darkMode !== 'boolean' ||
    !isOneOf(value.language, LANGUAGE_VALUES)
  ) {
    return null
  }
  return {
    notificationsEnabled: value.notificationsEnabled,
    darkMode: value.darkMode,
    language: value.language,
  }
}

export function loadAppState(): AppState {
  const defaults = createDefaultAppState()
  if (typeof window === 'undefined') {
    return defaults
  }

  try {
    const raw = window.localStorage.getItem(APP_STATE_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (!isRecord(parsed)) {
      return defaults
    }
    return {
      preferences: parsePreferences(parsed.preferences) ?? defaults.preferences,
      settings: parseSettings(parsed.settings) ?? defaults.settings,
    }
  } catch {
    return defaults
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private browsing or storage quota errors must never break the UI.
  }
}

function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Formats API timestamps as "Today, 10:30 AM" / "Yesterday, …" / "Dec 9, …". */
export function formatViewedAt(isoDate: string | null | undefined): string {
  const date = isoDate ? new Date(isoDate) : null
  if (!date || Number.isNaN(date.getTime())) {
    return 'Recently viewed'
  }

  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  if (localDateKey(date) === localDateKey(new Date())) {
    return `Today, ${time}`
  }
  if (localDateKey(date) === localDateKey(yesterday)) {
    return `Yesterday, ${time}`
  }

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
  return `${dateLabel}, ${time}`
}
