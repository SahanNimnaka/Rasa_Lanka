import { apiClient, bootstrapCsrf, toApiError } from '../api'
import type {
  ApiEnvelope,
  ApiListResult,
  PaginatedApiEnvelope,
} from '../../types/api'
import type {
  SavedRecipeDto,
  SavedRecipesListParams,
} from '../../types/apiUserRecipes'
import { toListResult } from './pagination'

/** `GET /api/v1/saved-recipes` — 15 per page, newest first. */
export async function listSavedRecipes(
  params: SavedRecipesListParams = {},
  signal?: AbortSignal,
): Promise<ApiListResult<SavedRecipeDto>> {
  try {
    const response = await apiClient.get<PaginatedApiEnvelope<SavedRecipeDto>>(
      '/saved-recipes',
      { params: params.page ? { page: params.page } : undefined, signal },
    )
    return toListResult(response.data)
  } catch (error) {
    throw toApiError(error)
  }
}

/** `POST /api/v1/saved-recipes` `{ recipe_id }` — idempotent (firstOrCreate). */
export async function saveRecipe(recipeId: number): Promise<SavedRecipeDto> {
  try {
    await bootstrapCsrf()
    const response = await apiClient.post<ApiEnvelope<SavedRecipeDto>>(
      '/saved-recipes',
      { recipe_id: recipeId },
    )
    return response.data.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** `DELETE /api/v1/saved-recipes/{recipe}` — the path segment is the recipe ID. */
export async function removeSavedRecipe(recipeId: number): Promise<void> {
  try {
    await bootstrapCsrf()
    await apiClient.delete(`/saved-recipes/${recipeId}`)
  } catch (error) {
    throw toApiError(error)
  }
}
