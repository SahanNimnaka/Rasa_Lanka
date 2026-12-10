// @vitest-environment node
import type { InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { ingredientDto, laravelPage, resourceEnvelope } from '../../test/queryFixtures'
import { makeAxiosResponse } from '../../test/queryTestUtils'
import { apiClient } from '../api'
import { getIngredient, listIngredients } from './ingredientApiService'

describe('ingredientApiService', () => {
  it('lists ingredients with search and pagination', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    apiClient.defaults.adapter = async (config) => {
      captured = config
      return makeAxiosResponse(
        config,
        laravelPage([ingredientDto], { path: 'http://localhost/api/v1/ingredients' }),
      )
    }

    const result = await listIngredients({ page: 2, per_page: 10, search: ' lentil ' })

    expect(captured?.url).toBe('/ingredients')
    expect(captured?.params).toEqual({ page: 2, per_page: 10, search: 'lentil' })
    expect(result.data[0].canonical_name).toBe('Red lentils (masoor dhal)')
  })

  it('reads one ingredient', async () => {
    apiClient.defaults.adapter = async (config) =>
      makeAxiosResponse(config, resourceEnvelope(ingredientDto))
    await expect(getIngredient(81)).resolves.toEqual(ingredientDto)
  })
})
