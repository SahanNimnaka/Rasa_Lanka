import 'json_value.dart';
import 'nutrition.dart';

class RecipeIngredient {
  final int id;
  final int order;
  final String name;
  final int? ingredientId;
  final String? ingredientName;
  final String? ingredientImageUrl;
  final String? ingredientDescription;

  /// Per 100 g.
  final Nutrition? ingredientNutrition;
  final String? preparationNote;
  final String? requiredLabel;
  final String? originalQuantityText;
  final String? originalUnitText;
  final Map<dynamic, dynamic>? quantity;

  const RecipeIngredient({
    required this.id,
    required this.order,
    required this.name,
    this.ingredientId,
    this.ingredientName,
    this.ingredientImageUrl,
    this.ingredientDescription,
    this.ingredientNutrition,
    this.preparationNote,
    this.requiredLabel,
    this.originalQuantityText,
    this.originalUnitText,
    this.quantity,
  });

  factory RecipeIngredient.fromJson(Map json) {
    final ingredient = json['ingredient'];
    return RecipeIngredient(
      id: (json['id'] as num?)?.toInt() ?? 0,
      order: (json['order'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      ingredientId: ingredient is Map ? toIntValue(ingredient['id']) : null,
      ingredientName: ingredient is Map ? ingredient['name']?.toString() : null,
      ingredientImageUrl: ingredient is Map
          ? ingredient['image_url']?.toString()
          : null,
      ingredientDescription: ingredient is Map
          ? ingredient['description']?.toString()
          : null,
      ingredientNutrition: ingredient is Map
          ? Nutrition.tryParse(ingredient['nutrition'])
          : null,
      preparationNote: json['preparation_note']?.toString(),
      requiredLabel: json['required_label']?.toString(),
      originalQuantityText: json['original_quantity_text']?.toString(),
      originalUnitText: json['original_unit_text']?.toString(),
      quantity: json['quantity'] is Map ? json['quantity'] as Map : null,
    );
  }

  bool get isScalable {
    if (quantity == null) return false;
    final kind = quantity!['kind']?.toString();
    final value = quantity!['value'];
    if (kind == null || value == null) return false;
    return kind == 'exact' || kind == 'range' || kind == 'approx';
  }

  double? get baseQuantityValue {
    if (quantity == null) return null;
    return toDoubleValue(quantity!['value']);
  }

  double? get baseQuantityUpperBound {
    if (quantity == null) return null;
    return toDoubleValue(quantity!['upper_bound']);
  }

  String? get unitLabel {
    final unit = quantity?['unit'];
    if (unit is Map) {
      final symbol = unit['symbol']?.toString();
      if (symbol != null && symbol.isNotEmpty) return symbol;
      final label = unit['label']?.toString();
      if (label != null && label.isNotEmpty) return label;
      final code = unit['code']?.toString();
      if (code != null && code.isNotEmpty) return code;
    } else if (unit is String && unit.isNotEmpty) {
      return unit;
    }
    final original = originalUnitText?.trim();
    return original == null || original.isEmpty ? null : original;
  }

  Map<String, dynamic>? scaleQuantity({
    required double adultEquivalents,
    required double baseServings,
  }) {
    if (!isScalable || baseServings <= 0) return null;

    final ratio = adultEquivalents / baseServings;
    final value = baseQuantityValue;
    final upper = baseQuantityUpperBound;

    return {
      'original_quantity_text': originalQuantityText,
      'original_unit_text': originalUnitText,
      'unit': quantity!['unit'],
      'scaled_value': value != null ? value * ratio : null,
      'scaled_upper_bound': upper != null ? upper * ratio : null,
      'scaling_ratio': ratio,
      'is_scaled': true,
    };
  }
}

class RecipeInstruction {
  final int id;
  final int step;
  final String text;

  const RecipeInstruction({
    required this.id,
    required this.step,
    required this.text,
  });

  factory RecipeInstruction.fromJson(Map json) {
    return RecipeInstruction(
      id: (json['id'] as num?)?.toInt() ?? 0,
      step: (json['step'] as num?)?.toInt() ?? 0,
      text: json['text']?.toString() ?? '',
    );
  }
}

class RecipeSummary {
  final int id;
  final String name;
  final String summary;
  final String? imageUrl;
  final String? servingsLabel;
  final String? baseServings;
  final String? yieldBasis;
  final int? prepMinutes;
  final int? cookMinutes;
  final int? totalMinutes;
  final String? categoryName;
  final String? categorySlug;
  final String? originLabel;

  /// When the customer saved or last viewed this recipe (ISO 8601). Only the
  /// saved-recipes and history endpoints send it.
  final String? activityAt;

  const RecipeSummary({
    required this.id,
    required this.name,
    required this.summary,
    this.imageUrl,
    this.servingsLabel,
    this.baseServings,
    this.yieldBasis,
    this.prepMinutes,
    this.cookMinutes,
    this.totalMinutes,
    this.categoryName,
    this.categorySlug,
    this.originLabel,
    this.activityAt,
  });

  factory RecipeSummary.fromJson(Map json) {
    final category = json['category'];
    return RecipeSummary(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      summary: json['summary']?.toString() ?? '',
      imageUrl: json['image_url']?.toString(),
      servingsLabel: json['servings_label']?.toString(),
      baseServings: json['base_servings']?.toString(),
      yieldBasis: json['yield_basis']?.toString(),
      prepMinutes: (json['prep_minutes'] as num?)?.toInt(),
      cookMinutes: (json['cook_minutes'] as num?)?.toInt(),
      totalMinutes: (json['total_minutes'] as num?)?.toInt(),
      categoryName: category is Map ? category['name']?.toString() : null,
      categorySlug: category is Map ? category['slug']?.toString() : null,
      originLabel: json['origin_label']?.toString(),
      activityAt: (json['saved_at'] ?? json['viewed_at'])?.toString(),
    );
  }

  String? get metaLabel {
    if (categoryName != null && categoryName!.isNotEmpty) return categoryName;
    if (originLabel != null && originLabel!.isNotEmpty) return originLabel;
    return null;
  }

  String? get timeLabel {
    final parts = <String>[];
    if (totalMinutes != null) {
      parts.add('$totalMinutes min total');
    } else {
      if (prepMinutes != null) parts.add('$prepMinutes min prep');
      if (cookMinutes != null) parts.add('$cookMinutes min cook');
    }
    return parts.isEmpty ? null : parts.join(' · ');
  }
}

class RecipeMedia {
  final int id;
  final String mediaType;
  final String? url;
  final String? externalUrl;
  final String? mimeType;
  final String? title;
  final String? description;
  final int? sortOrder;

  const RecipeMedia({
    required this.id,
    required this.mediaType,
    this.url,
    this.externalUrl,
    this.mimeType,
    this.title,
    this.description,
    this.sortOrder,
  });

  factory RecipeMedia.fromJson(Map json) {
    return RecipeMedia(
      id: toIntValue(json['id']) ?? 0,
      mediaType: json['media_type']?.toString() ?? '',
      url: json['url']?.toString(),
      externalUrl: json['external_url']?.toString(),
      mimeType: json['mime_type']?.toString(),
      title: json['title']?.toString(),
      description: json['description']?.toString(),
      sortOrder: toIntValue(json['sort_order']),
    );
  }

  String? get playUrl {
    final external = externalUrl?.trim();
    if (external != null && external.isNotEmpty) return external;
    final stored = url?.trim();
    if (stored != null && stored.isNotEmpty) return stored;
    return null;
  }

  bool get isVideo => mediaType.toLowerCase() == 'video';

  bool get isDirectVideoFile {
    final target = playUrl?.toLowerCase() ?? '';
    final path = target.split('?').first;
    return path.endsWith('.mp4') ||
        path.endsWith('.mov') ||
        path.endsWith('.webm') ||
        path.endsWith('.m4v');
  }
}

class RecipeImageItem {
  final String url;
  final String? title;
  final String? altText;

  const RecipeImageItem({required this.url, this.title, this.altText});

  factory RecipeImageItem.fromJson(Map json) {
    return RecipeImageItem(
      url: json['url']?.toString() ?? '',
      title: json['title']?.toString(),
      altText: json['alt_text']?.toString(),
    );
  }
}

class RecipeSource {
  final String title;
  final String url;

  const RecipeSource({required this.title, required this.url});

  factory RecipeSource.fromJson(Map json) {
    return RecipeSource(
      title: json['title']?.toString() ?? '',
      url: json['url']?.toString() ?? '',
    );
  }
}

class RecipeDetail extends RecipeSummary {
  /// Per serving.
  final Nutrition? nutrition;
  final List<RecipeIngredient> ingredients;
  final List<RecipeInstruction> instructions;
  final List<RecipeImageItem> imageItems;
  final List<RecipeSource> sourceItems;
  final List<RecipeMedia> media;

  const RecipeDetail({
    required super.id,
    required super.name,
    required super.summary,
    super.imageUrl,
    super.servingsLabel,
    super.baseServings,
    super.yieldBasis,
    super.prepMinutes,
    super.cookMinutes,
    super.totalMinutes,
    super.categoryName,
    super.categorySlug,
    super.originLabel,
    this.nutrition,
    required this.ingredients,
    required this.instructions,
    this.imageItems = const <RecipeImageItem>[],
    this.sourceItems = const <RecipeSource>[],
    this.media = const <RecipeMedia>[],
  });

  List<dynamic>? get images => imageItems
      .map((e) => <String, dynamic>{'url': e.url, 'title': e.title})
      .toList();

  List<dynamic>? get sources => sourceItems
      .map((e) => <String, dynamic>{'title': e.title, 'url': e.url})
      .toList();

  factory RecipeDetail.fromJson(Map json) {
    final summary = RecipeSummary.fromJson(json);
    return RecipeDetail(
      id: summary.id,
      name: summary.name,
      summary: summary.summary,
      imageUrl: summary.imageUrl,
      servingsLabel: summary.servingsLabel,
      baseServings: summary.baseServings,
      yieldBasis: summary.yieldBasis,
      prepMinutes: summary.prepMinutes,
      cookMinutes: summary.cookMinutes,
      totalMinutes: summary.totalMinutes,
      categoryName: summary.categoryName,
      categorySlug: summary.categorySlug,
      originLabel: summary.originLabel,
      nutrition: Nutrition.tryParse(json['nutrition']),
      ingredients: _parseIngredients(json['ingredients']),
      instructions: _parseInstructions(json['instructions']),
      imageItems: _parseImages(json['images']),
      sourceItems: _parseSources(json['sources']),
      media: _parseMedia(json['media']),
    );
  }

  static List<RecipeIngredient> _parseIngredients(dynamic list) {
    if (list is! List) return const [];
    return list
        .whereType<Map>()
        .map((e) => RecipeIngredient.fromJson(e))
        .toList();
  }

  static List<RecipeInstruction> _parseInstructions(dynamic list) {
    if (list is! List) return const [];
    return list
        .whereType<Map>()
        .map((e) => RecipeInstruction.fromJson(e))
        .toList();
  }

  static List<RecipeImageItem> _parseImages(dynamic list) {
    if (list is! List) return const [];
    return list
        .whereType<Map>()
        .map((e) => RecipeImageItem.fromJson(e))
        .where((e) => e.url.isNotEmpty)
        .toList();
  }

  static List<RecipeSource> _parseSources(dynamic list) {
    if (list is! List) return const [];
    return list
        .whereType<Map>()
        .map((e) => RecipeSource.fromJson(e))
        .where((e) => e.url.isNotEmpty)
        .toList();
  }

  static List<RecipeMedia> _parseMedia(dynamic list) {
    if (list is! List) return const [];
    final parsed = list
        .whereType<Map>()
        .map((e) => RecipeMedia.fromJson(e))
        .where((e) => e.playUrl != null)
        .toList();
    parsed.sort((a, b) => (a.sortOrder ?? 0).compareTo(b.sortOrder ?? 0));
    return parsed;
  }
}
