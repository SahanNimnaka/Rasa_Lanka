import 'json_value.dart';

/// Nutrition of an ingredient (per 100 g) or a recipe (per serving).
class Nutrition {
  final bool isPerServing;
  final double energyKcal;
  final double? protein;
  final double? fat;
  final double? saturatedFat;
  final double? carbohydrate;
  final double? fibre;
  final double? sodium;
  final double? potassium;
  final double? calcium;
  final double? iron;
  final double? vitaminC;
  final double? vitaminA;

  /// The food the values were measured on, e.g. "Brinjal, raw".
  final String? foodName;
  final String? source;
  final String? confidence;

  /// "Salt to taste" is left out, so the sodium value is a minimum.
  final bool saltNotCounted;

  const Nutrition({
    required this.isPerServing,
    required this.energyKcal,
    this.protein,
    this.fat,
    this.saturatedFat,
    this.carbohydrate,
    this.fibre,
    this.sodium,
    this.potassium,
    this.calcium,
    this.iron,
    this.vitaminC,
    this.vitaminA,
    this.foodName,
    this.source,
    this.confidence,
    this.saltNotCounted = false,
  });

  /// Null when the API has no nutrition for the item.
  static Nutrition? tryParse(dynamic json) {
    if (json is! Map) return null;
    final energy = toDoubleValue(json['energy_kcal']);
    if (energy == null) return null;
    return Nutrition(
      isPerServing: json['basis'] == 'per_serving',
      energyKcal: energy,
      protein: toDoubleValue(json['protein_g']),
      fat: toDoubleValue(json['fat_g']),
      saturatedFat: toDoubleValue(json['saturated_fat_g']),
      carbohydrate: toDoubleValue(json['carbohydrate_g']),
      fibre: toDoubleValue(json['fibre_g']),
      sodium: toDoubleValue(json['sodium_mg']),
      potassium: toDoubleValue(json['potassium_mg']),
      calcium: toDoubleValue(json['calcium_mg']),
      iron: toDoubleValue(json['iron_mg']),
      vitaminC: toDoubleValue(json['vitamin_c_mg']),
      vitaminA: toDoubleValue(json['vitamin_a_ug']),
      foodName: json['food_name']?.toString(),
      source: json['source']?.toString(),
      confidence: json['confidence']?.toString(),
      saltNotCounted: json['salt_not_counted'] == true,
    );
  }
}
