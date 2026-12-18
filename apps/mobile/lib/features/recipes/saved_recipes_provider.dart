import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/errors.dart';
import '../../services/user_recipes_service.dart';

class SavedRecipesState {
  const SavedRecipesState({
    required this.ids,
    required this.loading,
    this.error,
  });

  final Set<int> ids;
  final bool loading;
  final String? error;

  bool isSaved(int recipeId) => ids.contains(recipeId);
}

/// Tracks saved recipe ids so hearts stay in sync across screens.
///
/// Failures are non-fatal: guests and expired sessions simply see empty hearts.
class SavedRecipesNotifier extends Notifier<SavedRecipesState> {
  @override
  SavedRecipesState build() {
    Future<void>.microtask(load);
    return const SavedRecipesState(ids: <int>{}, loading: true);
  }

  Future<void> load() async {
    state = SavedRecipesState(ids: state.ids, loading: true);
    try {
      final ids = await ref.read(userRecipesServiceProvider).allSavedIds();
      state = SavedRecipesState(ids: ids, loading: false);
    } catch (error) {
      state = SavedRecipesState(
        ids: const <int>{},
        loading: false,
        error: error is ApiException ? error.message : null,
      );
    }
  }

  Future<void> toggle(int recipeId, {required bool isSaved}) async {
    final wasSaved = state.ids.contains(recipeId);
    if (wasSaved == isSaved) return;
    _setSaved(recipeId, isSaved);
    try {
      if (isSaved) {
        await ref.read(userRecipesServiceProvider).save(recipeId);
      } else {
        await ref.read(userRecipesServiceProvider).removeSaved(recipeId);
      }
    } catch (error) {
      _setSaved(recipeId, !isSaved);
      rethrow;
    }
  }

  void _setSaved(int recipeId, bool saved) {
    final ids = Set<int>.from(state.ids);
    if (saved) {
      ids.add(recipeId);
    } else {
      ids.remove(recipeId);
    }
    state = SavedRecipesState(
      ids: ids,
      loading: state.loading,
      error: state.error,
    );
  }
}

final savedRecipesProvider =
    NotifierProvider<SavedRecipesNotifier, SavedRecipesState>(
  SavedRecipesNotifier.new,
);
