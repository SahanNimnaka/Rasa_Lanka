// @vitest-environment node
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  laravelPage,
  recipeDetailDto,
  recipeSummaryDto,
  resourceEnvelope,
} from '../../test/queryFixtures'
import { makeAxiosError, makeAxiosResponse } from '../../test/queryTestUtils'
import { apiClient, ApiError } from '../api'
import { getRecipe, listRecipes } from './recipeApiService'

describe('recipeApiService', () => {
  it('lists recipes with only supported, trimmed parameters', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    const adapter: AxiosAdapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, laravelPage([recipeSummaryDto], { total: 1 }))
    }
    apiClient.defaults.adapter = adapter

    const result = await listRecipes({
      page: 1,
      per_page: 12,
      search: '  parippu ',
      category: 'parippu',
    })

    expect(captured?.url).toBe('/recipes')
    expect(captured?.params).toEqual({
      page: 1,
      per_page: 12,
      search: 'parippu',
      category: 'parippu',
    })
    expect(result.data).toEqual([recipeSummaryDto])
    expect(result.pagination.total).toBe(1)
  })

  it('omits empty search and category', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, laravelPage([]))
    }
    await listRecipes({ search: '  ', category: '' })
    expect(captured?.params).toEqual({})
  })

  it('unwraps a recipe detail resource', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, resourceEnvelope(recipeDetailDto))
    }
    await expect(getRecipe(11)).resolves.toEqual(recipeDetailDto)
    expect(captured?.url).toBe('/recipes/11')
  })

  it('converts failures into ApiError', async () => {
    apiClient.defaults.adapter = async (config) => {
      throw makeAxiosError(config, 404, 'not_found', 'Not found.')
    }
    const error = await getRecipe(99).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'not_found' })
  })
})
