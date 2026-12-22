import type { RecipeSummaryViewModel } from '../services/mappers/recipeMappers'

/**
 * Credited Wikimedia Commons photographs (see `public/images/recipes/CREDITS.md`).
 * They are only a fallback: a cover photo uploaded by an admin always wins
 * (see `recipeImage`). Otherwise a representative photo of the dish type is
 * chosen from the recipe name: exact names win, then the first matching rule.
 * Dishes with no faithful photo (devilled chicken, mallum, sambols) get none
 * rather than a picture of something else.
 */
const RECIPE_IMAGES: Record<string, string> = {
  'dhal curry': '/images/recipes/dhal-curry.jpg',
  'coconut roti': '/images/recipes/coconut-roti.jpg',
  'pol sambol': '/images/recipes/pol-sambol.jpg',
}

const DISH_RULES: Array<[RegExp, string | null]> = [
  [/devill?ed potato|thel dala|potato fry/, 'devilled-potato'],
  // The moju photo is fried brinjal with onion, which is also the salad.
  [/moju|(brinjal|eggplant) salad/, 'moju'],
  [/pahi/, 'brinjal'],
  [/devill?ed|salad|mallum|sambol|pickle/, null],
  [/parippu|lentil|dhal|\bdal\b/, 'parippu'],
  // Polos (young jackfruit) is a dark curry; kiri kos is pale and creamy.
  [/polos|young jackfruit|baby jackfruit/, 'polos'],
  [/jackfruit|kiri kos/, 'kos'],
  [/pumpkin|wattakk?a/, 'pumpkin'],
  [/potato|\bala\b/, 'potato'],
  [/chicken/, 'chicken'],
  [/brinjal|eggplant|wambatu/, 'brinjal'],
]

export function recipeImageForName(
  name: string | null | undefined,
): string | null {
  const text = name?.trim().toLowerCase()
  if (!text) {
    return null
  }
  if (RECIPE_IMAGES[text]) {
    return RECIPE_IMAGES[text]
  }
  for (const [pattern, key] of DISH_RULES) {
    if (pattern.test(text)) {
      return key ? `/images/recipes/${key}.jpg` : null
    }
  }
  return null
}

/** Photo for a recipe category tile, by canonical category slug. */
const CATEGORY_IMAGES: Record<string, string> = {
  brinjal: '/images/recipes/brinjal.jpg',
  chicken: '/images/recipes/chicken.jpg',
  jackfruit: '/images/recipes/kos.jpg',
  parippu: '/images/recipes/parippu.jpg',
  potato: '/images/recipes/potato.jpg',
  pumpkin: '/images/recipes/pumpkin.jpg',
}

export function categoryImageFor(slug: string | null | undefined): string | null {
  return slug ? (CATEGORY_IMAGES[slug.trim().toLowerCase()] ?? null) : null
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

/**
 * Picks `count` recipes that cover as many categories as possible: one from
 * each category in turn, keeping the API's order within a category. A home
 * screen of six brinjal dishes (the first page of the catalogue) looks like
 * the app only knows one dish.
 */
export function pickVariedRecipes<T extends { category: { slug: string } | null }>(
  recipes: readonly T[],
  count: number,
): T[] {
  const groups = new Map<string, T[]>()
  for (const recipe of recipes) {
    const key = recipe.category?.slug ?? ''
    const group = groups.get(key)
    if (group) {
      group.push(recipe)
    } else {
      groups.set(key, [recipe])
    }
  }
  const queues = [...groups.values()]
  const picked: T[] = []
  for (let round = 0; picked.length < count; round += 1) {
    const before = picked.length
    for (const queue of queues) {
      if (picked.length >= count) break
      if (round < queue.length) picked.push(queue[round])
    }
    if (picked.length === before) break
  }
  return picked
}

/** Recipes ready in `maxMinutes` or less, quickest first, skipping `exclude`. */
export function quickRecipes<T extends { id: string; durationMinutes: number | null }>(
  recipes: readonly T[],
  maxMinutes: number,
  exclude: readonly T[] = [],
): T[] {
  const shown = new Set(exclude.map((recipe) => recipe.id))
  return recipes
    .filter(
      (recipe) =>
        !shown.has(recipe.id) &&
        recipe.durationMinutes !== null &&
        recipe.durationMinutes > 0 &&
        recipe.durationMinutes <= maxMinutes,
    )
    .sort((a, b) => (a.durationMinutes ?? 0) - (b.durationMinutes ?? 0))
}

/** "Good morning" / "Good afternoon" / "Good evening" for the given hour. */
export function timeOfDayGreeting(hour: number): string {
  if (hour >= 4 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}
