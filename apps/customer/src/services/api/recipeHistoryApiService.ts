import { apiClient, bootstrapCsrf, toApiError } from '../api'
import type {
  ApiEnvelope,
  ApiListResult,
  PaginatedApiEnvelope,
} from '../../types/api'
import type {
  RecipeHistoryEntryDto,
  RecipeHistoryListParams,
} from '../../types/apiUserRecipes'
import { toListResult } from './pagination'

/** `GET /api/v1/recipe-history` — 15 per page, most recently viewed first. */
export async function listRecipeHistory(
  params: RecipeHistoryListParams = {},
  signal?: AbortSignal,
): Promise<ApiListResult<RecipeHistoryEntryDto>> {
  try {
    const response = await apiClient.get<
      PaginatedApiEnvelope<RecipeHistoryEntryDto>
    >('/recipe-history', {
      params: params.page ? { page: params.page } : undefined,
      signal,
    })
    return toListResult(response.data)
  } catch (error) {
    throw toApiError(error)
  }
}

/**
 * `POST /api/v1/recipe-history` `{ recipe_id }` — the backend upserts one row
 * per customer and recipe, refreshing `viewed_at`.
 */
export async function recordRecipeView(
  recipeId: number,
): Promise<RecipeHistoryEntryDto> {
  try {
    await bootstrapCsrf()
    const response = await apiClient.post<ApiEnvelope<RecipeHistoryEntryDto>>(
      '/recipe-history',
      { recipe_id: recipeId },
    )
    return response.data.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** `DELETE /api/v1/recipe-history` — clears the whole history (no ID). */
export async function clearRecipeHistory(): Promise<void> {
  try {
    await bootstrapCsrf()
    await apiClient.delete('/recipe-history')
  } catch (error) {
    throw toApiError(error)
  }
}
