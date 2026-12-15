import '../core/api.dart';
import '../core/errors.dart';
import '../models/category.dart';
import '../models/ingredient.dart';
import '../models/recipe.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class CatalogService {
  Future<List<Category>> fetchCategories() async {
    final response = await dio.get('/api/v1/categories');
    final data = unwrapApiData(response.data);
    if (data is List) {
      return data.whereType<Map>().map((e) => Category.fromJson(e)).toList();
    }
    if (data is Map && data['data'] is List) {
      return (data['data'] as List)
          .whereType<Map>()
          .map((e) => Category.fromJson(e))
          .toList();
    }
    return const [];
  }

  Future<List<RecipeSummary>> fetchRecipes({
    int? page,
    int? perPage,
    String? category,
    String? search,
  }) async {
    final query = <String, dynamic>{};
    if (page != null) query['page'] = page;
    if (perPage != null) query['per_page'] = perPage;
    if (category != null) query['category'] = category;
    if (search != null && search.isNotEmpty) query['search'] = search;

    final response = await dio.get('/api/v1/recipes', queryParameters: query);
    final data = unwrapApiData(response.data);
    if (data is List) {
      return data
          .whereType<Map>()
          .map((e) => RecipeSummary.fromJson(e))
          .toList();
    }
    if (data is Map && data['data'] is List) {
      return (data['data'] as List)
          .whereType<Map>()
          .map((e) => RecipeSummary.fromJson(e))
          .toList();
    }
    return const [];
  }

  Future<RecipeDetail> fetchRecipe(int id) async {
    final response = await dio.get('/api/v1/recipes/$id');
    final data = unwrapApiData(response.data);
    if (data is Map) {
      return RecipeDetail.fromJson(data);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Recipe $id was not returned by the server.',
    );
  }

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

final catalogServiceProvider = Provider((ref) => CatalogService());
