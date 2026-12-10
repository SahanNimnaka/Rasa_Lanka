import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  laravelPage,
  recipeDetailDto,
  recipeSummaryDto,
  resourceEnvelope,
} from '../../test/queryFixtures'
import {
  createQueryWrapper,
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { useRecipe, useRecipeDetails, useRecipes } from './useRecipes'

describe('useRecipes', () => {
  it('maps the recipe list and pagination', async () => {
    setApiAdapter(async (config) =>
      makeAxiosResponse(config, laravelPage([recipeSummaryDto], { total: 1 })),
    )
    const { result } = renderHook(() => useRecipes({ page: 1 }), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.data[0].name).toBe('Sri Lankan Parippu Curry')
    expect(result.current.data?.pagination.total).toBe(1)
  })
})

describe('useRecipe', () => {
  it('maps a recipe detail', async () => {
    setApiAdapter(async (config) =>
      makeAxiosResponse(config, resourceEnvelope(recipeDetailDto)),
    )
    const { result } = renderHook(() => useRecipe('11'), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.ingredients).toHaveLength(2)
    expect(result.current.data?.instructions[0].text).toBe('Wash the lentils.')
  })

  it('stays idle for invalid ids', () => {
    const { result } = renderHook(() => useRecipe('not-a-number'), {
      wrapper: createQueryWrapper(),
    })
    expect(result.current.fetchStatus).toBe('idle')
  })

  it('reports 404 as an ApiError', async () => {
    setApiAdapter(async (config) => {
      throw makeAxiosError(config, 404, 'not_found', 'Not found.')
    })
    const { result } = renderHook(() => useRecipe(99), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.status).toBe(404)
  })
})

describe('useRecipeDetails', () => {
  it('loads each unique id once', async () => {
    const urls: string[] = []
    setApiAdapter(async (config) => {
      urls.push(config.url ?? '')
      return makeAxiosResponse(config, resourceEnvelope(recipeDetailDto))
    })
    const { result } = renderHook(() => useRecipeDetails(['11', 11, 'bad']), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(urls).toEqual(['/recipes/11'])
    expect(result.current.data.get('11')?.name).toBe('Sri Lankan Parippu Curry')
  })
})
