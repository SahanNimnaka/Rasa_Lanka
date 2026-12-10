// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseApiId, queryKeys } from './queryKeys'

describe('queryKeys', () => {
  it('produces stable keys regardless of parameter order', () => {
    expect(queryKeys.recipes.list({ search: 'parippu', page: 2 })).toEqual(
      queryKeys.recipes.list({ page: 2, search: 'parippu' }),
    )
  })

  it('separates search terms, categories and pages', () => {
    expect(queryKeys.recipes.list({ search: 'dhal' })).not.toEqual(
      queryKeys.recipes.list({ search: 'curry' }),
    )
    expect(queryKeys.recipes.list({ category: 'parippu' })).not.toEqual(
      queryKeys.recipes.list({ category: 'chicken' }),
    )
    expect(queryKeys.recipes.list({ page: 1 })).not.toEqual(
      queryKeys.recipes.list({ page: 2 }),
    )
    expect(queryKeys.ingredients.list({ search: 'onion' })).not.toEqual(
      queryKeys.ingredients.list({ search: 'lentils' }),
    )
  })

  it('drops undefined parameters', () => {
    expect(queryKeys.recipes.list({ search: undefined, page: 1 })).toEqual(
      queryKeys.recipes.list({ page: 1 }),
    )
  })

  it('nests customer keys under their invalidation roots', () => {
    const savedRoot = queryKeys.savedRecipes.all()
    expect(queryKeys.savedRecipes.ids().slice(0, savedRoot.length)).toEqual(savedRoot)
    expect(queryKeys.savedRecipes.lists().slice(0, savedRoot.length)).toEqual(savedRoot)
    const historyRoot = queryKeys.recipeHistory.all()
    expect(queryKeys.recipeHistory.lists().slice(0, historyRoot.length)).toEqual(historyRoot)
  })

  it('keys recipe details by numeric id', () => {
    expect(queryKeys.recipes.detail(11)).not.toEqual(queryKeys.recipes.detail(12))
  })
})

describe('parseApiId', () => {
  it.each([
    [11, 11],
    ['11', 11],
    [' 7 ', 7],
  ])('accepts %p', (input, expected) => {
    expect(parseApiId(input)).toBe(expected)
  })

  it.each([0, -1, 1.5, '', 'abc', '1e3', null, undefined, 'demo-onion'])(
    'rejects %p',
    (input) => {
      expect(parseApiId(input)).toBeNull()
    },
  )
})
