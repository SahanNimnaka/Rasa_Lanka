import type {
  RecipeHistoryEntryDto,
  SavedRecipeDto,
} from '../../types/apiUserRecipes'
import {
  mapRecipeSummary,
  type RecipeSummaryViewModel,
} from './recipeMappers'

export interface SavedRecipeViewModel {
  recipeId: string
  recipe: RecipeSummaryViewModel
  savedAt: string | null
}

export interface RecipeHistoryEntryViewModel {
  recipeId: string
  recipe: RecipeSummaryViewModel
  viewedAt: string | null
}

export function mapSavedRecipe(dto: SavedRecipeDto): SavedRecipeViewModel {
  return {
    recipeId: String(dto.id),
    recipe: mapRecipeSummary(dto),
    savedAt: dto.saved_at ?? null,
  }
}

export function mapRecipeHistoryEntry(
  dto: RecipeHistoryEntryDto,
): RecipeHistoryEntryViewModel {
  return {
    recipeId: String(dto.id),
    recipe: mapRecipeSummary(dto),
    viewedAt: dto.viewed_at ?? null,
  }
}
