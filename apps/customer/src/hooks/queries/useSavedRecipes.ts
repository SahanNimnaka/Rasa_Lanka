import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useAuth } from '../../context/authStore'
import type { ApiError } from '../../services/api'
import {
  listSavedRecipes,
  removeSavedRecipe,
  saveRecipe,
} from '../../services/api/savedRecipeApiService'
import {
  mapSavedRecipe,
  type SavedRecipeViewModel,
} from '../../services/mappers/savedRecipeMappers'
import { queryKeys } from '../../services/queries/queryKeys'
import type { ApiListResult } from '../../types/api'
import type { SavedRecipeDto } from '../../types/apiUserRecipes'

/**
 * The saved-recipe endpoint has a fixed page size of 15 and no "is saved"
 * lookup, so the full ID set is assembled from every page. The cap protects
 * against runaway loops if the API ever misreports pagination.
 */
export const MAX_SAVED_ID_PAGES = 20

export async function fetchAllSavedRecipeIds(
  signal?: AbortSignal,
): Promise<string[]> {
  const ids: string[] = []
  let page = 1

  while (page <= MAX_SAVED_ID_PAGES) {
    const result = await listSavedRecipes({ page }, signal)
    ids.push(...result.data.map((item) => String(item.id)))
    if (!result.links.next || page >= result.pagination.last_page) {
      break
    }
    page += 1
  }

  return [...new Set(ids)]
}

export function useSavedRecipes() {
  const { isAuthenticated } = useAuth()

  return useInfiniteQuery({
    queryKey: queryKeys.savedRecipes.lists(),
    queryFn: ({ pageParam, signal }) =>
      listSavedRecipes({ page: pageParam }, signal),
    initialPageParam: 1,
    enabled: isAuthenticated,
    getNextPageParam: (lastPage) =>
      lastPage.links.next ? lastPage.pagination.current_page + 1 : undefined,
    select: (data) => ({
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: page.data.map(mapSavedRecipe),
      })),
    }),
  })
}

/** Saved recipe IDs for the signed-in customer; empty for guests. */
export function useSavedRecipeIds() {
  const { isAuthenticated } = useAuth()

  return useQuery<string[], ApiError>({
    queryKey: queryKeys.savedRecipes.ids(),
    queryFn: ({ signal }) => fetchAllSavedRecipeIds(signal),
    enabled: isAuthenticated,
  })
}

export function useSaveRecipe() {
  const queryClient = useQueryClient()

  return useMutation<SavedRecipeDto, ApiError, number>({
    mutationFn: saveRecipe,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.savedRecipes.all() }),
  })
}

export function useUnsaveRecipe() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, number>({
    mutationFn: removeSavedRecipe,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.savedRecipes.all() }),
  })
}

export type SavedRecipesPage = ApiListResult<SavedRecipeViewModel>
