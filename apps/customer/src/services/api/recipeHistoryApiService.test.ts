// @vitest-environment node
import type { InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  itemEnvelope,
  paginatedEnvelope,
  recipeHistoryEntryDto,
} from '../../test/queryFixtures'
import { makeAxiosError, makeAxiosResponse } from '../../test/queryTestUtils'
import { apiClient, ApiError } from '../api'
import {
  clearRecipeHistory,
  listRecipeHistory,
  recordRecipeView,
} from './recipeHistoryApiService'

describe('recipeHistoryApiService', () => {
  it('lists history', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, paginatedEnvelope([recipeHistoryEntryDto]))
    }
    const result = await listRecipeHistory()
    expect(captured?.url).toBe('/recipe-history')
    expect(captured?.params).toBeUndefined()
    expect(result.data[0].viewed_at).toBe(recipeHistoryEntryDto.viewed_at)
  })

  it('records a view with recipe_id', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, itemEnvelope(recipeHistoryEntryDto), 201)
    }
    await recordRecipeView(11)
    expect(captured?.method).toBe('post')
    expect(JSON.parse(String(captured?.data))).toEqual({ recipe_id: 11 })
  })

  it('clears the whole history without an id', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, itemEnvelope(null))
    }
    await clearRecipeHistory()
    expect(captured?.method).toBe('delete')
    expect(captured?.url).toBe('/recipe-history')
  })

  it('throws ApiError on failure', async () => {
    apiClient.defaults.adapter = async (config) => {
      throw makeAxiosError(config, 500, 'internal_server_error', 'Boom')
    }
    await expect(clearRecipeHistory()).rejects.toBeInstanceOf(ApiError)
  })
})
