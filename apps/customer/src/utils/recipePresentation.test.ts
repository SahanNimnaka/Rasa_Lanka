// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { recipeImage } from './recipePresentation'

describe('recipeImage', () => {
  it('prefers the cover photo uploaded by an admin', () => {
    expect(recipeImage({ imageUrl: 'http://api/media/x.png', name: 'Dhal curry' })).toBe('http://api/media/x.png')
  })

  it('falls back to a bundled photo, then to none', () => {
    expect(recipeImage({ imageUrl: null, name: 'Dhal Curry' })).toBe('/images/recipes/dhal-curry.jpg')
    expect(recipeImage({ imageUrl: null, name: 'Unknown curry' })).toBeNull()
    expect(recipeImage(null)).toBeNull()
  })
})
