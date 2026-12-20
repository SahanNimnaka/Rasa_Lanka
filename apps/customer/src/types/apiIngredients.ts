import type { NutritionDto } from './apiNutrition'

/** `IngredientResource` (`GET /ingredients`, `GET /ingredients/{id}`). */
export interface IngredientDto {
  id: number
  canonical_name: string
  normalized_name: string | null
  description: string | null
  status: string | null
  image_url?: string | null
  /** Only returned by `GET /ingredients/{id}`. */
  nutrition?: NutritionDto | null
}

/** Query parameters accepted by `IngredientController@index`. */
export interface IngredientListParams {
  page?: number
  per_page?: number
  search?: string
}
