import type { RecipeSummaryViewModel } from '../services/mappers/recipeMappers'

/**
 * Three credited project photographs (see `public/images/recipes/CREDITS.md`),
 * matched by recipe name. They are only a fallback: a cover photo uploaded by
 * an admin always wins (see `recipeImage`).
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

/** Admin-uploaded cover photo, else a bundled photo, else null (placeholder). */
export function recipeImage(
  recipe: { imageUrl?: string | null; name?: string | null } | null | undefined,
): string | null {
  if (!recipe) {
    return null
  }
  return recipe.imageUrl || recipeImageForName(recipe.name)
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
