import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/api.dart';
import '../models/recipe.dart';

/// Recipe recommendation service.
///
/// Calls POST /api/v1/recommendations to get recipes matched against the
/// customer's pantry entries.
class RecommendationService {
  /// Fetches recipe recommendations via POST /api/v1/recommendations.
  ///
  /// [desiredServings] is the total adult equivalents from the serving-size
  /// screen. When provided, recipes with matching base servings are boosted.
  Future<List<RecipeRecommendation>> fetch({
    int? desiredServings,
  }) async {
    final query = <String, dynamic>{};
    if (desiredServings != null && desiredServings > 0) {
      query['desired_servings'] = desiredServings;
    }

    final response = await dio.post(
      '/api/v1/recommendations',
      data: query.isNotEmpty ? query : null,
      options: Options(headers: await authHeaders()),
    );

    final data = unwrapApiData(response.data);
    if (data is List) {
      return data.whereType<Map>().map((e) => RecipeRecommendation.fromJson(e)).toList();
    }
    if (data is Map) {
      final items = data['data'];
      if (items is List) {
        return items.whereType<Map>().map((e) => RecipeRecommendation.fromJson(e)).toList();
      }
    }
    return const [];
  }
}

/// A recipe recommendation result with match metadata.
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
    required this.matchPercent,
    required this.matchedCount,
    required this.missingCount,
    required this.ingredientCount,
    required this.matchedIngredients,
    required this.missingIngredients,
  });

  factory RecipeRecommendation.fromJson(Map json) {
    final summary = json['summary'] as Map? ?? {};
    return RecipeRecommendation(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      summary: json['summary']?.toString() ?? '',
      imageUrl: summary['image_url']?.toString(),
      servingsLabel: summary['servings_label']?.toString(),
      baseServings: summary['base_servings']?.toString(),
      yieldBasis: summary['yield_basis']?.toString(),
      prepMinutes: (summary['prep_minutes'] as num?)?.toInt(),
      cookMinutes: (summary['cook_minutes'] as num?)?.toInt(),
      totalMinutes: (summary['total_minutes'] as num?)?.toInt(),
      matchPercent: (json['match_percent'] as num?)?.toInt() ?? 0,
      matchedCount: (json['matched_count'] as num?)?.toInt() ?? 0,
      missingCount: (json['missing_count'] as num?)?.toInt() ?? 0,
      ingredientCount: (json['ingredient_count'] as num?)?.toInt() ?? 0,
      matchedIngredients: _parseList(json['matched_ingredients']),
      missingIngredients: _parseList(json['missing_ingredients']),
    );
  }

  static List<Map<dynamic, dynamic>> _parseList(dynamic list) {
    if (list is! List) return const [];
    return list.whereType<Map>().cast<Map<dynamic, dynamic>>().toList();
  }
}

final recommendationServiceProvider = Provider((ref) => RecommendationService());
