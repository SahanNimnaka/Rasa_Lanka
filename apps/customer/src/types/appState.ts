import type { CuisineType } from './recipe'

export type { CuisineType } from './recipe'

export type DietaryPreference = 'none' | 'vegetarian' | 'vegan'

export type SpiceLevel = 'mild' | 'medium' | 'spicy'

export type AppLanguage = 'English' | 'Sinhala' | 'Tamil'

/** Stored on this device only; no backend contract exists. */
export interface CookingPreferences {
  dietary: DietaryPreference
  spice: SpiceLevel
  cuisine: CuisineType
}

/** Stored on this device only; no backend contract exists. */
export interface AppSettings {
  notificationsEnabled: boolean
  darkMode: boolean
  language: AppLanguage
}

export interface AppState {
  preferences: CookingPreferences
  settings: AppSettings
}
