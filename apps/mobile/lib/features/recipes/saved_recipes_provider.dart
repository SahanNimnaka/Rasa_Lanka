import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/errors.dart';
import '../../services/auth_provider.dart';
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
/// Rebuilt on login and logout, so one customer never sees another's hearts.
/// Failures are non-fatal: guests and expired sessions simply see empty hearts.
class SavedRecipesNotifier extends Notifier<SavedRecipesState> {
  @override
  SavedRecipesState build() {
    final loggedIn = ref.watch(authProvider.select((auth) => auth.isLoggedIn));
    if (!loggedIn) {
      return const SavedRecipesState(ids: <int>{}, loading: false);
    }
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

  Future<void> setSaved(int recipeId, {required bool saved}) async {
    final wasSaved = state.ids.contains(recipeId);
    _mark(recipeId, saved);
    try {
      if (saved) {
        await ref.read(userRecipesServiceProvider).save(recipeId);
      } else {
        await ref.read(userRecipesServiceProvider).removeSaved(recipeId);
      }
    } catch (error) {
      _mark(recipeId, wasSaved);
      rethrow;
    }
  }

  void _mark(int recipeId, bool saved) {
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
