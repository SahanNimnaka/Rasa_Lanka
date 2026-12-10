import { apiClient, toApiError } from '../api'
import type {
  ApiListResult,
  LaravelPaginatedResponse,
  LaravelResourceResponse,
} from '../../types/api'
import type {
  IngredientDto,
  IngredientListParams,
} from '../../types/apiIngredients'
import { toListResult, unwrapData } from './pagination'

/** `GET /api/v1/ingredients` — supports `search`, `page`, `per_page` (≤100). */
export async function listIngredients(
  params: IngredientListParams = {},
  signal?: AbortSignal,
): Promise<ApiListResult<IngredientDto>> {
  try {
    const search = params.search?.trim()
    const response = await apiClient.get<
      LaravelPaginatedResponse<IngredientDto>
    >('/ingredients', {
      params: {
        ...(params.page ? { page: params.page } : {}),
        ...(params.per_page ? { per_page: params.per_page } : {}),
        ...(search ? { search } : {}),
      },
      signal,
    })
    return toListResult(response.data)
  } catch (error) {
    throw toApiError(error)
  }
}

/** `GET /api/v1/ingredients/{id}`. */
export async function getIngredient(
  id: number,
  signal?: AbortSignal,
): Promise<IngredientDto> {
  try {
    const response = await apiClient.get<LaravelResourceResponse<IngredientDto>>(
      `/ingredients/${id}`,
      { signal },
    )
    return unwrapData(response.data)
  } catch (error) {
    throw toApiError(error)
  }
}
