import { describe, expect, it } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { itemEnvelope, recipeHistoryEntryDto } from '../test/queryFixtures'
import {
  createProvidersWrapper,
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../test/queryTestUtils'
import { guestAuth } from '../test/pageTestUtils'
import { testUser } from '../test/authFixtures'
import { useRecipeViewRecorder } from './useRecipeViewRecorder'

function captureViews(fail = false) {
  const posts: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    if (config.method === 'post' && config.url === '/recipe-history') {
      posts.push(config)
      if (fail) {
        throw makeAxiosError(config, 500, 'internal_error', 'Boom')
      }
      return makeAxiosResponse(config, itemEnvelope(recipeHistoryEntryDto), 201)
    }
    return makeAxiosResponse(config, itemEnvelope(null))
  })
  return posts
}

describe('useRecipeViewRecorder', () => {
  it('records a view once the recipe has loaded', async () => {
    const posts = captureViews()
    const { rerender } = renderHook(
      ({ loaded }: { loaded?: string }) => useRecipeViewRecorder('11', loaded),
      {
        wrapper: createProvidersWrapper(),
        initialProps: { loaded: undefined as string | undefined },
      },
    )

    expect(posts).toHaveLength(0)
    rerender({ loaded: '11' })

    await waitFor(() => expect(posts).toHaveLength(1))
    expect(JSON.parse(String(posts[0].data))).toEqual({ recipe_id: 11 })
  })

  it('does not send duplicate views for re-renders or remounts', async () => {
    const posts = captureViews()
    const wrapper = createProvidersWrapper()
    const first = renderHook(() => useRecipeViewRecorder('11', '11'), { wrapper })
    await waitFor(() => expect(posts).toHaveLength(1))

    first.rerender()
    first.unmount()
    renderHook(() => useRecipeViewRecorder('11', '11'), { wrapper })

    // Give any stray effect a chance to fire.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(posts).toHaveLength(1)
  })

  it('records each customer separately', async () => {
    const posts = captureViews()
    renderHook(() => useRecipeViewRecorder('11', '11'), {
      wrapper: createProvidersWrapper(),
    })
    await waitFor(() => expect(posts).toHaveLength(1))

    renderHook(() => useRecipeViewRecorder('11', '11'), {
      wrapper: createProvidersWrapper({ auth: { user: { ...testUser, id: 2 } } }),
    })
    await waitFor(() => expect(posts).toHaveLength(2))
  })

  it('does not record views for guests or invalid IDs', async () => {
    const posts = captureViews()
    renderHook(() => useRecipeViewRecorder('11', '11'), {
      wrapper: createProvidersWrapper({ auth: guestAuth }),
    })
    renderHook(() => useRecipeViewRecorder('abc', 'abc'), {
      wrapper: createProvidersWrapper(),
    })

    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(posts).toHaveLength(0)
  })

  it('allows a retry after a failed request', async () => {
    const posts = captureViews(true)
    const wrapper = createProvidersWrapper()
    const first = renderHook(() => useRecipeViewRecorder('11', '11'), { wrapper })
    await waitFor(() => expect(posts).toHaveLength(1))
    // Let the failure settle before remounting.
    await new Promise((resolve) => setTimeout(resolve, 20))
    first.unmount()

    renderHook(() => useRecipeViewRecorder('11', '11'), { wrapper })
    await waitFor(() => expect(posts).toHaveLength(2))
  })
})
