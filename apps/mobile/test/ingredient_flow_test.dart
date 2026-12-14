import 'package:flutter_test/flutter_test.dart';
import 'dart:io';
import 'package:rasa_lanka/features/ingredients/ingredient_flow_provider.dart';
import 'package:rasa_lanka/models/ingredient.dart';
import 'package:rasa_lanka/models/ingredient_image.dart';
import 'package:rasa_lanka/models/recognition_result.dart';
import 'package:rasa_lanka/services/ingredient_service.dart';

class MockIngredientService extends IngredientService {
  IngredientImage? uploadedImage;
  RecognitionResult? recognitionResult;
  Exception? uploadError;
  Exception? recognizeError;

  @override
  Future<IngredientImage> uploadImage(
    File image, {
    void Function(int, int)? onProgress,
  }) async {
    if (uploadError != null) throw uploadError!;
    uploadedImage = const IngredientImage(
      id: 1,
      storageKey: 'ingredient_images/1/abc123',
      originalName: 'photo.jpg',
      mimeType: 'image/jpeg',
      fileSize: 12345,
      expiresAt: '2026-12-14T10:00:00Z',
      url: null,
    );
    return uploadedImage!;
  }

  @override
  Future<void> deleteImage(int imageId) async {}

  @override
  Future<RecognitionResult> recognizeImage(File image) async {
    if (recognizeError != null) throw recognizeError!;
    recognitionResult = RecognitionResult(
      status: 'unavailable',
      reason: 'Ingredient recognition is not enabled on this server.',
      suggestions: const [],
    );
    return recognitionResult!;
  }

  @override
  Future<List<Ingredient>> fetchIngredients({
    int page = 1,
    int perPage = 10,
    String? search,
  }) async {
    return [
      Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        description: 'Parippu',
        status: 'active',
      ),
      Ingredient(
        id: 2,
        canonicalName: 'Chicken',
        normalizedName: 'chicken',
        description: null,
        status: 'active',
      ),
    ];
  }
}

void main() {
  late MockIngredientService mockService;
  late IngredientFlowNotifier notifier;

  setUp(() {
    mockService = MockIngredientService();
    notifier = IngredientFlowNotifier(mockService);
  });

  group('IngredientFlowNotifier', () {
    test('initial state is empty', () {
      expect(notifier.state.image, isNull);
      expect(notifier.state.recognitionResult, isNull);
      expect(notifier.state.selectedIngredients, isEmpty);
      expect(notifier.state.isUploading, isFalse);
      expect(notifier.state.error, isNull);
      expect(notifier.state.hasSelection, isFalse);
    });

    test('setImage updates state', () {
      const image = IngredientImage(
        id: 1,
        storageKey: 'key',
        originalName: 'photo.jpg',
      );
      notifier.setImage(image);
      expect(notifier.state.image, image);
      expect(notifier.state.hasSelection, isFalse);
    });

    test('setUploading toggles flag', () {
      notifier.setUploading(true);
      expect(notifier.state.isUploading, isTrue);
      notifier.setUploading(false);
      expect(notifier.state.isUploading, isFalse);
    });

    test('setError and clearError', () {
      notifier.setError('Something went wrong');
      expect(notifier.state.error, 'Something went wrong');
      notifier.clearError();
      expect(notifier.state.error, isNull);
    });

    test('addIngredient adds to selection', () {
      final ing = Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        status: 'active',
      );
      notifier.addIngredient(ing);
      expect(notifier.state.selectedIngredients, hasLength(1));
      expect(notifier.state.selectedIngredients.first.ingredientId, 1);
      expect(
        notifier.state.selectedIngredients.first.ingredientName,
        'Red lentils',
      );
      expect(notifier.state.selectedIngredients.first.quantity, '1');
      expect(notifier.state.selectedIngredients.first.unit, 'piece');
      expect(notifier.state.selectedIngredients.first.source, 'catalogue');
      expect(notifier.state.hasSelection, isTrue);
    });

    test('addIngredient does not duplicate', () {
      final ing = Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        status: 'active',
      );
      notifier.addIngredient(ing);
      notifier.addIngredient(ing);
      expect(notifier.state.selectedIngredients, hasLength(1));
    });

    test('removeIngredient removes from selection', () {
      final ing1 = Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        status: 'active',
      );
      final ing2 = Ingredient(
        id: 2,
        canonicalName: 'Chicken',
        normalizedName: 'chicken',
        status: 'active',
      );
      notifier.addIngredient(ing1);
      notifier.addIngredient(ing2);
      expect(notifier.state.selectedIngredients, hasLength(2));
      notifier.removeIngredient(1);
      expect(notifier.state.selectedIngredients, hasLength(1));
      expect(notifier.state.selectedIngredients.first.ingredientId, 2);
    });

    test('updateQuantity changes quantity', () {
      final ing = Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        status: 'active',
      );
      notifier.addIngredient(ing);
      notifier.updateQuantity(1, '250');
      expect(notifier.state.selectedIngredients.first.quantity, '250');
    });

    test('updateUnit changes unit', () {
      final ing = Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        status: 'active',
      );
      notifier.addIngredient(ing);
      notifier.updateUnit(1, 'g');
      expect(notifier.state.selectedIngredients.first.unit, 'g');
    });

    test('addRecognitionSuggestion adds suggestion', () {
      const suggestion = RecognitionSuggestion(
        label: 'Chicken',
        modelLabel: 'chicken',
        confidence: 95.0,
        ingredientId: 2,
        uncertain: false,
      );
      notifier.addRecognitionSuggestion(suggestion);
      expect(notifier.state.selectedIngredients, hasLength(1));
      expect(notifier.state.selectedIngredients.first.ingredientId, 2);
      expect(notifier.state.selectedIngredients.first.source, 'recognition');
    });

    test('addRecognitionSuggestion skips null ingredientId', () {
      const suggestion = RecognitionSuggestion(
        label: 'Unknown spice',
        modelLabel: 'unknown',
        confidence: null,
        ingredientId: null,
        uncertain: true,
      );
      notifier.addRecognitionSuggestion(suggestion);
      expect(notifier.state.selectedIngredients, isEmpty);
    });

    test('clearFlow resets state', () {
      final ing = Ingredient(
        id: 1,
        canonicalName: 'Red lentils',
        normalizedName: 'red lentils',
        status: 'active',
      );
      notifier.addIngredient(ing);
      notifier.setError('Some error');
      notifier.clearFlow();
      expect(notifier.state.selectedIngredients, isEmpty);
      expect(notifier.state.error, isNull);
      expect(notifier.state.image, isNull);
    });

    test('uploadImage sets uploading then image', () async {
      await notifier.uploadImage('/fake/path/photo.jpg');
      expect(notifier.state.isUploading, isFalse);
      expect(notifier.state.image, isNotNull);
      expect(notifier.state.image!.id, 1);
      expect(mockService.uploadedImage, isNotNull);
    });

    test('uploadImage sets error on failure', () async {
      mockService.uploadError = Exception('Upload failed');
      try {
        await notifier.uploadImage('/fake/path/photo.jpg');
        fail('Expected exception');
      } catch (_) {}
      expect(notifier.state.isUploading, isFalse);
      expect(notifier.state.error, isNotNull);
    });

    test('recognizeImage sets unavailable result', () async {
      await notifier.recognizeImage('/fake/path/photo.jpg');
      expect(notifier.state.isUploading, isFalse);
      expect(notifier.state.recognitionResult, isNotNull);
      expect(notifier.state.recognitionResult!.status, 'unavailable');
      expect(notifier.state.recognitionResult!.isUnavailable, isTrue);
      expect(notifier.state.recognitionResult!.isAvailable, isFalse);
    });
  });
}
