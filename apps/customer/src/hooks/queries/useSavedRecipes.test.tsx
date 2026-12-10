import { act, renderHook, waitFor } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { queryKeys } from '../../services/queries/queryKeys'
import {
  itemEnvelope,
  paginatedEnvelope,
  savedRecipeDto,
} from '../../test/queryFixtures'
import {
  createProvidersWrapper,
  createTestQueryClient,
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import {
  fetchAllSavedRecipeIds,
  useSavedRecipeIds,
  useSavedRecipes,
} from './useSavedRecipes'
import { useToggleSavedRecipe } from './useToggleSavedRecipe'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('useSavedRecipes', () => {
  it('loads mapped saved recipes and appends the next page', async () => {
    setApiAdapter(async (config) => {
      const page = Number(config.params?.page ?? 1)
      return makeAxiosResponse(
        config,
        paginatedEnvelope([{ ...savedRecipeDto, id: page === 1 ? 11 : 12 }], {
          currentPage: page,
          lastPage: 2,
        }),
      )
    })

    const { result } = renderHook(() => useSavedRecipes(), {
      wrapper: createProvidersWrapper(),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.pages[0].data[0].recipeId).toBe('11')
    expect(result.current.hasNextPage).toBe(true)

    await act(() => result.current.fetchNextPage())
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2))
    expect(result.current.data?.pages[1].data[0].recipeId).toBe('12')
  })

  it('does not request saved recipes for guests', () => {
    let calls = 0
    setApiAdapter(async (config) => {
      calls += 1
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })
    const { result } = renderHook(() => useSavedRecipes(), {
      wrapper: createProvidersWrapper({
        auth: { isAuthenticated: false, status: 'unauthenticated', user: null },
      }),
    })
    expect(result.current.fetchStatus).toBe('idle')
    expect(calls).toBe(0)
  })
})

describe('fetchAllSavedRecipeIds', () => {
  it('collects ids across every page', async () => {
    setApiAdapter(async (config) => {
      const page = Number(config.params?.page ?? 1)
      return makeAxiosResponse(
        config,
        paginatedEnvelope([{ ...savedRecipeDto, id: page * 10 }], {
          currentPage: page,
          lastPage: 3,
        }),
      )
    })
    await expect(fetchAllSavedRecipeIds()).resolves.toEqual(['10', '20', '30'])
  })
})

describe('useToggleSavedRecipe', () => {
  it('saves optimistically and prevents duplicate requests while pending', async () => {
    const queryClient = createTestQueryClient()
    const posts: InternalAxiosRequestConfig[] = []
    const pendingSave = deferred<void>()
    setApiAdapter(async (config) => {
      if (config.method === 'post') {
        posts.push(config)
        await pendingSave.promise
        return makeAxiosResponse(config, itemEnvelope(savedRecipeDto), 201)
      }
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })

    const { result } = renderHook(
      () => ({ toggle: useToggleSavedRecipe(), ids: useSavedRecipeIds() }),
      { wrapper: createProvidersWrapper({ queryClient }) },
    )
    await waitFor(() => expect(result.current.ids.isSuccess).toBe(true))

    let first!: Promise<unknown>
    let second!: Promise<unknown>
    act(() => {
      first = result.current.toggle.toggle('11', 'Parippu')
    })
    await waitFor(() => expect(result.current.toggle.isPending('11')).toBe(true))
    await waitFor(() => expect(result.current.toggle.isSaved('11')).toBe(true))

    act(() => {
      second = result.current.toggle.toggle('11', 'Parippu')
    })
    await expect(second).resolves.toBe('ignored')

    pendingSave.resolve()
    await expect(first).resolves.toBe('saved')
    expect(posts).toHaveLength(1)
    await waitFor(() => expect(result.current.toggle.isPending('11')).toBe(false))
  })

  it('rolls back when the API rejects the save', async () => {
    const queryClient = createTestQueryClient()
    setApiAdapter(async (config) => {
      if (config.method === 'post') {
        throw makeAxiosError(config, 500, 'internal_server_error', 'Boom')
      }
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })

    const { result } = renderHook(() => useToggleSavedRecipe(), {
      wrapper: createProvidersWrapper({ queryClient }),
    })
    await waitFor(() => expect(result.current.isReady).toBe(true))

    let outcome: unknown
    await act(async () => {
      outcome = await result.current.toggle('11', 'Parippu')
    })

    expect(outcome).toBe('failed')
    expect(result.current.isSaved('11')).toBe(false)
    expect(queryClient.getQueryData(queryKeys.savedRecipes.ids())).toEqual([])
  })

  it('unsaves a saved recipe with DELETE /saved-recipes/{recipe}', async () => {
    const deletes: string[] = []
    setApiAdapter(async (config) => {
      if (config.method === 'delete') {
        deletes.push(config.url ?? '')
        return makeAxiosResponse(config, itemEnvelope(null))
      }
      return makeAxiosResponse(config, paginatedEnvelope([savedRecipeDto]))
    })

    const { result } = renderHook(() => useToggleSavedRecipe(), {
      wrapper: createProvidersWrapper(),
    })
    await waitFor(() => expect(result.current.isSaved('11')).toBe(true))

    let outcome: unknown
    await act(async () => {
      outcome = await result.current.toggle('11', 'Parippu')
    })
    expect(outcome).toBe('removed')
    expect(deletes).toEqual(['/saved-recipes/11'])
  })

  it('asks guests to log in instead of calling the API', async () => {
    let calls = 0
    setApiAdapter(async (config) => {
      calls += 1
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })
    const { result } = renderHook(() => useToggleSavedRecipe(), {
      wrapper: createProvidersWrapper({
        auth: { isAuthenticated: false, status: 'unauthenticated', user: null },
      }),
    })

    let outcome: unknown
    await act(async () => {
      outcome = await result.current.toggle('11', 'Parippu')
    })
    expect(outcome).toBe('login-required')
    expect(calls).toBe(0)
  })
})
