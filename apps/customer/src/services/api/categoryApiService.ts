import { apiClient, toApiError } from '../api'
import type { LaravelResourceResponse } from '../../types/api'
import type { RecipeCategoryDto } from '../../types/apiRecipes'

/**
 * `GET /api/v1/categories` — the six canonical recipe categories, ordered by
 * `sort_order`. Not paginated. Customers can read but never modify them.
 */
export async function listRecipeCategories(
  signal?: AbortSignal,
): Promise<RecipeCategoryDto[]> {
  try {
    const response = await apiClient.get<
      LaravelResourceResponse<RecipeCategoryDto[]>
    >('/categories', { signal })
    return Array.isArray(response.data?.data) ? response.data.data : []
  } catch (error) {
    throw toApiError(error)
  }
}
