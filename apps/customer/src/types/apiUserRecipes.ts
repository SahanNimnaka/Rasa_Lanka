import type { RecipeCategoryDto } from './apiRecipes'

/**
 * Shared recipe summary fields returned by `SavedRecipeResource` and
 * `RecipeHistoryResource`. Note that `id` is the recipe ID.
 */
interface CustomerRecipeSummaryDto {
  id: number
  name?: string
  summary?: string | null
  category?: RecipeCategoryDto | null
  image_url?: string | null
  origin_label?: string | null
  servings_label?: string | null
  base_servings?: string | number | null
  yield_basis?: string | null
  prep_minutes?: number | null
  cook_minutes?: number | null
  total_minutes?: number | null
  published_at?: string | null
}

export interface SavedRecipeDto extends CustomerRecipeSummaryDto {
  saved_at: string | null
}

export interface RecipeHistoryEntryDto extends CustomerRecipeSummaryDto {
  viewed_at: string | null
}

/** The customer endpoints paginate 15 per page and accept only `page`. */
export interface SavedRecipesListParams {
  page?: number
}

export interface RecipeHistoryListParams {
  page?: number
}
