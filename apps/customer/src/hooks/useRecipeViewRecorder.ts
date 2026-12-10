import { useEffect } from 'react'
import { useAuth } from '../context/authStore'
import { parseApiId } from '../services/queries/queryKeys'
import { useRecordRecipeView } from './queries/useRecipeHistory'

/** Minimum gap before the same customer/recipe view is sent again. */
export const RECIPE_VIEW_DEDUPE_MS = 5 * 60 * 1000

const lastRecorded = new Map<string, number>()

/** Test hook: forget which views were already recorded. */
export function resetRecordedRecipeViews(): void {
  lastRecorded.clear()
}

/**
 * Records a recipe view once the recipe has loaded successfully for a
 * signed-in customer. Re-renders, StrictMode double effects, refetches and
 * moving between the details and guidance screens of the same recipe do not
 * send duplicate requests within `RECIPE_VIEW_DEDUPE_MS`. (The backend also
 * upserts a single history row per customer and recipe.)
 */
export function useRecipeViewRecorder(
  recipeId: string | undefined,
  loadedRecipeId: string | undefined,
): void {
  const { isAuthenticated, user } = useAuth()
  const { mutate: recordView } = useRecordRecipeView()
  const numericId = parseApiId(recipeId)
  const userId = user?.id

  useEffect(() => {
    if (!isAuthenticated || userId === undefined || numericId === null) {
      return
    }
    if (loadedRecipeId !== String(numericId)) {
      return
    }

    const key = `${userId}:${numericId}`
    const now = Date.now()
    const previous = lastRecorded.get(key)
    if (previous !== undefined && now - previous < RECIPE_VIEW_DEDUPE_MS) {
      return
    }

    lastRecorded.set(key, now)
    recordView(numericId, {
      onError: () => {
        // Allow a later attempt if this one failed.
        lastRecorded.delete(key)
      },
    })
  }, [isAuthenticated, loadedRecipeId, numericId, recordView, userId])
}
