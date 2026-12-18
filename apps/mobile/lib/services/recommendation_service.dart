import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/api.dart';
import '../models/json_value.dart';
import '../models/recipe.dart';

class RecommendationService {
  Future<List<RecipeRecommendation>> fetch({int? desiredServings}) async {
    final query = <String, dynamic>{};
    if (desiredServings != null && desiredServings > 0) {
      query['desired_servings'] = desiredServings;
    }

    final response = await dio.post(
      '/api/v1/recommendations',
      data: query.isNotEmpty ? query : <String, dynamic>{},
      options: Options(headers: await authHeaders()),
    );

    final data = unwrapApiData(response.data);
    if (data is List) {
      return data
          .whereType<Map>()
          .map((e) => RecipeRecommendation.fromJson(e))
          .toList();
    }
    if (data is Map) {
      final items = data['data'];
      if (items is List) {
        return items
            .whereType<Map>()
            .map((e) => RecipeRecommendation.fromJson(e))
            .toList();
      }
      // Tolerate a keyed map of recommendations (non-sequential numeric keys).
      final values = data.values.whereType<Map>().toList();
      if (values.isNotEmpty &&
          values.every(
            (e) => e.containsKey('summary') || e.containsKey('match_percent'),
          )) {
        return values
            .map((e) => RecipeRecommendation.fromJson(e))
            .toList();
      }
    }
    return const [];
  }

  Future<List<RecipeRecommendation>> fetchForServings({
    required double adultEquivalents,
  }) {
    final rounded = adultEquivalents.round();
    return fetch(desiredServings: rounded >= 1 ? rounded : null);
  }
}

class RecipeRecommendation extends RecipeSummary {
  final int matchPercent;
  final int matchedCount;
  final int missingCount;
  final int ingredientCount;
  final List<Map<dynamic, dynamic>> matchedIngredients;
  final List<Map<dynamic, dynamic>> missingIngredients;

  const RecipeRecommendation({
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
    required this.matchPercent,
    required this.matchedCount,
    required this.missingCount,
    required this.ingredientCount,
    required this.matchedIngredients,
    required this.missingIngredients,
  });

  factory RecipeRecommendation.fromJson(Map json) {
    final summaryData = json['summary'] is Map
        ? json['summary'] as Map
        : const <dynamic, dynamic>{};
    final summaryText =
        summaryData['summary']?.toString() ??
        (json['summary'] is String ? json['summary'].toString() : '');
    final category = summaryData['category'];
    return RecipeRecommendation(
      id: toIntValue(json['id']) ?? toIntValue(summaryData['id']) ?? 0,
      name: json['name']?.toString() ?? summaryData['name']?.toString() ?? '',
      summary: summaryText,
      imageUrl:
          json['image_url']?.toString() ?? summaryData['image_url']?.toString(),
      servingsLabel:
          json['servings_label']?.toString() ??
          summaryData['servings_label']?.toString(),
      baseServings:
          json['base_servings']?.toString() ??
          summaryData['base_servings']?.toString(),
      yieldBasis:
          json['yield_basis']?.toString() ??
          summaryData['yield_basis']?.toString(),
      prepMinutes:
          toIntValue(summaryData['prep_minutes']) ??
          toIntValue(json['prep_minutes']),
      cookMinutes:
          toIntValue(summaryData['cook_minutes']) ??
          toIntValue(json['cook_minutes']),
      totalMinutes:
          toIntValue(summaryData['total_minutes']) ??
          toIntValue(json['total_minutes']),
      categoryName: category is Map ? category['name']?.toString() : null,
      categorySlug: category is Map ? category['slug']?.toString() : null,
      originLabel: summaryData['origin_label']?.toString(),
      matchPercent: toIntValue(json['match_percent']) ?? 0,
      matchedCount: toIntValue(json['matched_count']) ?? 0,
      missingCount: toIntValue(json['missing_count']) ?? 0,
      ingredientCount: toIntValue(json['ingredient_count']) ?? 0,
      matchedIngredients: _parseList(json['matched_ingredients']),
      missingIngredients: _parseList(json['missing_ingredients']),
    );
  }

  List<String> get missingNames => missingIngredients
      .map(
        (e) => e['ingredient_name']?.toString() ?? e['name']?.toString() ?? '',
      )
      .where((name) => name.isNotEmpty)
      .toList();

  List<String> get matchedNames => matchedIngredients
      .map(
        (e) => e['ingredient_name']?.toString() ?? e['name']?.toString() ?? '',
      )
      .where((name) => name.isNotEmpty)
      .toList();

  static List<Map<dynamic, dynamic>> _parseList(dynamic list) {
    if (list is! List) return const [];
    return list.whereType<Map>().cast<Map<dynamic, dynamic>>().toList();
  }
}

final recommendationServiceProvider = Provider(
  (ref) => RecommendationService(),
);
