// @vitest-environment node
import type { InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { canonicalCategoryDtos, resourceEnvelope } from '../../test/queryFixtures'
import { makeAxiosError, makeAxiosResponse } from '../../test/queryTestUtils'
import { apiClient, ApiError } from '../api'
import { listRecipeCategories } from './categoryApiService'

describe('categoryApiService', () => {
  it('reads the canonical categories from /categories', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, resourceEnvelope(canonicalCategoryDtos))
    }

    const categories = await listRecipeCategories()

    expect(captured?.url).toBe('/categories')
    expect(categories.map((category) => category.name)).toEqual([
      'Brinjal',
      'Chicken',
      'Jackfruit',
      'Parippu',
      'Potato',
      'Pumpkin',
    ])
  })

  it('returns an empty list for a malformed body', async () => {
    apiClient.defaults.adapter = async (config) => makeAxiosResponse(config, {})
    await expect(listRecipeCategories()).resolves.toEqual([])
  })

  it('throws ApiError on failure', async () => {
    apiClient.defaults.adapter = async (config) => {
      throw makeAxiosError(config, 500, 'internal_server_error', 'Boom')
    }
    await expect(listRecipeCategories()).rejects.toBeInstanceOf(ApiError)
  })
})
