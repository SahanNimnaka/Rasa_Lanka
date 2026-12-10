/** UI-only recipe types. API data types live in `apiRecipes.ts`. */

export type RecipeTab = 'ingredients' | 'instructions' | 'video'

/** Local ordering for the recommendation list (no ratings exist in the API). */
export type RecipeSortOption = 'best-match' | 'prep-time' | 'name'

export type CuisineType = 'Sri Lankan' | 'Other Asian'

export interface RecipeStep {
  id: string
  number: number
  title: string
  description: string
}
