const String kLogoAsset = 'assets/images/rasalanka-logo.png';
const String kRecipeImageDir = 'assets/images/recipes';
const String kIngredientImageDir = 'assets/images/ingredients';

String? ingredientImageKey(Iterable<String?> names) {
  for (final name in names) {
    final full = name?.trim().toLowerCase();
    if (full == null || full.isEmpty) continue;
    final bare = full
        .replaceAll(RegExp(r'\([^)]*\)'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
    final texts = bare.isNotEmpty && bare != full
        ? <String>[bare, full]
        : <String>[full];
    for (final text in texts) {
      for (final rule in _ingredientRules) {
        if (rule.$1.hasMatch(text)) return rule.$2;
      }
    }
  }
  return null;
}

String? ingredientImageAsset(Iterable<String?> names) {
  final key = ingredientImageKey(names);
  return key == null ? null : '$kIngredientImageDir/$key.jpg';
}

String? recipeImageAssetForName(String? name) {
  final text = name?.trim().toLowerCase();
  if (text == null || text.isEmpty) return null;
  final exact = _exactRecipeImages[text];
  if (exact != null) return '$kRecipeImageDir/$exact.jpg';
  for (final rule in _dishRules) {
    if (rule.$1.hasMatch(text)) {
      final key = rule.$2;
      return key == null ? null : '$kRecipeImageDir/$key.jpg';
    }
  }
  return null;
}

String? categoryImageAsset(String? slug) {
  if (slug == null) return null;
  final key = _categoryImages[slug.trim().toLowerCase()];
  return key == null ? null : '$kRecipeImageDir/$key.jpg';
}

const Map<String, String> _exactRecipeImages = <String, String>{
  'dhal curry': 'dhal-curry',
  'coconut roti': 'coconut-roti',
  'pol sambol': 'pol-sambol',
};

const Map<String, String> _categoryImages = <String, String>{
  'brinjal': 'brinjal',
  'chicken': 'chicken',
  'jackfruit': 'kos',
  'parippu': 'parippu',
  'potato': 'potato',
  'pumpkin': 'pumpkin',
};

final List<(RegExp, String?)> _dishRules = <(RegExp, String?)>[
  (RegExp(r'devill?ed potato|thel dala|potato fry'), 'devilled-potato'),
  // The moju photo is fried brinjal with onion, which is also the salad.
  (RegExp(r'moju|(brinjal|eggplant) salad'), 'moju'),
  (RegExp(r'pahi'), 'brinjal'),
  (RegExp(r'devill?ed|salad|mallum|sambol|pickle'), null),
  (RegExp(r'parippu|lentil|dhal|\bdal\b'), 'parippu'),
  // Polos (young jackfruit) is a dark curry; kiri kos is pale and creamy.
  (RegExp(r'polos|young jackfruit|baby jackfruit'), 'polos'),
  (RegExp(r'jackfruit|kiri kos'), 'kos'),
  (RegExp(r'pumpkin|wattakk?a'), 'pumpkin'),
  (RegExp(r'potato|\bala\b'), 'potato'),
  (RegExp(r'chicken'), 'chicken'),
  (RegExp(r'brinjal|eggplant|wambatu'), 'brinjal'),
];

final List<(RegExp, String?)> _ingredientRules = <(RegExp, String?)>[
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
