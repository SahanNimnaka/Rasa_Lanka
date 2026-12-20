import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:rasa_lanka/core/nutrition_panel.dart';
import 'package:rasa_lanka/core/theme/app_theme.dart';
import 'package:rasa_lanka/features/recipes/recipe_detail_screen.dart';
import 'package:rasa_lanka/models/nutrition.dart';
import 'package:rasa_lanka/models/recipe.dart';
import 'package:rasa_lanka/services/catalog_service.dart';

const _recipeJson = {
  'id': 1,
  'name': 'Wambatu Curry',
  'summary': 'Fried brinjal in coconut milk.',
  'nutrition': {
    'basis': 'per_serving',
    'energy_kcal': 564.9,
    'protein_g': 7.33,
    'carbohydrate_g': 15.79,
    'fat_g': 50.95,
    'sodium_mg': 17.94,
    'confidence': 'low',
    'salt_not_counted': true,
  },
  'ingredients': [
    {
      'id': 5,
      'order': 1,
      'name': 'Brinjal',
      'ingredient': {
        'id': 9,
        'name': 'Brinjal',
        'description': 'A glossy purple vegetable.',
        'nutrition': {
          'basis': 'per_100g',
          'energy_kcal': 30.76,
          'protein_g': 1.48,
          'saturated_fat_g': 0.04,
          'food_name': 'Brinjal, raw',
        },
      },
    },
    {'id': 6, 'order': 2, 'name': 'Pandan', 'ingredient': null},
  ],
};

class _FakeCatalog extends CatalogService {
  @override
  Future<RecipeDetail> fetchRecipe(int id) async =>
      RecipeDetail.fromJson(_recipeJson);
}

Future<void> _pumpDetail(WidgetTester tester, {double textScale = 1}) async {
  final router = GoRouter(
    routes: [
      GoRoute(
        path: '/',
        builder: (_, _) => const RecipeDetailScreen(recipeId: 1),
      ),
    ],
  );
  addTearDown(router.dispose);
  tester.view.physicalSize = const Size(320, 2600);
  tester.view.devicePixelRatio = 1;
  tester.platformDispatcher.textScaleFactorTestValue = textScale;
  addTearDown(tester.view.reset);
  addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [catalogServiceProvider.overrideWithValue(_FakeCatalog())],
      child: MaterialApp.router(theme: AppTheme.light(), routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  test('parses nutrition and treats missing data as none', () {
    expect(Nutrition.tryParse(null), isNull);
    expect(Nutrition.tryParse({'basis': 'per_100g'}), isNull);
    final recipe = RecipeDetail.fromJson(_recipeJson);
    expect(recipe.nutrition!.isPerServing, isTrue);
    expect(recipe.ingredients.first.ingredientNutrition!.protein, 1.48);
    expect(recipe.ingredients.last.ingredientNutrition, isNull);
  });

  test('formats values without false precision', () {
    expect(formatNutrient(564.9, 'kcal'), '565 kcal');
    expect(formatNutrient(7.33, 'g'), '7.3 g');
    expect(formatNutrient(2, 'g'), '2 g');
    expect(formatNutrient(0.04, 'g'), '<0.1 g');
    expect(formatNutrient(0, 'mg'), '0 mg');
  });

  for (final scale in [1.0, 1.5]) {
    testWidgets('recipe and tapped ingredient show nutrition at text x$scale', (
      tester,
    ) async {
      await _pumpDetail(tester, textScale: scale);

      expect(find.text('Per serving'), findsOneWidget);
      expect(find.text('565 kcal'), findsOneWidget);
      expect(find.textContaining('Rough estimate'), findsOneWidget);
      await tester.tap(find.text('More nutrients'));
      await tester.pumpAndSettle();
      expect(find.text('at least 18 mg'), findsOneWidget);

      await tester.tap(find.text('Brinjal').first);
      await tester.pumpAndSettle();
      expect(find.text('A glossy purple vegetable.'), findsOneWidget);
      expect(find.text('Per 100 g'), findsOneWidget);
      expect(find.text('31 kcal'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
