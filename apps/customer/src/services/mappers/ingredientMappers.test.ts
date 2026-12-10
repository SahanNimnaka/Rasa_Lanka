// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { ingredientDto } from '../../test/queryFixtures'
import { mapIngredient } from './ingredientMappers'

describe('mapIngredient', () => {
  it('maps the IngredientResource fields', () => {
    expect(mapIngredient(ingredientDto)).toEqual({
      id: '81',
      name: 'Red lentils (masoor dhal)',
      description: null,
      status: 'active',
    })
  })

  it('falls back when the canonical name is blank', () => {
    expect(mapIngredient({ ...ingredientDto, canonical_name: '  ' }).name).toBe(
      'Unnamed ingredient',
    )
  })
})
