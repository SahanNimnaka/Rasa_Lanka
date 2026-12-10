// @vitest-environment node
import type { InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { itemEnvelope, paginatedEnvelope, savedRecipeDto } from '../../test/queryFixtures'
import { makeAxiosError, makeAxiosResponse } from '../../test/queryTestUtils'
import { apiClient, ApiError, csrfClient } from '../api'
import {
  listSavedRecipes,
  removeSavedRecipe,
  saveRecipe,
} from './savedRecipeApiService'

describe('savedRecipeApiService', () => {
  it('lists saved recipes with the page parameter', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, paginatedEnvelope([savedRecipeDto], { total: 1 }))
    }

    const result = await listSavedRecipes({ page: 2 })

    expect(captured?.url).toBe('/saved-recipes')
    expect(captured?.params).toEqual({ page: 2 })
    expect(result.data).toEqual([savedRecipeDto])
  })

  it('saves with recipe_id after fetching a CSRF cookie', async () => {
    const csrf = vi.fn(async (config: InternalAxiosRequestConfig) =>
      makeAxiosResponse(config, null, 204),
    )
    csrfClient.defaults.adapter = csrf
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, itemEnvelope(savedRecipeDto), 201)
    }

    await expect(saveRecipe(11)).resolves.toEqual(savedRecipeDto)
    expect(csrf).toHaveBeenCalledOnce()
    expect(captured?.method).toBe('post')
    expect(JSON.parse(String(captured?.data))).toEqual({ recipe_id: 11 })
  })

  it('removes using the recipe id in the path', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(config, itemEnvelope(null))
    }

    await removeSavedRecipe(11)

    expect(captured?.method).toBe('delete')
    expect(captured?.url).toBe('/saved-recipes/11')
  })

  it('surfaces validation errors as ApiError', async () => {
    apiClient.defaults.adapter = async (config) => {
      throw makeAxiosError(config, 404, 'not_found', 'Not found.')
    }
    await expect(saveRecipe(999)).rejects.toBeInstanceOf(ApiError)
  })
})
