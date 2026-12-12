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
      imageUrl: null,
    })
  })

  it('keeps the photo address an admin uploaded', () => {
    expect(
      mapIngredient({ ...ingredientDto, image_url: 'http://localhost:8000/api/v1/media/catalog-images/ingredient/81-a.png' })
        .imageUrl,
    ).toBe('http://localhost:8000/api/v1/media/catalog-images/ingredient/81-a.png')
  })

  it('falls back when the canonical name is blank', () => {
    expect(mapIngredient({ ...ingredientDto, canonical_name: '  ' }).name).toBe(
      'Unnamed ingredient',
    )
  })
})
