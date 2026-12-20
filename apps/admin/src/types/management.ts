import type { ApiPagination } from './api'

export interface ManagedUser {
  id: number
  name: string
  email: string
  role: string
  role_label: string | null
  is_admin: boolean
  account_status: 'active' | 'suspended' | 'pending_deletion'
  suspended_at: string | null
  created_at: string | null
  updated_at: string | null
  saved_recipes_count?: number
  recipe_history_count?: number
}

export interface UserFilters {
  search?: string
  type?: 'customer' | 'admin'
  role?: string
  account_status?: 'active' | 'suspended' | 'pending_deletion'
  page?: number
  per_page?: number
}

export interface UserInput {
  name?: string
  email?: string
  password?: string
  role?: string
  account_status?: 'active' | 'suspended'
}

export interface Paginated<T> {
  data: T[]
  pagination: ApiPagination
}

export interface ManagedCategory {
  id: number
  slug: string
  name: string
  description: string | null
  sort_order: number
  recipes_count: number
  image_url?: string | null
}

export interface CategoryInput {
  name?: string
  slug?: string
  description?: string | null
  sort_order?: number
}

export interface ManagedIngredient {
  id: number
  canonical_name: string
  normalized_name: string
  description: string | null
  status: 'active' | 'inactive' | null
  image_url?: string | null
}

export interface IngredientInput {
  canonical_name: string
  description?: string | null
  status?: 'active' | 'inactive'
}

export interface ManagedRole {
  id: number
  key: string
  label: string
  is_admin: boolean
  built_in: boolean
  users_count: number
  permissions: string[]
}

export interface PermissionInfo {
  key: string
  description: string | null
}

export interface RoleInput {
  key?: string
  label?: string
  is_admin?: boolean
  permissions?: string[]
}

export interface ActivityEntry {
  id: number
  action: string
  target_type: string | null
  target_id: string | null
  context: Record<string, unknown> | null
  created_at: string | null
  actor: { id: number; name: string; email: string; role: string } | null
}

export interface ActivityFilters {
  action?: string
  target_type?: string
  page?: number
  per_page?: number
}

export interface SettingDefinition {
  type: 'string' | 'boolean' | 'integer' | 'enum'
  description: string
}

export interface SettingsResult {
  values: Record<string, string | null>
  definitions: Record<string, SettingDefinition>
}

export interface NameCount {
  name: string
  count: number
}

export interface RecipeCount {
  id: number
  title: string
  category: string | null
  count: number
}

export interface ReportData {
  range: { from: string; to: string; days: number }
  totals: {
    signups: number
    recipe_views: number
    saves: number
    active_customers: number
    admin_actions: number
    recipes_added: number
  }
  previous: { signups: number; recipe_views: number; saves: number; admin_actions: number }
  daily: Array<{ date: string; signups: number; recipe_views: number; saves: number; admin_actions: number }>
  top_viewed_recipes: RecipeCount[]
  top_saved_recipes: RecipeCount[]
  views_by_category: NameCount[]
  recipes_by_category: NameCount[]
  recipes_by_status: NameCount[]
  users_by_role: NameCount[]
  users_by_status: NameCount[]
  top_ingredients: NameCount[]
  ingredients_by_status: NameCount[]
  admin_actions_by_type: NameCount[]
}

export type NutritionType = 'ingredients' | 'recipes'
export type Confidence = 'high' | 'medium' | 'low'

export const NUTRIENTS = [
  { key: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { key: 'protein_g', label: 'Protein', unit: 'g' },
  { key: 'carbohydrate_g', label: 'Carbohydrate', unit: 'g' },
  { key: 'fat_g', label: 'Total fat', unit: 'g' },
  { key: 'saturated_fat_g', label: 'Saturated fat', unit: 'g' },
  { key: 'fibre_g', label: 'Fibre', unit: 'g' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg' },
  { key: 'potassium_mg', label: 'Potassium', unit: 'mg' },
  { key: 'calcium_mg', label: 'Calcium', unit: 'mg' },
  { key: 'iron_mg', label: 'Iron', unit: 'mg' },
  { key: 'vitamin_c_mg', label: 'Vitamin C', unit: 'mg' },
  { key: 'vitamin_a_ug', label: 'Vitamin A', unit: 'µg' },
] as const

export type NutrientKey = (typeof NUTRIENTS)[number]['key']

interface NutritionMeta {
  food_name: string | null
  source: string | null
  confidence: Confidence | null
  salt_not_counted: boolean
  notes: string | null
}

export type NutritionValues = Record<Exclude<NutrientKey, 'energy_kcal'>, number | null> & {
  energy_kcal: number
  updated_at: string | null
} & NutritionMeta

/** An ingredient (per 100 g) or recipe (per serving), with or without nutrition. */
export interface NutritionSubject {
  id: number
  name: string
  description: string | null
  basis: 'per_100g' | 'per_serving'
  nutrition: NutritionValues | null
}

/** energy_kcal may be null here so the API can answer with its own message. */
export type NutritionInput = Partial<Record<NutrientKey, number | null>> &
  NutritionMeta & { description: string | null }
