import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/api.dart';
import '../core/errors.dart';
import '../models/recipe.dart';

/// Customer saved-recipe and viewing-history endpoints.
///
/// Both endpoints are authenticated and return recipe summaries plus a
/// timestamp. They reuse the same shape as the public recipe list.
class UserRecipesService {
  Future<RecipeListPage> saved({int page = 1}) async {
    return _fetch('/api/v1/saved-recipes', page: page);
  }

  Future<RecipeListPage> history({int page = 1}) async {
    return _fetch('/api/v1/recipe-history', page: page);
  }

  Future<RecipeListPage> _fetch(String path, {required int page}) async {
    Response<dynamic> response;
    try {
      response = await dio.get(
        path,
        queryParameters: {'page': page},
        options: Options(headers: await authHeaders()),
      );
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    }

    final payload = response.data;
    final items = unwrapApiData(payload);
    final meta = payload is Map ? payload['meta'] : null;
    final pagination = meta is Map ? meta['pagination'] : null;
    final lastPageValue = pagination is Map ? pagination['last_page'] : null;
    final lastPage = lastPageValue is num ? lastPageValue.toInt() : page;
    final recipes = items is List
        ? items.whereType<Map>().map(RecipeSummary.fromJson).toList()
        : <RecipeSummary>[];
    return RecipeListPage(
      recipes: recipes,
      page: page,
      lastPage: lastPage < 1 ? 1 : lastPage,
    );
  }

  /// Ids from all saved pages, used to show filled save hearts consistently.
  Future<Set<int>> allSavedIds() async {
    final ids = <int>{};
    var page = 1;
    while (true) {
      final result = await saved(page: page);
      ids.addAll(result.recipes.map((recipe) => recipe.id));
      if (page >= result.lastPage || result.recipes.isEmpty) break;
      page++;
    }
    return ids;
  }

  Future<void> save(int recipeId) async {
    await _post('/api/v1/saved-recipes', recipeId);
  }

  static final Map<int, DateTime> _lastRecordedView = {};

  Future<void> recordView(int recipeId) async {
    await _post('/api/v1/recipe-history', recipeId);
  }

  /// Records a view at most once per recipe every five minutes.
  Future<void> recordViewThrottled(int recipeId) async {
    final now = DateTime.now();
    final previous = _lastRecordedView[recipeId];
    if (previous != null && now.difference(previous) < const Duration(minutes: 5)) {
      return;
    }
    try {
      await recordView(recipeId);
      _lastRecordedView[recipeId] = now;
    } catch (_) {
      // History is best-effort; never block recipe viewing.
    }
  }

  Future<void> _post(String path, int recipeId) async {
    try {
      await dio.post(
        path,
        data: {'recipe_id': recipeId},
        options: Options(headers: await authHeaders()),
      );
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    }
  }

  Future<void> removeSaved(int recipeId) async {
    try {
      await dio.delete(
        '/api/v1/saved-recipes/$recipeId',
        options: Options(headers: await authHeaders()),
      );
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    }
  }

  Future<void> clearHistory() async {
    try {
      await dio.delete(
        '/api/v1/recipe-history',
        options: Options(headers: await authHeaders()),
      );
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    }
  }
}

class RecipeListPage {
  final List<RecipeSummary> recipes;
  final int page;
  final int lastPage;

  const RecipeListPage({
    required this.recipes,
    required this.page,
    required this.lastPage,
  });

  bool get hasMore => page < lastPage;
}

final userRecipesServiceProvider = Provider((ref) => UserRecipesService());
