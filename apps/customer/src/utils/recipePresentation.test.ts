// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  pickVariedRecipes,
  quickRecipes,
  recipeImage,
  timeOfDayGreeting,
} from './recipePresentation'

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

function r(id: string, slug: string | null, durationMinutes: number | null = null) {
  return { id, category: slug ? { slug } : null, durationMinutes }
}

describe('pickVariedRecipes', () => {
  it('takes one recipe from each category in turn', () => {
    const recipes = [
      r('b1', 'brinjal'),
      r('b2', 'brinjal'),
      r('b3', 'brinjal'),
      r('c1', 'chicken'),
      r('c2', 'chicken'),
      r('p1', 'potato'),
    ]
    expect(pickVariedRecipes(recipes, 5).map((x) => x.id)).toEqual(['b1', 'c1', 'p1', 'b2', 'c2'])
  })

  it('returns everything when there are fewer recipes than asked for', () => {
    expect(pickVariedRecipes([r('a', 'x'), r('b', null)], 6).map((x) => x.id)).toEqual(['a', 'b'])
    expect(pickVariedRecipes([], 6)).toEqual([])
  })
})

describe('quickRecipes', () => {
  it('keeps quick recipes not already shown, quickest first', () => {
    const shown = r('a', 'x', 10)
    const recipes = [shown, r('b', 'x', 30), r('c', 'x', 20), r('d', 'x', 45), r('e', 'x', null)]
    expect(quickRecipes(recipes, 30, [shown]).map((x) => x.id)).toEqual(['c', 'b'])
  })
})

describe('timeOfDayGreeting', () => {
  it.each([
    [6, 'Good morning'],
    [13, 'Good afternoon'],
    [19, 'Good evening'],
    [2, 'Good evening'],
  ])('%i:00 → %s', (hour, greeting) => {
    expect(timeOfDayGreeting(hour)).toBe(greeting)
  })
})
