import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ingredientDto, laravelPage, resourceEnvelope } from '../../test/queryFixtures'
import {
  createQueryWrapper,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { useIngredient, useIngredients } from './useIngredients'

describe('useIngredients', () => {
  it('maps catalogue ingredients', async () => {
    setApiAdapter(async (config) =>
      makeAxiosResponse(config, laravelPage([ingredientDto])),
    )
    const { result } = renderHook(() => useIngredients({ search: 'lentil' }), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.data[0]).toMatchObject({
      id: '81',
      name: 'Red lentils (masoor dhal)',
    })
  })

  it('does not request an invalid ingredient id', async () => {
    let calls = 0
    setApiAdapter(async (config) => {
      calls += 1
      return makeAxiosResponse(config, resourceEnvelope(ingredientDto))
    })
    const { result } = renderHook(() => useIngredient('abc'), {
      wrapper: createQueryWrapper(),
    })
    expect(result.current.fetchStatus).toBe('idle')
    expect(calls).toBe(0)
  })
})
