import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  normalizeUnit,
  withDefaultQuantity,
} from '../services/quantityService'
import { parseApiId } from '../services/queries/queryKeys'
import {
  clampHousehold,
  householdFromServings,
  householdSize,
  type Household,
} from '../services/servingService'
import type {
  IngredientQuantity,
  IngredientWithQuantity,
  SelectedIngredient,
} from '../types/ingredients'
import {
  clampServings,
  CookingFlowContext,
  COOKING_FLOW_STORAGE_KEY,
  loadCookingFlowState,
  type CookingFlowContextValue,
  type CookingFlowState,
  DEFAULT_COOKING_FLOW_STATE,
} from './cookingFlowStore'
import { AuthContext } from './authStore'

/** Prefix shared by every per-tab customer key in sessionStorage. */
const SESSION_KEY_PREFIX = 'rasalanka.'

/**
 * Removes this tab's cooking data (flow, ingredient checklists, recent
 * images) so the next person on a shared device does not inherit it.
 */
function clearCustomerSessionData(): void {
  try {
    const keys: string[] = []
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index)
      if (key?.startsWith(SESSION_KEY_PREFIX)) {
        keys.push(key)
      }
    }
    for (const key of keys) {
      window.sessionStorage.removeItem(key)
    }
  } catch {
    // Storage unavailable: nothing was persisted.
  }
}

function normalizeIngredients(
  ingredients: Array<SelectedIngredient | IngredientWithQuantity>,
): IngredientWithQuantity[] {
  const seen = new Set<string>()
  const normalized: IngredientWithQuantity[] = []

  for (const ingredient of ingredients) {
    const numericId = parseApiId(ingredient.id)
    if (numericId === null) {
      continue
    }

    const id = String(numericId)
    if (seen.has(id)) {
      continue
    }
    seen.add(id)

    normalized.push(
      withDefaultQuantity({
        ...ingredient,
        id,
        // Only real catalogue entries may be persisted in the cooking flow.
        source: 'catalogue',
      }),
    )
  }

  return normalized
}

export function CookingFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CookingFlowState>(loadCookingFlowState)

  // Sign-out (or a different customer signing in) ends this cooking session.
  // An expired session keeps progress so the customer can sign back in.
  const auth = use(AuthContext)
  const userId = auth?.user ? String(auth.user.id) : null
  const [trackedUserId, setTrackedUserId] = useState(userId)
  const [lastSignedInId, setLastSignedInId] = useState(userId)
  const [resetCount, setResetCount] = useState(0)
  if (auth && userId !== trackedUserId) {
    const signedOut = trackedUserId !== null && userId === null && !auth.sessionExpired
    const switched = userId !== null && lastSignedInId !== null && userId !== lastSignedInId
    setTrackedUserId(userId)
    if (userId !== null) {
      setLastSignedInId(userId)
    }
    if (signedOut || switched) {
      setState(DEFAULT_COOKING_FLOW_STATE)
      setResetCount((count) => count + 1)
    }
  }

  useEffect(() => {
    if (resetCount > 0) {
      clearCustomerSessionData()
    }
  }, [resetCount])

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        COOKING_FLOW_STORAGE_KEY,
        JSON.stringify(state),
      )
    } catch {
      // Storage can be unavailable in private browsing. In-memory state still
      // works for the current page session.
    }
  }, [state])

  const setIngredients = useCallback(
    (ingredients: Array<SelectedIngredient | IngredientWithQuantity>) => {
      setState((current) => ({
        ...current,
        ingredients: normalizeIngredients(ingredients),
        stepIndex: 0,
      }))
    },
    [],
  )

  const updateIngredientQuantity = useCallback(
    (id: string, update: Partial<IngredientQuantity>) => {
      setState((current) => ({
        ...current,
        ingredients: current.ingredients.map((ingredient) =>
          ingredient.id === id
            ? {
                ...ingredient,
                quantity:
                  update.quantity === undefined
                    ? ingredient.quantity
                    : String(update.quantity),
                unit:
                  update.unit === undefined
                    ? ingredient.unit
                    : normalizeUnit(update.unit),
              }
            : ingredient,
        ),
      }))
    },
    [],
  )

  const setServings = useCallback((servings: number) => {
    const household = householdFromServings(clampServings(servings))
    setState((current) => ({
      ...current,
      household,
      servings: householdSize(household),
    }))
  }, [])

  const setHousehold = useCallback((next: Household) => {
    const household = clampHousehold(next)
    setState((current) => ({
      ...current,
      household,
      servings: householdSize(household),
    }))
  }, [])

  const selectRecipe = useCallback((recipeId: string) => {
    setState((current) => ({
      ...current,
      selectedRecipeId: recipeId,
      // Re-selecting the same recipe keeps cooking progress so customers can
      // leave the cooking screen and resume where they stopped.
      stepIndex: current.selectedRecipeId === recipeId ? current.stepIndex : 0,
    }))
  }, [])

  const setStepIndex = useCallback((index: number) => {
    setState((current) => ({
      ...current,
      stepIndex: Math.max(0, Number.isInteger(index) ? index : 0),
    }))
  }, [])

  const value = useMemo<CookingFlowContextValue>(
    () => ({
      ...state,
      setIngredients,
      updateIngredientQuantity,
      setServings,
      setHousehold,
      selectRecipe,
      setStepIndex,
    }),
    [
      state,
      setIngredients,
      updateIngredientQuantity,
      setServings,
      setHousehold,
      selectRecipe,
      setStepIndex,
    ],
  )

  return <CookingFlowContext value={value}>{children}</CookingFlowContext>
}
