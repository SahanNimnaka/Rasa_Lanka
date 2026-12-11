import { apiClient, toApiError } from '../api'
import type {
  ApiListResult,
  LaravelPaginatedResponse,
  LaravelResourceResponse,
} from '../../types/api'
import type {
  RecipeDetailDto,
  RecipeListParams,
  RecipeSummaryDto,
} from '../../types/apiRecipes'
import { toListResult, unwrapData } from './pagination'

function cleanParams(params: RecipeListParams): RecipeListParams {
  const search = params.search?.trim()
  const category = params.category?.trim()
  return {
    ...(params.page ? { page: params.page } : {}),
    ...(params.per_page ? { per_page: params.per_page } : {}),
    ...(search ? { search } : {}),
    ...(category ? { category } : {}),
    ...(params.ingredient ? { ingredient: params.ingredient } : {}),
  }
}

/** `GET /api/v1/recipes` — published recipes only (enforced server-side). */
export async function listRecipes(
  params: RecipeListParams = {},
  signal?: AbortSignal,
): Promise<ApiListResult<RecipeSummaryDto>> {
  try {
    const response = await apiClient.get<
      LaravelPaginatedResponse<RecipeSummaryDto>
    >('/recipes', { params: cleanParams(params), signal })
    return toListResult(response.data)
  } catch (error) {
    throw toApiError(error)
  }
}

/** `GET /api/v1/recipes/{id}` — 403 for unpublished, 404 for unknown IDs. */
export async function getRecipe(
  id: number,
  signal?: AbortSignal,
): Promise<RecipeDetailDto> {
  try {
    const response = await apiClient.get<
      LaravelResourceResponse<RecipeDetailDto>
    >(`/recipes/${id}`, { signal })
    return unwrapData(response.data)
  } catch (error) {
    throw toApiError(error)
  }
}
