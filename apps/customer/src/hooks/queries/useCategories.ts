import { useQuery } from '@tanstack/react-query'
import type { ApiError } from '../../services/api'
import { listRecipeCategories } from '../../services/api/categoryApiService'
import {
  mapRecipeCategory,
  type RecipeCategoryViewModel,
} from '../../services/mappers/recipeMappers'
import { queryKeys } from '../../services/queries/queryKeys'
import type { RecipeCategoryDto } from '../../types/apiRecipes'

/** The six canonical recipe categories (read-only for customers). */
export function useRecipeCategories() {
  return useQuery<RecipeCategoryDto[], ApiError, RecipeCategoryViewModel[]>({
    queryKey: queryKeys.recipeCategories.list(),
    queryFn: ({ signal }) => listRecipeCategories(signal),
    select: (categories) =>
      categories
        .map(mapRecipeCategory)
        .sort(
          (first, second) =>
            (first.sortOrder ?? Number.MAX_SAFE_INTEGER) -
            (second.sortOrder ?? Number.MAX_SAFE_INTEGER),
        ),
    staleTime: 60 * 60 * 1000,
  })
}
