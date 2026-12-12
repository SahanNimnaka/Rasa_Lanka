import { describe, expect, it } from 'vitest'
import type { RecipeIngredientViewModel } from '../services/mappers/recipeMappers'
import {
  adultPortions,
  clampHousehold,
  describeHousehold,
  householdFromServings,
} from '../services/servingService'
import {
  classifyLine,
  formatAmount,
  recipePortionScale,
  scaleIngredientLine,
} from './portionScaling'

function line(
  name: string,
  value: string | null,
  quantityText: string | null,
  unitText: string | null,
  kind = 'exact',
): RecipeIngredientViewModel {
  return {
    id: name,
    order: 1,
    name,
    ingredientId: null,
    ingredientName: null,
    ingredientImageUrl: null,
    originalQuantityText: quantityText,
    originalUnitText: unitText,
    quantity: { kind, value, upperBound: null, unit: null },
    preparationNote: null,
    requiredLabel: null,
  }
}

const recipe = { baseServings: '4', yieldBasis: 'source_stated' }

describe('household age factors', () => {
  it('adds up adult portions with the research factors', () => {
    expect(adultPortions({ adults: 2, kids: 0, smallKids: 0, elderly: 0 })).toBe(2)
    // 2 adults + 1 kid (0.77) + 1 small kid (0.46) + 1 elderly (0.8)
    expect(adultPortions({ adults: 2, kids: 1, smallKids: 1, elderly: 1 })).toBe(4.03)
  })

  it('describes and clamps a household', () => {
    expect(describeHousehold({ adults: 2, kids: 1, smallKids: 0, elderly: 1 })).toBe(
      '2 adults, 1 kid, 1 elderly person',
    )
    expect(clampHousehold({ adults: 0, kids: 0 })).toEqual({ adults: 1, kids: 0, smallKids: 0, elderly: 0 })
    expect(clampHousehold({ adults: 15, kids: 10 }).adults + clampHousehold({ adults: 15, kids: 10 }).kids).toBe(20)
    expect(householdFromServings(10)).toEqual({ adults: 10, kids: 0, smallKids: 0, elderly: 0 })
  })
})

describe('recipePortionScale', () => {
  it('divides adult portions by the recipe yield', () => {
    const scale = recipePortionScale(recipe, householdFromServings(10))
    expect(scale?.factor).toBe(2.5)
    expect(scale?.yieldEstimated).toBe(false)
  })

  it('marks assumed yields and refuses unknown ones', () => {
    expect(recipePortionScale({ baseServings: '4', yieldBasis: 'assumed' }, householdFromServings(2))?.yieldEstimated).toBe(true)
    expect(recipePortionScale({ baseServings: '4', yieldBasis: 'interpreted' }, householdFromServings(2))).toBeNull()
    expect(recipePortionScale({ baseServings: null, yieldBasis: 'source_stated' }, householdFromServings(2))).toBeNull()
  })
})

describe('ingredient rules (validation report, section 5)', () => {
  it('scales main ingredients, keeping size words', () => {
    const scale = recipePortionScale(recipe, householdFromServings(10))
    expect(scaleIngredientLine(line('Brinjal', '2', '2 medium', 'whole'), scale).label).toBe('5 medium whole')
    expect(scaleIngredientLine(line('Chicken', '500', '500', 'g'), scale).label).toBe('1250 g')
  })

  it('scales ground spices but flags them, and never converts units', () => {
    const scale = recipePortionScale(recipe, householdFromServings(10))
    const chilli = scaleIngredientLine(line('Chilli powder', '1.5', '1.5', 'tsp'), scale)
    expect(chilli.label).toBe('3 ¾ tsp')
    expect(chilli.isSpice).toBe(true)
  })

  it('keeps whole aromatics and frying oil at the recipe amount', () => {
    expect(classifyLine(line('Curry leaves', '1', '1', 'sprig'))).toBe('aromatic')
    expect(classifyLine(line('Cinnamon', '1', '1', 'piece'))).toBe('aromatic')
    expect(classifyLine(line('Cardamom', '3', '3', 'pods'))).toBe('aromatic')
    expect(classifyLine(line('Oil for frying', '2', '2', 'cup'))).toBe('frying-oil')
    const scale = recipePortionScale(recipe, householdFromServings(10))
    expect(scaleIngredientLine(line('Curry leaves', '1', '1', 'sprig'), scale).label).toBe('1 sprig')
  })

  it('treats garlic cloves as a scaled ingredient, not an aromatic', () => {
    expect(classifyLine(line('Garlic', '2', '2', 'cloves'))).toBe('scaled')
  })

  it('shows ranges and qualitative amounts as written', () => {
    expect(classifyLine(line('Green chilli', '3', '3-4', 'whole', 'range'))).toBe('as-written')
    const scale = recipePortionScale(recipe, householdFromServings(10))
    expect(scaleIngredientLine(line('Salt', null, 'to taste', null, 'qualitative'), scale).label).toBe('to taste')
  })

  it('returns recipe wording when there is no scale', () => {
    expect(scaleIngredientLine(line('Chicken', '500', '500', 'g'), null).label).toBe('500 g')
  })
})

describe('formatAmount', () => {
  it('rounds to kitchen-friendly steps and never to zero', () => {
    expect(formatAmount(0.0575, 'tsp')).toBe('⅛')
    expect(formatAmount(1.15, 'tbsp')).toBe('1 ¼')
    expect(formatAmount(0.92, 'whole')).toBe('1')
    expect(formatAmount(0.2, 'whole')).toBe('½')
    expect(formatAmount(12.4, 'g')).toBe('12')
    expect(formatAmount(237, 'ml')).toBe('240')
    expect(formatAmount(1.234, 'kg')).toBe('1.25')
  })
})
