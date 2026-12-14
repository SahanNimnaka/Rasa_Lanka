import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
// ignore: implementation_imports
import 'package:flutter_riverpod/src/providers/legacy/change_notifier_provider.dart';
import '../../core/errors.dart';
import '../../models/ingredient.dart';
import '../../models/ingredient_image.dart';
import '../../models/recognition_result.dart';
import '../../models/selected_ingredient.dart';
import '../../services/ingredient_service.dart';

/// State for the ingredient identification flow.
///
/// Mirrors the React CookingFlowContext (sessionStorage) but kept in Riverpod
/// memory for the Flutter client. Holds the uploaded photo, recognised
/// suggestions, and the customer's selected ingredients with quantities.
class IngredientFlowState {
  final IngredientImage? image;
  final RecognitionResult? recognitionResult;
  final List<SelectedIngredient> selectedIngredients;
  final bool isUploading;
  final String? error;

  const IngredientFlowState({
    this.image,
    this.recognitionResult,
    this.selectedIngredients = const [],
    this.isUploading = false,
    this.error,
  });

  IngredientFlowState copyWith({
    IngredientImage? image,
    RecognitionResult? recognitionResult,
    List<SelectedIngredient>? selectedIngredients,
    bool? isUploading,
    String? error,
    bool clearError = false,
  }) {
    return IngredientFlowState(
      image: image ?? this.image,
      recognitionResult: recognitionResult ?? this.recognitionResult,
      selectedIngredients: selectedIngredients ?? this.selectedIngredients,
      isUploading: isUploading ?? this.isUploading,
      error: clearError ? null : (error ?? this.error),
    );
  }

  bool get hasSelection => selectedIngredients.isNotEmpty;
}

class IngredientFlowNotifier extends ChangeNotifier {
  final IngredientService _service;

  IngredientFlowState _state = const IngredientFlowState();

  IngredientFlowNotifier(this._service);

  IngredientFlowState get state => _state;

  void setImage(IngredientImage image) {
    _state = _state.copyWith(image: image, error: null);
    notifyListeners();
  }

  void setUploading(bool uploading) {
    _state = _state.copyWith(isUploading: uploading);
    notifyListeners();
  }

  void setError(String error) {
    _state = _state.copyWith(error: error, isUploading: false);
    notifyListeners();
  }

  void clearError() {
    _state = _state.copyWith(clearError: true);
    notifyListeners();
  }

  Future<void> uploadImage(String filePath) async {
    final file = File(filePath);
    setUploading(true);
    try {
      final image = await _service.uploadImage(file);
      _state = _state.copyWith(image: image, isUploading: false, error: null);
      notifyListeners();
    } catch (e) {
      _state = _state.copyWith(isUploading: false);
      notifyListeners();
      if (e is ApiException) {
        setError(e.message);
      } else {
        setError(e.toString());
      }
      rethrow;
    }
  }

  Future<void> recognizeImage(String filePath) async {
    final file = File(filePath);
    setUploading(true);
    try {
      final result = await _service.recognizeImage(file);
      _state = _state.copyWith(recognitionResult: result, isUploading: false, error: null);
      notifyListeners();
    } catch (e) {
      _state = _state.copyWith(isUploading: false);
      notifyListeners();
      if (e is ApiException) {
        setError(e.message);
      } else {
        setError(e.toString());
      }
      rethrow;
    }
  }

  void addIngredient(Ingredient ingredient, {String source = 'catalogue'}) {
    final existing = _state.selectedIngredients.indexWhere(
      (i) => i.ingredientId == ingredient.id,
    );
    if (existing >= 0) return;

    _state = _state.copyWith(
      selectedIngredients: [
        ..._state.selectedIngredients,
        defaultSelectedIngredient(
          ingredientId: ingredient.id,
          ingredientName: ingredient.canonicalName,
        ).copyWith(source: source),
      ],
    );
    notifyListeners();
  }

  void addRecognitionSuggestion(RecognitionSuggestion suggestion) {
    if (suggestion.ingredientId == null) return;
    final existing = _state.selectedIngredients.indexWhere(
      (i) => i.ingredientId == suggestion.ingredientId,
    );
    if (existing >= 0) return;

    _state = _state.copyWith(
      selectedIngredients: [
        ..._state.selectedIngredients,
        SelectedIngredient(
          ingredientId: suggestion.ingredientId!,
          ingredientName: suggestion.label,
          quantity: kDefaultQuantity,
          unit: kDefaultUnit,
          source: 'recognition',
        ),
      ],
    );
    notifyListeners();
  }

  void removeIngredient(int ingredientId) {
    _state = _state.copyWith(
      selectedIngredients: _state.selectedIngredients
          .where((i) => i.ingredientId != ingredientId)
          .toList(),
    );
    notifyListeners();
  }

  void updateQuantity(int ingredientId, String quantity) {
    _state = _state.copyWith(
      selectedIngredients: _state.selectedIngredients
          .map((i) => i.ingredientId == ingredientId ? i.copyWith(quantity: quantity) : i)
          .toList(),
    );
    notifyListeners();
  }

  void updateUnit(int ingredientId, String unit) {
    _state = _state.copyWith(
      selectedIngredients: _state.selectedIngredients
          .map((i) => i.ingredientId == ingredientId ? i.copyWith(unit: unit) : i)
          .toList(),
    );
    notifyListeners();
  }

  void clearFlow() {
    _state = const IngredientFlowState();
    notifyListeners();
  }
}

final ingredientServiceProvider = Provider((ref) => IngredientService());

final ingredientFlowProvider =
    ChangeNotifierProvider((ref) {
  return IngredientFlowNotifier(ref.read(ingredientServiceProvider));
});
