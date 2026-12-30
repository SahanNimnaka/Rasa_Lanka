import 'dart:io';

import 'package:dio/dio.dart';
import '../core/api.dart';
import '../core/errors.dart';
import '../models/ingredient.dart';
import '../models/ingredient_image.dart';
import '../models/recognition_result.dart';

/// Service for ingredient identification: image upload, recognition, and
/// catalogue lookup. All endpoints call the actual Laravel API.
class IngredientService {
  /// Archives an image when possible without blocking recognition. The AI
  /// endpoint is public, while this temporary archive requires auth and
  /// storage; either may be unavailable independently.
  Future<IngredientImage?> tryUploadImage(
    File image, {
    void Function(int, int)? onProgress,
  }) async {
    try {
      return await uploadImage(image, onProgress: onProgress);
    } on DioException {
      return null;
    }
  }

  /// Uploads an ingredient image to POST /api/v1/me/ingredient-images.
  ///
  /// Requires a bearer token (authenticated customer). Returns the uploaded
  /// image record. Emits upload progress via [onProgress] when provided.
  Future<IngredientImage> uploadImage(
    File image, {
    void Function(int, int)? onProgress,
  }) async {
    final formData = FormData.fromMap({
      'image': await MultipartFile.fromFile(
        image.path,
        filename: assetFileName(image.path) ?? 'ingredient.jpg',
      ),
    });

    final response = await dio.post(
      '/api/v1/me/ingredient-images',
      data: formData,
      options: Options(
        headers: await authHeaders(),
        contentType: 'multipart/form-data',
      ),
      onSendProgress: onProgress,
    );

    final data = unwrapApiData(response.data);
    if (data is Map) {
      return IngredientImage.fromJson(data);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Unexpected image upload response',
    );
  }

  /// Deletes an uploaded ingredient image via DELETE
  /// /api/v1/me/ingredient-images/{imageId}. Owner-bound.
  Future<void> deleteImage(int imageId) async {
    await dio.delete(
      '/api/v1/me/ingredient-images/$imageId',
      options: Options(headers: await authHeaders()),
    );
  }

  /// Recognises ingredients from a photo via POST /api/v1/ingredient-recognition.
  ///
  /// Public endpoint (no auth required). When recognition is disabled on the
  /// server, returns [RecognitionResult] with status 'unavailable'.
  Future<RecognitionResult> recognizeImage(File image) async {
    final formData = FormData.fromMap({
      'image': await MultipartFile.fromFile(
        image.path,
        filename: assetFileName(image.path) ?? 'ingredient.jpg',
      ),
    });

    final response = await dio.post(
      '/api/v1/ingredient-recognition',
      data: formData,
      options: Options(
        contentType: 'multipart/form-data',
        sendTimeout: const Duration(seconds: 90),
        receiveTimeout: const Duration(seconds: 90),
      ),
    );

    final data = unwrapApiData(response.data);
    if (data is Map) {
      return RecognitionResult.fromJson(data);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Unexpected recognition response',
    );
  }

  /// Fetches paginated catalogue ingredients from GET /api/v1/ingredients.
  Future<List<Ingredient>> fetchIngredients({
    int page = 1,
    int perPage = 10,
    String? search,
  }) async {
    final query = <String, dynamic>{'page': page, 'per_page': perPage};
    if (search != null && search.isNotEmpty) query['search'] = search;

    final response = await dio.get(
      '/api/v1/ingredients',
      queryParameters: query,
      options: Options(headers: await authHeaders()),
    );

    final data = unwrapApiData(response.data);
    if (data is List) {
      return data.whereType<Map>().map((e) => Ingredient.fromJson(e)).toList();
    }
    if (data is Map && data['data'] is List) {
      return (data['data'] as List)
          .whereType<Map>()
          .map((e) => Ingredient.fromJson(e))
          .toList();
    }
    return const [];
  }
}
