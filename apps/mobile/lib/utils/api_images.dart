import '../core/api.dart';
import 'ingredient_images.dart';
import 'recipe_images.dart';

/// Resolves an image reference coming from the API or a bundled asset.
String? resolveApiImageUrl(String? value) {
  final raw = value?.trim();
  if (raw == null || raw.isEmpty) return null;

  Uri? uri;
  try {
    uri = Uri.parse(raw);
  } catch (_) {
    uri = null;
  }

  // Absolute URL (possibly localhost from backend APP_URL) -> normalize host
  // for the Android emulator/device.
  if (uri != null &&
      uri.hasScheme &&
      (uri.scheme == 'http' || uri.scheme == 'https')) {
    final host = uri.host;
    if (host == 'localhost' || host == '127.0.0.1' || host == '::1') {
      final base = Uri.parse(apiBaseUrl);
      return uri
          .replace(scheme: base.scheme, host: base.host, port: base.port)
          .toString();
    }
    return raw;
  }

  // Bundled web assets copied into Flutter's asset bundle.
  if (raw.startsWith('/images/')) return raw.substring(1);

  if (raw.startsWith('/')) return '$apiBaseUrl$raw';
  if (raw.startsWith('api/')) return '$apiBaseUrl/$raw';
  return raw; // asset path
}

String? resolveRecipeImageSource({String? imageUrl, String? name}) {
  final remote = resolveApiImageUrl(imageUrl);
  if (remote != null) return remote;
  return recipeImageForName(name);
}

String? resolveCategoryImageSource({String? imageUrl, String? slug}) {
  final remote = resolveApiImageUrl(imageUrl);
  if (remote != null) return remote;
  return categoryImageFor(slug);
}

/// Admin-uploaded ingredient photo wins, then a bundled representative photo,
/// then null so callers can show a neutral placeholder.
String? resolveIngredientImageSource({String? imageUrl, String? name}) {
  final remote = resolveApiImageUrl(imageUrl);
  if (remote != null) return remote;
  return ingredientImageForName(name);
}

bool isNetworkImage(String? value) {
  if (value == null) return false;
  return value.startsWith('http://') || value.startsWith('https://');
}
