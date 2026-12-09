import type { RecipeSummaryViewModel } from '../services/mappers/recipeMappers'

/**
 * Maps the three catalogue recipes that have credited project photographs to
 * their local image assets. Other recipes keep the neutral placeholder.
 */
const RECIPE_IMAGES: Record<string, string> = {
  'dhal curry': '/images/recipes/dhal-curry.jpg',
  'coconut roti': '/images/recipes/coconut-roti.jpg',
  'pol sambol': '/images/recipes/pol-sambol.jpg',
}

export function recipeImageForName(
  name: string | null | undefined,
): string | null {
  if (!name) {
    return null
  }
  return RECIPE_IMAGES[name.trim().toLowerCase()] ?? null
}

export function recipeDurationLabel(
  minutes: number | null | undefined,
): string | null {
  return typeof minutes === 'number' && Number.isFinite(minutes)
    ? `${minutes} min`
    : null
}

export function recipeMetaLabel(
  recipe: Pick<
    RecipeSummaryViewModel,
    'recipeCategory' | 'region' | 'mainIngredient' | 'recipeType'
  >,
): string | null {
  return (
    recipe.recipeCategory?.name ??
    recipe.region ??
    recipe.mainIngredient ??
    recipe.recipeType ??
    null
  )
}
