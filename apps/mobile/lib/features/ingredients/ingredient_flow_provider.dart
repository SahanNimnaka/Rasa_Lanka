import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
// ignore: implementation_imports
import 'package:flutter_riverpod/src/providers/legacy/change_notifier_provider.dart';
import '../../core/errors.dart';
import '../../core/serving.dart';
import '../../models/ingredient.dart';
import '../../models/ingredient_image.dart';
import '../../models/recognition_result.dart';
import '../../models/selected_ingredient.dart';
import '../../services/ingredient_service.dart';

/// State for the ingredient identification flow.
///
/// Mirrors the React CookingFlowContext (sessionStorage) but kept in Riverpod
/// memory for the Flutter client. Holds the uploaded photo, recognised
/// suggestions, and the customer's selected ingredients with quantities,
/// plus serving-size participant counts for recipe quantity scaling.
class IngredientFlowState {
  final IngredientImage? image;
  final String? localImagePath;
  final RecognitionResult? recognitionResult;
  final List<SelectedIngredient> selectedIngredients;
  final bool isUploading;
  final String? error;
  final int smallKids;
  final int kids;
  final int adults;
  final int elderly;

  const IngredientFlowState({
    this.image,
    this.localImagePath,
    this.recognitionResult,
    this.selectedIngredients = const [],
    this.isUploading = false,
    this.error,
    this.smallKids = 0,
    this.kids = 0,
    this.adults = 0,
    this.elderly = 0,
  });

  IngredientFlowState copyWith({
    IngredientImage? image,
    String? localImagePath,
    bool clearLocalImagePath = false,
    RecognitionResult? recognitionResult,
    List<SelectedIngredient>? selectedIngredients,
    bool? isUploading,
    String? error,
    bool clearError = false,
    int? smallKids,
    int? kids,
    int? adults,
    int? elderly,
  }) {
    return IngredientFlowState(
      image: image ?? this.image,
      localImagePath: clearLocalImagePath
          ? null
          : (localImagePath ?? this.localImagePath),
      recognitionResult: recognitionResult ?? this.recognitionResult,
      selectedIngredients: selectedIngredients ?? this.selectedIngredients,
      isUploading: isUploading ?? this.isUploading,
      error: clearError ? null : (error ?? this.error),
      smallKids: smallKids ?? this.smallKids,
      kids: kids ?? this.kids,
      adults: adults ?? this.adults,
      elderly: elderly ?? this.elderly,
    );
  }

  bool get hasSelection => selectedIngredients.isNotEmpty;

  double get adultEquivalents => AgeGroup.adultEquivalents(
    smallKids: smallKids,
    kids: kids,
    adults: adults,
    elderly: elderly,
  );

  int get participantTotal => smallKids + kids + adults + elderly;

  bool get hasParticipants => participantTotal > 0;
}

class IngredientFlowNotifier extends ChangeNotifier {
  final IngredientService _service;

  IngredientFlowState _state = const IngredientFlowState();

  IngredientFlowNotifier(this._service);

  IngredientFlowState get state => _state;

  void setImage(IngredientImage image, {String? localPath}) {
    _state = _state.copyWith(
      image: image,
      localImagePath: localPath,
      error: null,
      clearError: true,
    );
    notifyListeners();
  }

  void setLocalImagePath(String? path) {
    _state = _state.copyWith(
      localImagePath: path,
      clearLocalImagePath: path == null,
      clearError: true,
    );
    notifyListeners();
  }

  void setRecognitionResult(RecognitionResult result) {
    _state = _state.copyWith(
      recognitionResult: result,
      isUploading: false,
      clearError: true,
    );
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
      _state = _state.copyWith(
        image: image,
        localImagePath: filePath,
        isUploading: false,
        clearError: true,
      );
      notifyListeners();
    } catch (e) {
      _state = _state.copyWith(isUploading: false);
      notifyListeners();
      setError(friendlyError(e));
      rethrow;
    }
  }

  Future<void> recognizeImage(String filePath) async {
    final file = File(filePath);
    setUploading(true);
    try {
      final result = await _service.recognizeImage(file);
      _state = _state.copyWith(
        recognitionResult: result,
        localImagePath: filePath,
        isUploading: false,
        clearError: true,
      );
      notifyListeners();
    } catch (e) {
      _state = _state.copyWith(isUploading: false);
      notifyListeners();
      setError(friendlyError(e));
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
          .map(
            (i) => i.ingredientId == ingredientId
                ? i.copyWith(quantity: quantity)
                : i,
          )
          .toList(),
    );
    notifyListeners();
  }

  void updateUnit(int ingredientId, String unit) {
    _state = _state.copyWith(
      selectedIngredients: _state.selectedIngredients
          .map(
            (i) => i.ingredientId == ingredientId ? i.copyWith(unit: unit) : i,
          )
          .toList(),
    );
    notifyListeners();
  }

  void updateAgeGroupCount({
    required int smallKids,
    required int kids,
    required int adults,
    required int elderly,
  }) {
    _state = _state.copyWith(
      smallKids: smallKids.clamp(0, 20),
      kids: kids.clamp(0, 20),
      adults: adults.clamp(0, 20),
      elderly: elderly.clamp(0, 20),
    );
    notifyListeners();
  }

  void setAgeGroupCount(String group, int value) {
    final clamped = value.clamp(0, 20);
    switch (group) {
      case 'smallKids':
        _state = _state.copyWith(smallKids: clamped);
        break;
      case 'kids':
        _state = _state.copyWith(kids: clamped);
        break;
      case 'adults':
        _state = _state.copyWith(adults: clamped);
        break;
      case 'elderly':
        _state = _state.copyWith(elderly: clamped);
        break;
      default:
        return;
    }
    notifyListeners();
  }

  void incrementAgeGroup(String group) {
    if (_state.participantTotal >= 20) return;
    switch (group) {
      case 'smallKids':
        _state = _state.copyWith(smallKids: _state.smallKids + 1);
        break;
      case 'kids':
        _state = _state.copyWith(kids: _state.kids + 1);
        break;
      case 'adults':
        _state = _state.copyWith(adults: _state.adults + 1);
        break;
      case 'elderly':
        _state = _state.copyWith(elderly: _state.elderly + 1);
        break;
    }
    notifyListeners();
  }

  void decrementAgeGroup(String group) {
    switch (group) {
      case 'smallKids':
        if (_state.smallKids > 0) {
          _state = _state.copyWith(smallKids: _state.smallKids - 1);
        }
        break;
      case 'kids':
        if (_state.kids > 0) {
          _state = _state.copyWith(kids: _state.kids - 1);
        }
        break;
      case 'adults':
        if (_state.adults > 0) {
          _state = _state.copyWith(adults: _state.adults - 1);
        }
        break;
      case 'elderly':
        if (_state.elderly > 0) {
          _state = _state.copyWith(elderly: _state.elderly - 1);
        }
        break;
    }
    notifyListeners();
  }

  void clearFlow() {
    _state = const IngredientFlowState();
    notifyListeners();
  }
}

final ingredientServiceProvider = Provider((ref) => IngredientService());

final ingredientFlowProvider = ChangeNotifierProvider((ref) {
  return IngredientFlowNotifier(ref.read(ingredientServiceProvider));
});
