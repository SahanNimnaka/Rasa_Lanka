import { createContext, use } from 'react'
import { normalizeUnit } from '../services/quantityService'
import { parseApiId } from '../services/queries/queryKeys'
import {
  clampHousehold,
  DEFAULT_SERVINGS,
  householdFromServings,
  householdSize,
  type Household,
} from '../services/servingService'
import type {
  IngredientQuantity,
  IngredientWithQuantity,
  SelectedIngredient,
} from '../types/ingredients'

export { clampServings } from '../services/servingService'

export const COOKING_FLOW_STORAGE_KEY = 'rasalanka.cooking-flow.v1'

export interface CookingFlowState {
  ingredients: IngredientWithQuantity[]
  /** Total people; always equals householdSize(household). */
  servings: number
  /** Who the meal is for, by age group (drives estimated quantities). */
  household: Household
  selectedRecipeId?: string
  stepIndex: number
}

export interface CookingFlowActions {
  setIngredients: (
    ingredients: Array<SelectedIngredient | IngredientWithQuantity>,
  ) => void
  updateIngredientQuantity: (
    id: string,
    update: Partial<IngredientQuantity>,
  ) => void
  /** Sets a head count, all counted as adults. */
  setServings: (servings: number) => void
  setHousehold: (household: Household) => void
  selectRecipe: (recipeId: string) => void
  setStepIndex: (index: number) => void
}

export type CookingFlowContextValue = CookingFlowState & CookingFlowActions

export const DEFAULT_COOKING_FLOW_STATE: CookingFlowState = {
  ingredients: [],
  servings: DEFAULT_SERVINGS,
  household: householdFromServings(DEFAULT_SERVINGS),
  stepIndex: 0,
}

export const CookingFlowContext = createContext<CookingFlowContextValue | null>(
  null,
)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isIngredientWithQuantity(value: unknown): value is IngredientWithQuantity {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    parseApiId(value.id) !== null &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.source === 'string' &&
    typeof value.quantity === 'string' &&
    typeof value.unit === 'string'
  )
}

function normalizeIngredient(
  value: IngredientWithQuantity,
): IngredientWithQuantity {
  const numericId = parseApiId(value.id)
  if (numericId === null) {
    throw new Error('Expected a numeric catalogue ingredient ID')
  }

  // Only known fields are kept, so legacy keys from older stored flows
  // (for example demo-mapping IDs) are dropped.
  return {
    id: String(numericId),
    name: value.name.trim(),
    // Persisted selections must refer to real numeric catalogue entries;
    // legacy generated IDs are discarded when the flow is loaded.
    source: 'catalogue',
    quantity: value.quantity,
    unit: normalizeUnit(value.unit),
    ...(typeof value.preparation === 'string' || value.preparation === null
      ? { preparation: value.preparation }
      : {}),
    ...(typeof value.isRequired === 'boolean' || value.isRequired === null
      ? { isRequired: value.isRequired }
      : {}),
    ...(typeof value.image === 'string' ? { image: value.image } : {}),
  }
}

function dedupeIngredients(
  ingredients: IngredientWithQuantity[],
): IngredientWithQuantity[] {
  const seen = new Set<string>()
  return ingredients.filter((ingredient) => {
    if (seen.has(ingredient.id)) {
      return false
    }
    seen.add(ingredient.id)
    return true
  })
}

export function loadCookingFlowState(): CookingFlowState {
  if (typeof window === 'undefined') {
    return DEFAULT_COOKING_FLOW_STATE
  }

  try {
    const raw = window.sessionStorage.getItem(COOKING_FLOW_STORAGE_KEY)
    if (!raw) {
      return DEFAULT_COOKING_FLOW_STATE
    }
    const parsed = JSON.parse(raw) as Partial<CookingFlowState>

    const ingredients = Array.isArray(parsed.ingredients)
      ? dedupeIngredients(
          parsed.ingredients
            .filter(isIngredientWithQuantity)
            .map(normalizeIngredient),
        )
      : []

    const household = isRecord(parsed.household)
      ? clampHousehold(parsed.household as Partial<Household>)
      : householdFromServings(
          typeof parsed.servings === 'number'
            ? parsed.servings
            : DEFAULT_COOKING_FLOW_STATE.servings,
        )

    return {
      ingredients,
      servings: householdSize(household),
      household,
      selectedRecipeId:
        typeof parsed.selectedRecipeId === 'string'
          ? parsed.selectedRecipeId
          : undefined,
      stepIndex:
        typeof parsed.stepIndex === 'number' &&
        Number.isInteger(parsed.stepIndex) &&
        parsed.stepIndex >= 0
          ? parsed.stepIndex
          : 0,
    }
  } catch {
    return DEFAULT_COOKING_FLOW_STATE
  }
}

export function useCookingFlow(): CookingFlowContextValue {
  const context = use(CookingFlowContext)
  if (!context) {
    throw new Error('useCookingFlow must be used inside CookingFlowProvider')
  }
  return context
}
