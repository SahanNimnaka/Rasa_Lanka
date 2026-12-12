// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  recipeDetailDto,
  recipeHistoryEntryDto,
  recipeSummaryDto,
  savedRecipeDto,
} from '../../test/queryFixtures'
import {
  mapRecipeCategory,
  mapRecipeDetail,
  mapRecipeSummary,
} from './recipeMappers'
import { mapRecipeHistoryEntry, mapSavedRecipe } from './savedRecipeMappers'

describe('recipe mappers', () => {
  it('maps the RecipeSummaryResource fields', () => {
    const recipe = mapRecipeSummary(recipeSummaryDto)

    expect(recipe).toMatchObject({
      id: '11',
      name: 'Sri Lankan Parippu Curry',
      summary: 'A coconut milk dhal curry.',
      category: { id: '4', slug: 'parippu', name: 'Parippu' },
      originLabel: 'Sri Lanka',
      servingsLabel: 'Serves 4',
      baseServings: '4',
      prepMinutes: 10,
      cookMinutes: 25,
      totalMinutes: 35,
      durationMinutes: 35,
      timeBasis: { preparation: 'source_stated', total: 'derived' },
    })
  })

  it('never computes a duration that the API did not provide', () => {
    const recipe = mapRecipeSummary({
      ...recipeSummaryDto,
      total_minutes: null,
    })
    expect(recipe.totalMinutes).toBeNull()
    expect(recipe.durationMinutes).toBeNull()
  })

  it('tolerates missing optional fields', () => {
    const recipe = mapRecipeSummary({ id: 3 })
    expect(recipe.name).toBe('Untitled recipe')
    expect(recipe.category).toBeNull()
    expect(recipe.timeBasis).toBeNull()
  })

  it('maps ingredient lines with source wording and parsed quantities', () => {
    const detail = mapRecipeDetail(recipeDetailDto)
    const [lentils, coconut] = detail.ingredients

    expect(lentils).toMatchObject({
      id: '67',
      name: 'Red lentils',
      ingredientId: '81',
      ingredientName: 'Red lentils (masoor dhal)',
      originalQuantityText: '200',
      originalUnitText: 'g',
      quantity: { kind: 'exact', value: '200', unit: { symbol: 'g' } },
      preparationNote: 'washed',
    })
    expect(coconut.ingredientId).toBeNull()
    expect(coconut.quantity.unit).toBeNull()
  })

  it('sorts instructions by step and maps sources', () => {
    const detail = mapRecipeDetail({
      ...recipeDetailDto,
      instructions: [
        { id: 3, step: 2, text: 'Second' },
        { id: 2, step: 1, text: 'First' },
      ],
    })
    expect(detail.instructions.map((step) => step.text)).toEqual(['First', 'Second'])
    expect(detail.sources).toEqual([
      { id: '5', title: 'Family recipe book', url: null },
    ])
    expect(detail.timeText.preparation).toBe('10 minutes')
  })

  it('maps categories', () => {
    expect(
      mapRecipeCategory({ id: 1, slug: 'brinjal', name: 'Brinjal', description: null, sort_order: 1 }),
    ).toEqual({ id: '1', slug: 'brinjal', name: 'Brinjal', description: null, sortOrder: 1, imageUrl: null })
  })
})

describe('customer recipe mappers', () => {
  it('uses the resource id as the recipe id for saved recipes', () => {
    const saved = mapSavedRecipe(savedRecipeDto)
    expect(saved.recipeId).toBe('11')
    expect(saved.recipe.name).toBe('Sri Lankan Parippu Curry')
    expect(saved.recipe.baseServings).toBe('4.000')
    expect(saved.savedAt).toBe(savedRecipeDto.saved_at)
  })

  it('maps history entries', () => {
    const entry = mapRecipeHistoryEntry(recipeHistoryEntryDto)
    expect(entry.recipeId).toBe('11')
    expect(entry.viewedAt).toBe(recipeHistoryEntryDto.viewed_at)
    expect(entry.recipe.category?.slug).toBe('parippu')
  })
})
