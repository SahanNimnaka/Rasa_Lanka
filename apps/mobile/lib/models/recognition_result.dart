import 'json_value.dart';

class RecognitionSuggestion {
  final String label;
  final String? modelLabel;
  final double? confidence; // 0-100 percent
  final int? ingredientId;
  final bool uncertain;

  const RecognitionSuggestion({
    required this.label,
    this.modelLabel,
    this.confidence,
    this.ingredientId,
    required this.uncertain,
  });

  factory RecognitionSuggestion.fromJson(Map json) {
    return RecognitionSuggestion(
      label: json['label']?.toString() ?? '',
      modelLabel: json['model_label']?.toString(),
      confidence: toDoubleValue(json['confidence']),
      ingredientId: toIntValue(json['ingredient_id']),
      uncertain: json['uncertain'] == true,
    );
  }
}

class RecognitionResult {
  final String status; // 'completed' | 'unavailable'
  final String? reason;
  final String? provider;
  final List<RecognitionSuggestion> suggestions;
  final int? inferenceMs;

  const RecognitionResult({
    required this.status,
    this.reason,
    this.provider,
    required this.suggestions,
    this.inferenceMs,
  });

  factory RecognitionResult.fromJson(Map json) {
    return RecognitionResult(
      status: json['status']?.toString() ?? 'unavailable',
      reason: json['reason']?.toString(),
      provider: json['provider']?.toString(),
      suggestions: _parseSuggestions(json['suggestions']),
      inferenceMs: (json['inference_ms'] as num?)?.toInt(),
    );
  }

  static List<RecognitionSuggestion> _parseSuggestions(dynamic list) {
    if (list is! List) return const [];
    return list
        .whereType<Map>()
        .map((e) => RecognitionSuggestion.fromJson(e))
        .toList();
  }

  bool get isAvailable => status == 'completed';
  bool get isUnavailable => status == 'unavailable';
}
