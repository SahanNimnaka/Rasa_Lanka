class RecipeIngredient {
  final int id;
  final int order;
  final String name;
  final int? ingredientId;
  final String? ingredientName;
  final String? originalQuantityText;
  final String? originalUnitText;
  final Map<dynamic, dynamic>? quantity;

  const RecipeIngredient({
    required this.id,
    required this.order,
    required this.name,
    this.ingredientId,
    this.ingredientName,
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
      ingredientId: (ingredient?['id'] as num?)?.toInt(),
      ingredientName: ingredient?['name']?.toString(),
      originalQuantityText: json['original_quantity_text']?.toString(),
      originalUnitText: json['original_unit_text']?.toString(),
      quantity: json['quantity'] is Map ? json['quantity'] as Map : null,
    );
  }
}

class RecipeInstruction {
  final int id;
  final int step;
  final String text;

  const RecipeInstruction({required this.id, required this.step, required this.text});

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
  });

  factory RecipeSummary.fromJson(Map json) {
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
    );
  }
}

class RecipeDetail extends RecipeSummary {
  final List<RecipeIngredient> ingredients;
  final List<RecipeInstruction> instructions;
  final List? images;
  final List? sources;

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
    required this.ingredients,
    required this.instructions,
    this.images,
    this.sources,
  });

  factory RecipeDetail.fromJson(Map json) {
    return RecipeDetail(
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
      ingredients: _parseIngredients(json['ingredients']),
      instructions: _parseInstructions(json['instructions']),
      images: json['images'] is List ? json['images'] as List : null,
      sources: json['sources'] is List ? json['sources'] as List : null,
    );
  }

  static List<RecipeIngredient> _parseIngredients(dynamic list) {
    if (list is! List) return const [];
    return list.whereType<Map>().map((e) => RecipeIngredient.fromJson(e)).toList();
  }

  static List<RecipeInstruction> _parseInstructions(dynamic list) {
    if (list is! List) return const [];
    return list.whereType<Map>().map((e) => RecipeInstruction.fromJson(e)).toList();
  }
}
