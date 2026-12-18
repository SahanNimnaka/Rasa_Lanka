import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/api.dart';
import '../core/errors.dart';

/// Pantry (customer ingredient stock) service.
///
/// Persists selected ingredients so the recommendation endpoint can match
/// recipes against what the customer already has.
class PantryService {
  /// Lists the customer's pantry entries via GET /api/v1/me/ingredients.
  Future<List<PantryEntry>> list({int page = 1}) async {
    final response = await dio.get(
      '/api/v1/me/ingredients',
      queryParameters: {'page': page},
      options: Options(headers: await authHeaders()),
    );
    final data = unwrapApiData(response.data);
    if (data is List) {
      return data.whereType<Map>().map((e) => PantryEntry.fromJson(e)).toList();
    }
    if (data is Map && data['data'] is List) {
      return (data['data'] as List)
          .whereType<Map>()
          .map((e) => PantryEntry.fromJson(e))
          .toList();
    }
    return const [];
  }

  /// Creates or updates a pantry entry via POST /api/v1/me/ingredients.
  Future<PantryEntry> save({
    required int ingredientId,
    required String quantity,
    required String unit,
  }) async {
    final response = await dio.post(
      '/api/v1/me/ingredients',
      data: {'ingredient_id': ingredientId, 'quantity': quantity, 'unit': unit},
      options: Options(headers: await authHeaders()),
    );
    final data = unwrapApiData(response.data);
    if (data is Map) {
      return PantryEntry.fromJson(data);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Unexpected pantry save response',
    );
  }

  /// Removes a pantry entry via DELETE /api/v1/me/ingredients/{entryId}.
  Future<void> remove(int entryId) async {
    await dio.delete(
      '/api/v1/me/ingredients/$entryId',
      options: Options(headers: await authHeaders()),
    );
  }

  /// Updates a pantry entry via PATCH /api/v1/me/ingredients/{entryId}.
  Future<PantryEntry> update({
    required int entryId,
    String? quantity,
    String? unit,
  }) async {
    final data = <String, dynamic>{};
    if (quantity != null) data['quantity'] = quantity;
    if (unit != null) data['unit'] = unit;

    final response = await dio.patch(
      '/api/v1/me/ingredients/$entryId',
      data: data,
      options: Options(headers: await authHeaders()),
    );
    final responseData = unwrapApiData(response.data);
    if (responseData is Map) {
      return PantryEntry.fromJson(responseData);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Unexpected pantry update response',
    );
  }
}

/// A customer pantry entry.
class PantryEntry {
  final int id;
  final int ingredientId;
  final String ingredientName;
  final String quantity;
  final String unit;

  const PantryEntry({
    required this.id,
    required this.ingredientId,
    required this.ingredientName,
    required this.quantity,
    required this.unit,
  });

  /// Quantity without server decimal padding, e.g. "500" not "500.0000".
  String get quantityLabel {
    final value = double.tryParse(quantity);
    if (value == null) return quantity;
    if (value == value.roundToDouble()) return value.toInt().toString();
    var text = value.toStringAsFixed(4);
    while (text.endsWith('0')) {
      text = text.substring(0, text.length - 1);
    }
    if (text.endsWith('.')) text = text.substring(0, text.length - 1);
    return text;
  }

  factory PantryEntry.fromJson(Map json) {
    final ingredient = json['ingredient'];
    final fallbackId = (json['ingredient_id'] as num?)?.toInt();
    return PantryEntry(
      id: (json['id'] as num?)?.toInt() ?? 0,
      ingredientId: (ingredient?['id'] as num?)?.toInt() ?? fallbackId ?? 0,
      ingredientName:
          ingredient?['canonical_name']?.toString() ??
          ingredient?['name']?.toString() ??
          '',
      quantity: json['quantity']?.toString() ?? '',
      unit: json['unit']?.toString() ?? '',
    );
  }
}

final pantryServiceProvider = Provider((ref) => PantryService());
