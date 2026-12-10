import type {
  RecipeDetailViewModel,
  RecipeSummaryViewModel,
} from './mappers/recipeMappers'
import type { RecommendationCandidate } from './recommendationService'
import { findUserIngredient } from '../utils/cookingRecipe'

export interface SelectedIngredientRef {
  id: string
  name: string
}

export interface ApiRecommendationCandidate extends RecommendationCandidate {
  summary: RecipeSummaryViewModel
  detail?: RecipeDetailViewModel
  /** Number of recipe ingredient lines. 0 until the detail has loaded. */
  ingredientCount: number
  /** Recipe ingredient lines the customer selected (source wording). */
  matchedIngredientNames: string[]
}

/**
 * Builds ranking candidates from published recipes. The match percentage is
 * simply matched lines ÷ listed lines, using catalogue IDs where the recipe
 * line is linked and names otherwise. Quantities are not considered.
 */
export function createApiRecommendationCandidates(
  summaries: RecipeSummaryViewModel[],
  details: Map<string, RecipeDetailViewModel>,
  selectedIngredients: SelectedIngredientRef[],
): ApiRecommendationCandidate[] {
  return summaries.map((summary) => {
    const detail = details.get(summary.id)
    const lines = detail?.ingredients ?? []
    const matchedIngredientNames =
      selectedIngredients.length === 0
        ? []
        : lines
            .filter((line) => findUserIngredient(line, selectedIngredients) !== undefined)
            .map((line) => line.name)

    return {
      id: summary.id,
      name: summary.name,
      durationMinutes: summary.durationMinutes,
      matchPercent:
        lines.length === 0
          ? 0
          : Math.round((matchedIngredientNames.length / lines.length) * 100),
      summary,
      ...(detail ? { detail } : {}),
      ingredientCount: lines.length,
      matchedIngredientNames,
    }
  })
}
