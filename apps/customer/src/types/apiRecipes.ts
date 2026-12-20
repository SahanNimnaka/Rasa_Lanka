import type { NutritionDto } from './apiNutrition'

/**
 * DTOs for the public recipe catalogue. Field names mirror the Laravel
 * resources in `api/app/Http/Resources/Catalog/*`. Do not add fields here that
 * the API does not return.
 */

/** `CategoryResource` / `RecipeCategoryResource` (`GET /categories`). */
export interface RecipeCategoryDto {
  id: number
  slug: string
  name: string
  description: string | null
  sort_order: number | null
  /** Photo uploaded by an admin, or null. */
  image_url?: string | null
}

export type TimeBasis =
  | 'unknown'
  | 'source_stated'
  | 'derived'
  | 'estimated'
  | 'conflicting'

export type YieldBasis =
  | 'unknown'
  | 'source_stated'
  | 'assumed'
  | 'interpreted'
  | 'conflicting'

export type QuantityKind =
  | 'exact'
  | 'range'
  | 'qualitative'
  | 'unspecified'
  | 'missing'
  | 'ambiguous'
  | 'unparsed'

/** `RecipeSummaryResource` (`GET /recipes`). */
export interface RecipeSummaryDto {
  id: number
  name: string
  summary: string | null
  category?: RecipeCategoryDto | null
  /** Cover photo uploaded by an admin, or null. */
  image_url?: string | null
  origin_label: string | null
  servings_label: string | null
  base_servings: string | number | null
  yield_basis: YieldBasis | string | null
  prep_minutes: number | null
  cook_minutes: number | null
  total_minutes: number | null
  time_basis?: {
    preparation: TimeBasis | string | null
    cooking: TimeBasis | string | null
    total: TimeBasis | string | null
  }
  published_at: string | null
}

export interface MeasurementUnitDto {
  id: number
  code: string
  label: string
  symbol: string | null
}

/** `RecipeIngredientLineResource`. */
export interface RecipeIngredientLineDto {
  id: number
  order: number | null
  name: string
  ingredient: {
    id: number
    name: string
    image_url?: string | null
    description?: string | null
    nutrition?: NutritionDto | null
  } | null
  original_quantity_text: string | null
  original_unit_text: string | null
  quantity: {
    kind: QuantityKind | string
    value: string | null
    upper_bound: string | null
    unit: MeasurementUnitDto | null
  }
  preparation_note: string | null
  required_label: string | null
}

/** `RecipeInstructionStepResource`. */
export interface RecipeInstructionStepDto {
  id: number
  step: number
  text: string | null
}

/** `RecipeSourceReferenceResource`. */
export interface RecipeSourceReferenceDto {
  id: number
  title: string | null
  url: string | null
}

/** `RecipeMediaResource`. */
export interface RecipeMediaDto {
  id: number
  media_type: string
  storage_key: string | null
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
  status: string
  published_at: string | null
}

/** Published recipe photo (`images` on `RecipeDetailResource`). */
export interface RecipeImageDto {
  id: number
  url: string
  alt_text: string | null
  title: string | null
}

/** `RecipeDetailResource` (`GET /recipes/{id}`). */
export interface RecipeDetailDto extends RecipeSummaryDto {
  time_text: {
    preparation: string | null
    cooking: string | null
    total: string | null
  }
  /** Per serving; null until an admin or the import adds it. */
  nutrition?: NutritionDto | null
  ingredients: RecipeIngredientLineDto[]
  instructions: RecipeInstructionStepDto[]
  /** Published photos, cover first. */
  images?: RecipeImageDto[]
  sources: RecipeSourceReferenceDto[]
  media: RecipeMediaDto[]
}

/** Query parameters accepted by `RecipeController@index`. */
export interface RecipeListParams {
  page?: number
  per_page?: number
  search?: string
  /** Canonical category slug, e.g. `parippu`. */
  category?: string
  /** Catalogue ingredient ID: only recipes that use this ingredient. */
  ingredient?: number
}
