import type { RecipeSummaryViewModel } from '../services/mappers/recipeMappers'

/**
 * Three credited project photographs (see `public/images/recipes/CREDITS.md`).
 * The customer API does not publish recipe media yet, so these are matched by
 * recipe name; every other recipe shows the neutral placeholder.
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
  recipe: Pick<RecipeSummaryViewModel, 'category' | 'originLabel'>,
): string | null {
  return recipe.category?.name ?? recipe.originLabel ?? null
}
