/// Ingredient photo resolver mirroring apps/customer/src/utils/ingredientImages.ts.
/// Returns a bundled asset path, or null when no suitable photo exists.
final List<(RegExp, String?)> _rules = [
  (RegExp(r'stock'), null),
  (RegExp(r'maldive fish'), 'maldive-fish'),
  (RegExp(r'coconut vinegar'), 'coconut-vinegar'),
  (RegExp(r'rice wine vinegar'), 'rice-wine-vinegar'),
  (RegExp(r'vinegar'), 'vinegar'),
  (RegExp(r'lemongrass'), 'lemongrass'),
  (RegExp(r'ketchup'), 'ketchup'),
  (RegExp(r'curry leaves?'), 'curry-leaves'),
  (RegExp(r'coconut oil'), 'coconut-oil'),
  (RegExp(r'olive oil'), 'olive-oil'),
  (RegExp(r'coconut (milk|cream)'), 'coconut-milk'),
  (
    RegExp(
      r'(grated|scraped|desiccated|fresh) (fresh )?coconut|coconut slices',
    ),
    'grated-coconut',
  ),
  (RegExp(r'curry powder'), 'curry-powder'),
  (RegExp(r'chilli paste|chili paste'), 'chilli-paste'),
  (RegExp(r'chilli sauce'), null),
  (RegExp(r'(chilli|chili|pepper) flakes'), 'chilli-flakes'),
  (RegExp(r'(chilli|chili) powder|cayenne'), 'chilli-powder'),
  (RegExp(r'dried (red )?chill?i(es)?|dried chilli'), 'dried-chilli'),
  (RegExp(r'green chill?i|long green chill?i'), 'green-chilli'),
  (RegExp(r'banana pepper'), 'banana-pepper'),
  (RegExp(r'paprika'), 'paprika'),
  (
    RegExp(r'black pepper|peppercorn|^pepper$|salt and (black )?pepper'),
    'black-pepper',
  ),
  (RegExp(r'turmeric'), 'turmeric'),
  (RegExp(r'ginger'), 'ginger'),
  (RegExp(r'garlic'), 'garlic'),
  (RegExp(r'shallot'), 'shallot'),
  (RegExp(r'onion'), 'onion'),
  (RegExp(r'cinnamon'), 'cinnamon'),
  (RegExp(r'pandan|rampe'), 'pandan'),
  (RegExp(r'mustard'), 'mustard-seeds'),
  (RegExp(r'cardamom'), 'cardamom'),
  (RegExp(r'fenugreek'), 'fenugreek'),
  (RegExp(r'cloves?\b'), 'cloves'),
  (RegExp(r'tomato paste'), 'tomato-paste'),
  (RegExp(r'tomato'), 'tomato'),
  (RegExp(r'sugar'), 'sugar'),
  (RegExp(r'cumin'), 'cumin'),
  (RegExp(r'coriander'), 'coriander'),
  (RegExp(r'fennel'), 'fennel'),
  (RegExp(r'goraka'), 'goraka'),
  (RegExp(r'tamarind'), 'tamarind'),
  (RegExp(r'lime'), 'lime'),
  (RegExp(r'lemon'), 'lemon'),
  (RegExp(r'lentil|dhal|dal\b'), 'red-lentils'),
  (RegExp(r'pumpkin'), 'pumpkin'),
  (RegExp(r'brinjal|eggplant|aubergine'), 'brinjal'),
  (RegExp(r'potato'), 'potato'),
  (RegExp(r'jackfruit|polos'), 'jackfruit'),
  (RegExp(r'chicken'), 'chicken'),
  (RegExp(r'rice'), 'rice'),
  (RegExp(r'cucumber'), 'cucumber'),
  (RegExp(r'soy sauce'), 'soy-sauce'),
  (RegExp(r'oyster sauce'), 'oyster-sauce'),
  (RegExp(r'corn ?starch|cornflour'), 'corn-starch'),
  (RegExp(r'ghee'), 'ghee'),
  (RegExp(r'\boil\b'), 'vegetable-oil'),
  (RegExp(r'water'), 'water'),
  (RegExp(r'salt'), 'salt'),
  (RegExp(r'red chilli(?! (flakes|powder))'), 'red-chilli'),
];

/// Convenience wrapper for a single label (mirrors the web utility call).
String? ingredientImageForName(String? name) => ingredientImageFor([name]);

String? ingredientImageFor(List<String?> names) {
  for (final name in names) {
    final full = name?.trim().toLowerCase();
    if (full == null || full.isEmpty) continue;
    final bare = full
        .replaceAll(RegExp(r'\([^)]*\)'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
    final candidates = (bare.isNotEmpty && bare != full)
        ? [bare, full]
        : [full];
    for (final text in candidates) {
      for (final (pattern, key) in _rules) {
        if (pattern.hasMatch(text)) {
          return key == null ? null : 'assets/images/ingredients/$key.jpg';
        }
      }
    }
  }
  return null;
}
