import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useAuth } from '../../context/authStore'
import type { ApiError } from '../../services/api'
import {
  clearRecipeHistory,
  listRecipeHistory,
  recordRecipeView,
} from '../../services/api/recipeHistoryApiService'
import {
  mapRecipeHistoryEntry,
  type RecipeHistoryEntryViewModel,
} from '../../services/mappers/savedRecipeMappers'
import { queryKeys } from '../../services/queries/queryKeys'
import type { ApiListResult } from '../../types/api'
import type { RecipeHistoryEntryDto } from '../../types/apiUserRecipes'

export function useRecipeHistory() {
  const { isAuthenticated } = useAuth()

  return useInfiniteQuery({
    queryKey: queryKeys.recipeHistory.lists(),
    queryFn: ({ pageParam, signal }) =>
      listRecipeHistory({ page: pageParam }, signal),
    initialPageParam: 1,
    enabled: isAuthenticated,
    getNextPageParam: (lastPage) =>
      lastPage.links.next ? lastPage.pagination.current_page + 1 : undefined,
    select: (data) => ({
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: page.data.map(mapRecipeHistoryEntry),
      })),
    }),
  })
}

export function useRecordRecipeView() {
  const queryClient = useQueryClient()

  return useMutation<RecipeHistoryEntryDto, ApiError, number>({
    mutationFn: recordRecipeView,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.recipeHistory.all() }),
  })
}

export function useClearRecipeHistory() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, void>({
    mutationFn: clearRecipeHistory,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.recipeHistory.lists(), {
        pages: [],
        pageParams: [],
      })
      return queryClient.invalidateQueries({
        queryKey: queryKeys.recipeHistory.all(),
      })
    },
  })
}

export type RecipeHistoryPage = ApiListResult<RecipeHistoryEntryViewModel>
