import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import type { ApiError } from '../../services/api'
import {
  getIngredient,
  listIngredients,
} from '../../services/api/ingredientApiService'
import {
  mapIngredient,
  type IngredientViewModel,
} from '../../services/mappers/ingredientMappers'
import { parseApiId, queryKeys } from '../../services/queries/queryKeys'
import type { ApiListResult } from '../../types/api'
import type {
  IngredientDto,
  IngredientListParams,
} from '../../types/apiIngredients'

export type IngredientIdInput = number | string | null | undefined

export function useIngredients(params: IngredientListParams = {}) {
  return useQuery<
    ApiListResult<IngredientDto>,
    ApiError,
    ApiListResult<IngredientViewModel>
  >({
    queryKey: queryKeys.ingredients.list(params),
    queryFn: ({ signal }) => listIngredients(params, signal),
    placeholderData: keepPreviousData,
    select: (result) => ({
      ...result,
      data: result.data.map(mapIngredient),
    }),
  })
}

export function useIngredient(id: IngredientIdInput) {
  const ingredientId = parseApiId(id)

  return useQuery<IngredientDto, ApiError, IngredientViewModel>({
    queryKey:
      ingredientId === null
        ? queryKeys.ingredients.invalidDetail()
        : queryKeys.ingredients.detail(ingredientId),
    queryFn:
      ingredientId === null
        ? skipToken
        : ({ signal }) => getIngredient(ingredientId, signal),
    select: mapIngredient,
  })
}
