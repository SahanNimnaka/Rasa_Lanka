import { clampServings } from './servingService'
import type { RecipeSortOption } from '../types/recipe'

export interface RecipeFilterOptions {
  highMatchOnly: boolean
  underThirtyMinutesOnly: boolean
}

export interface RecommendationOptions {
  servings: number
  sort: RecipeSortOption
  filters: RecipeFilterOptions
}

/** The ranking only needs these fields. */
export interface RecommendationCandidate {
  id: string
  name: string
  durationMinutes: number | null
  matchPercent?: number | null
}

export const DEFAULT_SORT_OPTION: RecipeSortOption = 'best-match'

export const HIGH_MATCH_THRESHOLD = 80

export const DEFAULT_RECIPE_FILTERS: RecipeFilterOptions = {
  highMatchOnly: false,
  underThirtyMinutesOnly: false,
}

function scoreOf(recipe: RecommendationCandidate): number {
  return recipe.matchPercent ?? 0
}

function durationOf(recipe: RecommendationCandidate): number {
  return recipe.durationMinutes ?? Number.MAX_SAFE_INTEGER
}

function compareRecipes<T extends RecommendationCandidate>(
  sort: RecipeSortOption,
): (a: T, b: T) => number {
  switch (sort) {
    case 'prep-time':
      return (a, b) => durationOf(a) - durationOf(b) || a.name.localeCompare(b.name)
    case 'name':
      return (a, b) => a.name.localeCompare(b.name)
    case 'best-match':
    default:
      return (a, b) => scoreOf(b) - scoreOf(a) || a.name.localeCompare(b.name)
  }
}

/**
 * Deterministic local ranking of published recipes by how many of their
 * listed ingredients the customer selected. This is NOT an AI or backend
 * recommendation; no recommendation endpoint exists in the API.
 */
export function getRecommendedRecipes<T extends RecommendationCandidate>(
  recipes: T[],
  options: RecommendationOptions,
): Array<T & { servings: number }> {
  const servings = clampServings(options.servings)

  return recipes
    .filter((recipe) => {
      if (options.filters.highMatchOnly && scoreOf(recipe) < HIGH_MATCH_THRESHOLD) {
        return false
      }
      if (
        options.filters.underThirtyMinutesOnly &&
        (recipe.durationMinutes === null || recipe.durationMinutes >= 30)
      ) {
        return false
      }
      return true
    })
    .sort(compareRecipes(options.sort))
    .map((recipe) => ({ ...recipe, servings }))
}
