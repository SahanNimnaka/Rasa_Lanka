export interface DashboardStats {
  total_customers: number
  active_customers: number
  suspended_customers: number
  new_customers_7d: number
  total_admins: number
  total_recipes: number
  published_recipes: number
  draft_recipes: number
  total_ingredients: number
  active_ingredients: number
  total_categories: number
  total_saves: number
  total_recipe_views: number
  recipes_by_status: Array<{ status: string; count: number }>
  recipes_by_category: Array<{ id: number; name: string; count: number }>
  daily_trend: Array<{ date: string; signups: number; recipe_views: number }>
  top_saved_recipes: Array<{ id: number; title: string | null; saves: number }>
  recent_users: Array<{
    id: number
    name: string
    email: string
    role: string
    role_label: string | null
    account_status: string
    created_at: string | null
  }>
  recent_activity: Array<{
    id: number
    action: string
    target_type: string | null
    target_id: string | null
    actor: { id: number; name: string } | null
    created_at: string | null
  }>
}

export interface Customer {
  id: number
  name: string
  email: string
  role: string
  account_status: string
  suspended_at: string | null
  email_verified_at: string | null
  created_at: string
  updated_at: string
  recent_activity?: Array<{
    action: string
    target_type: string
    target_id: string
    created_at: string | null
    context: Record<string, unknown>
  }>
}

export interface CustomerFilters {
  search?: string
  account_status?: 'active' | 'suspended' | 'pending_deletion'
  page?: number
  per_page?: number
}

export interface RecipeCategory {
  id: number
  slug: string
  name: string
  description: string | null
  sort_order: number
}

export interface RecipeIngredient {
  id: number
  ingredient_id: number | null
  ingredient: {
    id: number
    canonical_name: string
    normalized_name: string
  } | null
  source_line_id: string | null
  source_order: number
  source_ingredient_name: string
  source_ingredient_category: string | null
  source_is_main_ingredient: boolean | null
  original_quantity_text: string | null
  original_unit_text: string | null
  quantity_kind: string
  quantity_value: number | null
  quantity_upper_bound: number | null
  parsed_unit: {
    id: number
    code: string
  } | null
  preparation_note: string | null
  source_required_label: string | null
  source_notes: string | null
}

export interface RecipeInstruction {
  id: number
  source_order: number
  source_text: string
  display_text: string | null
}

export interface RecipeSource {
  id: number
  source_id: string | null
  source_title: string | null
  source_url: string | null
  source_workbook: string | null
  source_sheet: string | null
  source_row: number | null
  source_reference: string | null
  rights_status: string
  verified_at: string | null
  evidence_notes: string | null
}

export interface RecipeMedia {
  id: number
  media_type: 'image' | 'video'
  storage_key: string | null
  /** Public address of the stored photo (served by the API). */
  url?: string | null
  external_url: string | null
  provider_reference: string | null
  mime_type: string | null
  byte_size: number | null
  duration_seconds: number | null
  title: string | null
  description: string | null
  alt_text: string | null
  sort_order: number
  status: 'pending' | 'ready' | 'failed' | 'unpublished' | 'deleted'
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface Recipe {
  id: number
  source_recipe_id: string | null
  source_title: string
  display_title: string | null
  source_category_label: string
  category: RecipeCategory | null
  origin_label: string | null
  source_description?: string | null
  display_description?: string | null
  base_servings: number | null
  yield_basis: string
  validation_status: string
  publication_status: string
  published_at: string | null
  archived_at: string | null
  sources: RecipeSource[]
  ingredients: RecipeIngredient[]
  instructions: RecipeInstruction[]
  media: RecipeMedia[]
  /** First ready photo, used as the cover. */
  image_url?: string | null
  validation_reviews: unknown[]
  created_at: string
  updated_at: string
}

export interface RecipeFilters {
  search?: string
  category?: string
  publication_status?: 'draft' | 'published' | 'unpublished' | 'archived'
  page?: number
  per_page?: number
}

export interface RecipeFormInput {
  source_title: string
  source_category_label: string
  category_id: number
  display_title?: string
  origin_label?: string
  source_description?: string
  display_description?: string
  base_servings?: number | null
  yield_basis?: string | null
  validation_status?: string | null
  publication_status?: string | null
  ingredients: Array<{
    ingredient_id?: number | null
    source_order?: number
    source_ingredient_name?: string
    source_ingredient_category?: string | null
    source_is_main_ingredient?: boolean
    original_quantity_text?: string | null
    original_unit_text?: string | null
    quantity_kind?: string | null
    quantity_value?: number | null
    quantity_upper_bound?: number | null
    parsed_unit_id?: number | null
    preparation_note?: string | null
    source_required_label?: string | null
    source_notes?: string | null
  }>
}

export interface PaginatedRecipesResponse {
  data: Recipe[]
  links: {
    first: string | null
    last: string | null
    prev: string | null
    next: string | null
  }
  pagination: {
    current_page: number
    per_page: number
    total: number
    last_page: number
    from: number | null
    to: number | null
  }
  meta: {
    api_version: string
  }
}

export interface RecipeResponse {
  data: Recipe
  meta: {
    api_version: string
  }
}

export const PUBLICATION_STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'unpublished', label: 'Unpublished' },
  { value: 'archived', label: 'Archived' },
]

export interface Setting {
  key: string
  value: string
  description: string
  type: 'string' | 'boolean' | 'integer' | 'enum'
}

export interface AuditLogEntry {
  id: number
  action: string
  target_type: string
  target_id: string
  actor: {
    id: number
    name: string
    email: string
    role: string
  } | null
  context: Record<string, unknown>
  created_at: string
}

export interface Ingredient {
  id: number
  canonical_name: string
  normalized_name: string
  description: string | null
  status: string
}

export interface MfaEnrolRequest {
  password: string
}

export interface MfaConfirmRequest {
  secret: string
  code: string
}

export const QUANTITY_KIND_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'exact', label: 'Exact' },
  { value: 'range', label: 'Range' },
  { value: 'qualitative', label: 'Qualitative' },
  { value: 'unspecified', label: 'Unspecified' },
  { value: 'missing', label: 'Missing' },
  { value: 'ambiguous', label: 'Ambiguous' },
  { value: 'unparsed', label: 'Unparsed' },
]
