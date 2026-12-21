/// Resolves recipe/category images the same way the Customer Web does:
/// admin-uploaded cover photo wins, else a bundled representative photo is
/// chosen from the recipe name/category slug, else null (show placeholder).
///
/// Bundled assets are copied from `apps/customer/public/images/recipes`.
const Map<String, String> _recipeImages = {
  'dhal curry': 'assets/images/recipes/dhal-curry.jpg',
  'coconut roti': 'assets/images/recipes/coconut-roti.jpg',
  'pol sambol': 'assets/images/recipes/pol-sambol.jpg',
};

final List<(RegExp, String?)> _dishRules = [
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

String? recipeImageForName(String? name) {
  final text = name?.trim().toLowerCase();
  if (text == null || text.isEmpty) return null;
  final exact = _recipeImages[text];
  if (exact != null) return exact;
  for (final (pattern, key) in _dishRules) {
    if (pattern.hasMatch(text)) {
      return key == null ? null : 'assets/images/recipes/$key.jpg';
    }
  }
  return null;
}

const Map<String, String> _categoryImages = {
  'brinjal': 'assets/images/recipes/brinjal.jpg',
  'chicken': 'assets/images/recipes/chicken.jpg',
  'jackfruit': 'assets/images/recipes/kos.jpg',
  'parippu': 'assets/images/recipes/parippu.jpg',
  'potato': 'assets/images/recipes/potato.jpg',
  'pumpkin': 'assets/images/recipes/pumpkin.jpg',
};

String? categoryImageFor(String? slug) {
  final key = slug?.trim().toLowerCase();
  if (key == null || key.isEmpty) return null;
  final asset = _categoryImages[key];
  return asset;
}

/// Admin-uploaded cover photo URL, else bundled asset path, else null.
String? resolveRecipeImage({String? imageUrl, String? name}) {
  final url = imageUrl?.trim();
  if (url != null && url.isNotEmpty) return url;
  return recipeImageForName(name);
}

bool isNetworkImage(String? value) {
  if (value == null) return false;
  return value.startsWith('http://') || value.startsWith('https://');
}
