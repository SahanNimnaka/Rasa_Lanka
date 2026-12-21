import { describe, expect, it } from 'vitest'
import { ingredientImageFor, ingredientImageKey } from './ingredientImages'
import { categoryImageFor, recipeImageForName } from './recipePresentation'

describe('ingredientImageKey', () => {
  it.each([
    ['Curry leaves (tempering)', 'curry-leaves'],
    ['Thick coconut milk (canned)', 'coconut-milk'],
    ['Coconut oil or ghee', 'coconut-oil'],
    ['Mustard seeds (curry powder)', 'mustard-seeds'],
    ['Roasted Sri Lankan curry powder', 'curry-powder'],
    ['Kashmiri chilli powder', 'chilli-powder'],
    ['Ketchup or chilli sauce', 'ketchup'],
    ['Polos (baby jackfruit)', 'jackfruit'],
    ['Oil for deep frying', 'vegetable-oil'],
    ['Asian shallots', 'shallot'],
  ])('%s → %s', (name, key) => {
    expect(ingredientImageKey(name)).toBe(key)
  })

  it.each(['Chicken stock or water'])('shows no photo rather than a misleading one for %s', (name) => {
    expect(ingredientImageKey(name)).toBeNull()
  })

  it.each([
    ['Maldive fish', 'maldive-fish'],
    ['Vinegar', 'vinegar'],
    ['White vinegar', 'vinegar'],
    ['Coconut vinegar', 'coconut-vinegar'],
    ['Rice wine vinegar', 'rice-wine-vinegar'],
    ['Lemongrass', 'lemongrass'],
    ['Chilli paste', 'chilli-paste'],
    ['Red chilli', 'red-chilli'],
  ])('%s → %s', (name, key) => {
    expect(ingredientImageKey(name)).toBe(key)
  })

  it('falls back to the catalogue name and builds a public URL', () => {
    expect(ingredientImageFor('Parippu', 'Red lentils')).toBe('/images/ingredients/red-lentils.jpg')
    expect(ingredientImageFor(null, '')).toBeNull()
  })
})

describe('recipe photos', () => {
  it('matches dish types and skips dishes without a faithful photo', () => {
    expect(recipeImageForName('Sri Lankan Red Lentil Curry (Parippu)')).toBe('/images/recipes/parippu.jpg')
    expect(recipeImageForName('Wambatu Moju – Sri Lankan Brinjal Pickle (Tamarind Style)')).toBe('/images/recipes/moju.jpg')
    expect(recipeImageForName('Dhal Curry')).toBe('/images/recipes/dhal-curry.jpg')
    expect(recipeImageForName('Sri Lankan Devilled Chicken (Air-Fried)')).toBeNull()
    expect(recipeImageForName('Kos Mallum (Jackfruit-Coconut Sambol)')).toBeNull()
  })

  it.each([
    ['Polos Curry (Baby Jackfruit Curry) – Toasted Spice Mix', 'polos'],
    ["Kolamba's Polos (Young Jackfruit Curry)", 'polos'],
    ['Green Jackfruit Curry in Coconut Milk (Kiri Kos)', 'kos'],
    ['Deviled Potatoes – Sri Lankan Potato Fry', 'devilled-potato'],
    ['Sri Lankan Devilled Potato Curry (Ala Thel Dala, Spicy Dry Curry)', 'devilled-potato'],
    ['Sri Lankan Potato Fry (Ala Thel Dala)', 'devilled-potato'],
    ['Creamy Sri Lankan Potato Curry (Ala Curry)', 'potato'],
    ['Sri Lankan Eggplant Salad (Fried Brinjal Salad)', 'moju'],
    ['Brinjal Pahi – Sweet and Sour Eggplant Curry', 'brinjal'],
    ['Wambatu Curry – Fried Brinjal with Coconut Milk', 'brinjal'],
    ['Creamy Sri Lankan Pumpkin Curry – Wattakka Kalu Pol', 'pumpkin'],
  ])('%s → %s', (name, key) => {
    expect(recipeImageForName(name)).toBe(`/images/recipes/${key}.jpg`)
  })

  it('has a photo for each canonical category', () => {
    for (const slug of ['brinjal', 'chicken', 'jackfruit', 'parippu', 'potato', 'pumpkin']) {
      expect(categoryImageFor(slug)).toMatch(/^\/images\/recipes\/.+\.jpg$/)
    }
    expect(categoryImageFor('unknown')).toBeNull()
  })
})
