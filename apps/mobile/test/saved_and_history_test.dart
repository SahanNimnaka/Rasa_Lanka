import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/relative_date.dart';
import 'package:rasa_lanka/core/theme/app_theme.dart';
import 'package:rasa_lanka/features/recipes/history_screen.dart';
import 'package:rasa_lanka/features/recipes/saved_recipes_screen.dart';
import 'package:rasa_lanka/models/recipe.dart';
import 'package:rasa_lanka/services/user_recipes_service.dart';

class _FakeUserRecipes extends UserRecipesService {
  final calls = <String>[];
  bool failRemove = false;

  static RecipeListPage _page(int page) => RecipeListPage(
    recipes: [RecipeSummary(id: page, name: 'Recipe $page', summary: '')],
    page: page,
    lastPage: 2,
  );

  @override
  Future<RecipeListPage> saved({int page = 1}) async => _page(page);

  @override
  Future<RecipeListPage> history({int page = 1}) async => _page(page);

  @override
  Future<void> removeSaved(int recipeId) async {
    calls.add('remove $recipeId');
    if (failRemove) throw Exception('offline');
  }

  @override
  Future<void> save(int recipeId) async => calls.add('save $recipeId');
}

Future<_FakeUserRecipes> _pump(WidgetTester tester, Widget screen) async {
  final service = _FakeUserRecipes();
  await tester.pumpWidget(
    ProviderScope(
      overrides: [userRecipesServiceProvider.overrideWithValue(service)],
      child: MaterialApp(theme: AppTheme.light(), home: screen),
    ),
  );
  await tester.pumpAndSettle();
  return service;
}

void main() {
  const removeFirst = 'Remove Recipe 1 from saved recipes';

  testWidgets('saved recipes load every page', (tester) async {
    await _pump(tester, const SavedRecipesScreen());
    expect(find.text('Recipe 1'), findsOneWidget);
    expect(find.text('Recipe 2'), findsOneWidget);
  });

  testWidgets('removing sends one request and can be undone', (tester) async {
    final service = await _pump(tester, const SavedRecipesScreen());
    await tester.tap(find.byTooltip(removeFirst));
    await tester.pumpAndSettle();
    expect(find.text('Recipe 1'), findsNothing);
    expect(service.calls, ['remove 1']);

    await tester.tap(find.text('Undo'));
    await tester.pumpAndSettle();
    expect(find.text('Recipe 1'), findsOneWidget);
    expect(service.calls, ['remove 1', 'save 1']);
  });

  testWidgets('a failed removal puts the recipe back', (tester) async {
    final service = await _pump(tester, const SavedRecipesScreen());
    service.failRemove = true;
    await tester.tap(find.byTooltip(removeFirst));
    await tester.pumpAndSettle();
    expect(find.text('Recipe 1'), findsOneWidget);
    expect(find.text('Could not remove this recipe.'), findsOneWidget);
  });

  testWidgets('history loads and continues with the next page', (tester) async {
    await _pump(tester, const HistoryScreen());
    expect(find.text('Recipe 1'), findsOneWidget);
    expect(find.text('Recipe 2'), findsNothing);

    await tester.tap(find.text('Load more'));
    await tester.pumpAndSettle();
    expect(find.text('Recipe 2'), findsOneWidget);
    expect(find.text('Load more'), findsNothing);
  });

  test('relativeDay uses calendar days', () {
    final now = DateTime(2026, 12, 19, 0, 30);
    String? day(DateTime date) => relativeDay(date.toIso8601String(), now: now);
    expect(day(DateTime(2026, 12, 19)), 'today');
    expect(day(DateTime(2026, 12, 18, 23)), 'yesterday');
    expect(day(DateTime(2026, 12, 14)), '5 days ago');
    expect(day(DateTime(2026, 11, 3)), '3 Nov 2026');
    expect(relativeDay('nonsense'), isNull);
    expect(relativeDay(null), isNull);
  });
}
