import { useCallback, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authStore'
import { useToast } from '../../context/toastStore'
import { toApiError } from '../../services/api'
import { parseApiId, queryKeys } from '../../services/queries/queryKeys'
import {
  useSaveRecipe,
  useSavedRecipeIds,
  useUnsaveRecipe,
} from './useSavedRecipes'

export type ToggleSavedResult = 'saved' | 'removed' | 'login-required' | 'ignored' | 'failed'

export interface SavedRecipeToggle {
  /** True once the saved-ID set has loaded for a signed-in customer. */
  isReady: boolean
  isSaved: (recipeId: string) => boolean
  isPending: (recipeId: string) => boolean
  toggle: (recipeId: string, recipeName?: string) => Promise<ToggleSavedResult>
}

/**
 * Server-backed save/unsave with optimistic UI.
 * - Guests are sent to login and returned to the current page afterwards.
 * - A second click while a request for the same recipe is in flight is
 *   ignored, preventing duplicate requests and flickering state.
 * - Failures roll the optimistic change back and show a toast.
 */
export function useToggleSavedRecipe(): SavedRecipeToggle {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const savedIdsQuery = useSavedRecipeIds()
  const { mutateAsync: saveRecipe } = useSaveRecipe()
  const { mutateAsync: unsaveRecipe } = useUnsaveRecipe()

  const pendingRef = useRef(new Set<string>())
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set())

  const savedIds = useMemo(
    () => new Set(isAuthenticated ? (savedIdsQuery.data ?? []) : []),
    [isAuthenticated, savedIdsQuery.data],
  )

  const setPending = useCallback((recipeId: string, pending: boolean) => {
    if (pending) {
      pendingRef.current.add(recipeId)
    } else {
      pendingRef.current.delete(recipeId)
    }
    setPendingIds(new Set(pendingRef.current))
  }, [])

  const toggle = useCallback(
    async (recipeId: string, recipeName = 'Recipe'): Promise<ToggleSavedResult> => {
      if (!isAuthenticated) {
        notify('Log in to save recipes to your account.', 'info')
        navigate('/login', { state: { from: location } })
        return 'login-required'
      }

      const numericId = parseApiId(recipeId)
      if (numericId === null || pendingRef.current.has(recipeId)) {
        return 'ignored'
      }

      const idsKey = queryKeys.savedRecipes.ids()
      const previous = queryClient.getQueryData<string[]>(idsKey) ?? []
      const shouldSave = !previous.includes(recipeId)

      setPending(recipeId, true)
      await queryClient.cancelQueries({ queryKey: idsKey })
      queryClient.setQueryData<string[]>(idsKey, (current = []) =>
        shouldSave
          ? [...new Set([...current, recipeId])]
          : current.filter((id) => id !== recipeId),
      )

      try {
        if (shouldSave) {
          await saveRecipe(numericId)
          notify(`${recipeName} saved.`, 'success')
          return 'saved'
        }
        await unsaveRecipe(numericId)
        notify(`${recipeName} removed from saved recipes.`, 'success')
        return 'removed'
      } catch (error) {
        queryClient.setQueryData<string[]>(idsKey, previous)
        const apiError = toApiError(error)
        if (apiError.status !== 401) {
          notify(
            shouldSave
              ? `Could not save ${recipeName}. ${apiError.message}`
              : `Could not remove ${recipeName}. ${apiError.message}`,
            'error',
          )
        }
        return 'failed'
      } finally {
        setPending(recipeId, false)
      }
    },
    [
      isAuthenticated,
      location,
      navigate,
      notify,
      queryClient,
      saveRecipe,
      setPending,
      unsaveRecipe,
    ],
  )

  return useMemo(
    () => ({
      isReady: isAuthenticated && savedIdsQuery.isSuccess,
      isSaved: (recipeId: string) => savedIds.has(recipeId),
      isPending: (recipeId: string) => pendingIds.has(recipeId),
      toggle,
    }),
    [isAuthenticated, pendingIds, savedIds, savedIdsQuery.isSuccess, toggle],
  )
}
