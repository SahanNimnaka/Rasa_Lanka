import type {
  RecipeIngredientViewModel,
  RecipeInstructionViewModel,
  RecipeSummaryViewModel,
} from '../services/mappers/recipeMappers'

export interface CookingQuantity {
  quantity: string
  unit: string
}

/**
 * Source text worth showing, or null. Blank values and the bare dash the
 * source workbook uses for "no value" (-, –, —) count as empty.
 */
export function displayValue(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed && !/^[-–—]+$/.test(trimmed) ? trimmed : null
}

export function minuteLabel(minutes: number | null | undefined): string {
  return typeof minutes === 'number' && Number.isFinite(minutes)
    ? `${minutes} min`
    : 'Not provided'
}

const TIME_BASIS_LABELS: Record<string, string> = {
  source_stated: 'as stated in the source',
  derived: 'derived from the source',
  estimated: 'estimated',
  conflicting: 'sources disagree',
}

/** Human wording for the API's time/yield basis, or null when not useful. */
export function basisLabel(basis: string | null | undefined): string | null {
  return basis ? (TIME_BASIS_LABELS[basis] ?? null) : null
}

/**
 * The recipe's own yield exactly as the API provides it. Never scaled or
 * recalculated: approved serving scaling does not exist yet.
 */
export function recipeYieldLabel(
  recipe: Pick<RecipeSummaryViewModel, 'servingsLabel' | 'baseServings'>,
): string | null {
  const label = displayValue(recipe.servingsLabel)
  if (label) {
    return label
  }
  const base = displayValue(recipe.baseServings)
  if (!base) {
    return null
  }
  const numeric = Number(base)
  return Number.isFinite(numeric) && numeric === 1 ? '1 serving' : `${base} servings`
}

/**
 * The yield as a phrase for the recipe header: "Serves 4" stays as written,
 * a bare "4 servings" reads "Makes 4 servings".
 */
export function recipeYieldPhrase(
  recipe: Pick<RecipeSummaryViewModel, 'servingsLabel' | 'baseServings'>,
): string | null {
  const label = recipeYieldLabel(recipe)
  if (!label) {
    return null
  }
  return /^(serves|makes|yields?|feeds)\b/i.test(label) ? label : `Makes ${label}`
}

/**
 * Original quantity wording from the source recipe, e.g. "200 g". Falls back
 * to the parsed quantity only when no source text exists.
 */
export function originalQuantityLabel(
  ingredient: RecipeIngredientViewModel,
): string | null {
  const quantity = displayValue(ingredient.originalQuantityText)
  const unit = displayValue(ingredient.originalUnitText)
  if (quantity || unit) {
    if (quantity && unit && !quantity.toLowerCase().includes(unit.toLowerCase())) {
      return `${quantity} ${unit}`
    }
    return quantity ?? unit
  }

  const { kind, unit: parsedUnit, upperBound, value } = ingredient.quantity
  const unitText = parsedUnit?.symbol ?? parsedUnit?.label ?? null
  if (kind === 'exact' && value) {
    return [value, unitText].filter(Boolean).join(' ')
  }
  if (kind === 'range' && value && upperBound) {
    return [`${value}–${upperBound}`, unitText].filter(Boolean).join(' ')
  }
  return null
}

/** Display name for an ingredient line: source wording first. */
export function ingredientLineName(ingredient: RecipeIngredientViewModel): string {
  return ingredient.name
}

/** Numbered cooking steps in API order. */
export function cookingSteps(
  instructions: RecipeInstructionViewModel[],
): RecipeInstructionViewModel[] {
  return [...instructions]
    .filter((step) => displayValue(step.text) !== null)
    .sort((first, second) => first.step - second.step)
}

export function normalizeIngredientName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function collectUserQuantities(
  ingredients: Array<{ id?: string; name: string; quantity: string; unit: string }>,
): Map<string, CookingQuantity> {
  const quantities = new Map<string, CookingQuantity>()
  for (const ingredient of ingredients) {
    const key = normalizeIngredientName(ingredient.name)
    if (key && !quantities.has(key)) {
      quantities.set(key, {
        quantity: ingredient.quantity,
        unit: ingredient.unit,
      })
    }
  }
  return quantities
}

/**
 * Finds the customer's own entry for a recipe ingredient line. Lines linked
 * to a catalogue ingredient match by ID; otherwise by normalised name.
 */
export function findUserIngredient<
  T extends { id: string; name: string },
>(line: RecipeIngredientViewModel, userIngredients: T[]): T | undefined {
  if (line.ingredientId) {
    const byId = userIngredients.find((item) => item.id === line.ingredientId)
    if (byId) {
      return byId
    }
  }
  const names = [line.ingredientName, line.name]
    .filter((name): name is string => Boolean(name))
    .map(normalizeIngredientName)
  return userIngredients.find((item) =>
    names.includes(normalizeIngredientName(item.name)),
  )
}
