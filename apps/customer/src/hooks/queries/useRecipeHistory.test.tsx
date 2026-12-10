import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  itemEnvelope,
  paginatedEnvelope,
  recipeHistoryEntryDto,
} from '../../test/queryFixtures'
import {
  createProvidersWrapper,
  createTestQueryClient,
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import {
  useClearRecipeHistory,
  useRecipeHistory,
  useRecordRecipeView,
} from './useRecipeHistory'

describe('useRecipeHistory', () => {
  it('lists mapped history entries', async () => {
    setApiAdapter(async (config) =>
      makeAxiosResponse(config, paginatedEnvelope([recipeHistoryEntryDto])),
    )
    const { result } = renderHook(() => useRecipeHistory(), {
      wrapper: createProvidersWrapper(),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.pages[0].data[0]).toMatchObject({
      recipeId: '11',
      viewedAt: recipeHistoryEntryDto.viewed_at,
    })
  })

  it('records a view and refreshes the list', async () => {
    let listCalls = 0
    setApiAdapter(async (config) => {
      if (config.method === 'post') {
        return makeAxiosResponse(config, itemEnvelope(recipeHistoryEntryDto), 201)
      }
      listCalls += 1
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })
    const queryClient = createTestQueryClient()
    const wrapper = createProvidersWrapper({ queryClient })
    const { result } = renderHook(
      () => ({ list: useRecipeHistory(), record: useRecordRecipeView() }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))

    await act(() => result.current.record.mutateAsync(11))
    await waitFor(() => expect(listCalls).toBe(2))
  })

  it('clears history and reports failures', async () => {
    let fail = true
    setApiAdapter(async (config) => {
      if (config.method === 'delete') {
        if (fail) {
          throw makeAxiosError(config, 500, 'internal_server_error', 'Boom')
        }
        return makeAxiosResponse(config, itemEnvelope(null))
      }
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })
    const { result } = renderHook(() => useClearRecipeHistory(), {
      wrapper: createProvidersWrapper(),
    })

    await expect(
      act(() => result.current.mutateAsync()),
    ).rejects.toMatchObject({ status: 500 })

    fail = false
    await act(() => result.current.mutateAsync())
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })
})
