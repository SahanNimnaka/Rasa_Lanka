import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { canonicalCategoryDtos, resourceEnvelope } from '../../test/queryFixtures'
import {
  createQueryWrapper,
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { useRecipeCategories } from './useCategories'

describe('useRecipeCategories', () => {
  it('returns the canonical categories sorted by sort_order', async () => {
    setApiAdapter(async (config) =>
      makeAxiosResponse(
        config,
        resourceEnvelope([...canonicalCategoryDtos].reverse()),
      ),
    )

    const { result } = renderHook(() => useRecipeCategories(), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.map((category) => category.slug)).toEqual([
      'brinjal',
      'chicken',
      'jackfruit',
      'parippu',
      'potato',
      'pumpkin',
    ])
  })

  it('exposes errors', async () => {
    setApiAdapter(async (config) => {
      throw makeAxiosError(config, 500, 'internal_server_error', 'Boom')
    })
    const { result } = renderHook(() => useRecipeCategories(), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.status).toBe(500)
  })
})
