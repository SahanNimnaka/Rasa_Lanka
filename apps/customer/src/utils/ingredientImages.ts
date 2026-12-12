/**
 * Photos for recipe ingredients. Credited Wikimedia Commons thumbnails live in
 * `public/images/ingredients` (see CREDITS.md). The API has no ingredient
 * media, so a photo is chosen from the ingredient wording. The first matching
 * rule wins, so specific phrases ("coconut oil") come before general ones
 * ("coconut", "oil"). No match means no photo: the UI shows an icon instead
 * of a picture of the wrong thing.
 */
const RULES: Array<[RegExp, string | null]> = [
  // No suitable photo: never fall through to a misleading one (chicken
  // stock is not raw chicken).
  [/stock/, null],
  // New credited photos (Wikimedia Commons, CC BY-SA/CC0) for wording
  // that previously had none.
  [/maldive fish/, 'maldive-fish'],
  [/coconut vinegar/, 'coconut-vinegar'],
  [/rice wine vinegar/, 'rice-wine-vinegar'],
  [/vinegar/, 'vinegar'],
  [/lemongrass/, 'lemongrass'],
  [/ketchup/, 'ketchup'],
  [/curry leaves?/, 'curry-leaves'],
  [/coconut oil/, 'coconut-oil'],
  [/olive oil/, 'olive-oil'],
  [/coconut (milk|cream)/, 'coconut-milk'],
  [/(grated|scraped|desiccated|fresh) (fresh )?coconut|coconut slices/, 'grated-coconut'],
  [/curry powder/, 'curry-powder'],
  [/chilli paste|chili paste/, 'chilli-paste'],
  [/chilli sauce/, null],
  [/(chilli|chili|pepper) flakes/, 'chilli-flakes'],
  [/(chilli|chili) powder|cayenne/, 'chilli-powder'],
  [/dried (red )?chill?i(es)?|dried chilli/, 'dried-chilli'],
  [/green chill?i|long green chill?i/, 'green-chilli'],
  [/banana pepper/, 'banana-pepper'],
  [/paprika/, 'paprika'],
  [/black pepper|peppercorn|^pepper$|salt and (black )?pepper/, 'black-pepper'],
  [/turmeric/, 'turmeric'],
  [/ginger/, 'ginger'],
  [/garlic/, 'garlic'],
  [/shallot/, 'shallot'],
  [/onion/, 'onion'],
  [/cinnamon/, 'cinnamon'],
  [/pandan|rampe/, 'pandan'],
  [/mustard/, 'mustard-seeds'],
  [/cardamom/, 'cardamom'],
  [/fenugreek/, 'fenugreek'],
  [/cloves?\b/, 'cloves'],
  [/tomato paste/, 'tomato-paste'],
  [/tomato/, 'tomato'],
  [/sugar/, 'sugar'],
  [/cumin/, 'cumin'],
  [/coriander/, 'coriander'],
  [/fennel/, 'fennel'],
  [/goraka/, 'goraka'],
  [/tamarind/, 'tamarind'],
  [/lime/, 'lime'],
  [/lemon/, 'lemon'],
  [/lentil|dhal|dal\b/, 'red-lentils'],
  [/pumpkin/, 'pumpkin'],
  [/brinjal|eggplant|aubergine/, 'brinjal'],
  [/potato/, 'potato'],
  [/jackfruit|polos/, 'jackfruit'],
  [/chicken/, 'chicken'],
  [/rice/, 'rice'],
  [/cucumber/, 'cucumber'],
  [/soy sauce/, 'soy-sauce'],
  [/oyster sauce/, 'oyster-sauce'],
  [/corn ?starch|cornflour/, 'corn-starch'],
  [/ghee/, 'ghee'],
  [/\boil\b/, 'vegetable-oil'],
  [/water/, 'water'],
  [/salt/, 'salt'],
  // "Red chilli" (plain) gets its own photo; "Red chilli flakes" and
  // "Red chilli powder" are already matched earlier.
  [/red chilli(?! (flakes|powder))/, 'red-chilli'],
]

export function ingredientImageKey(...names: Array<string | null | undefined>): string | null {
  for (const name of names) {
    const full = name?.trim().toLowerCase()
    if (!full) {
      continue
    }
    // Bracketed notes describe use, not the ingredient: "Mustard seeds
    // (curry powder)" is mustard. Try the wording without them first.
    const bare = full.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
    for (const text of bare && bare !== full ? [bare, full] : [full]) {
      for (const [pattern, key] of RULES) {
        if (pattern.test(text)) {
          return key
        }
      }
    }
  }
  return null
}

/** URL of a credited photo for this ingredient, or null when none fits. */
export function ingredientImageFor(...names: Array<string | null | undefined>): string | null {
  const key = ingredientImageKey(...names)
  return key ? `/images/ingredients/${key}.jpg` : null
}
