import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:rasa_lanka/core/theme/app_theme.dart';
import 'package:rasa_lanka/features/home_screen.dart';
import 'package:rasa_lanka/models/category.dart';
import 'package:rasa_lanka/models/recipe.dart';
import 'package:rasa_lanka/services/catalog_service.dart';

class _FakeCatalog extends CatalogService {
  @override
  Future<List<Category>> fetchCategories() async => const [];

  @override
  Future<List<RecipeSummary>> fetchRecipes({
    int? page,
    int? perPage,
    String? category,
    String? search,
  }) async => [
    const RecipeSummary(id: 1, name: 'Parippu Curry', summary: 'Dhal.'),
    const RecipeSummary(id: 2, name: 'Brinjal Moju', summary: ''),
    // Six fill the main grid; the last two are left for the quick row.
    for (var id = 3; id <= 8; id++)
      RecipeSummary(
        id: id,
        name: 'Quick Sri Lankan Potato Fry Number $id',
        summary: '',
        totalMinutes: 15 + id,
      ),
  ];
}

Future<void> _pumpHome(WidgetTester tester, {double textScale = 1}) async {
  final router = GoRouter(
    initialLocation: '/home',
    routes: [
      GoRoute(path: '/home', builder: (_, _) => const HomeScreen()),
      for (final path in ['/recipes/browse', '/login'])
        GoRoute(
          path: path,
          builder: (_, state) => Scaffold(body: Text('at ${state.uri}')),
        ),
    ],
  );
  addTearDown(router.dispose);
  // Tall, so the whole scrolling page is laid out and checked for overflow.
  tester.view.physicalSize = const Size(360, 2400);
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
  for (final scale in [1.0, 1.5]) {
    testWidgets('shows recipes and shortcuts at text x$scale', (tester) async {
      await _pumpHome(tester, textScale: scale);

      expect(find.text('Parippu Curry'), findsOneWidget);
      expect(find.text('My Pantry'), findsOneWidget);
      expect(find.text('Recently Viewed'), findsOneWidget);
      expect(find.text('Ready in 30 minutes'), findsOneWidget);
      expect(find.text('22 min'), findsOneWidget);
      expect(find.byType(NavigationBar), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('search entry opens the search screen ready to type', (
    tester,
  ) async {
    await _pumpHome(tester);
    await tester.tap(find.text('What would you like to cook?'));
    await tester.pumpAndSettle();

    expect(find.text('at /recipes/browse?focus=search'), findsOneWidget);
  });

  testWidgets('guests saving a recipe are offered a login link', (
    tester,
  ) async {
    await _pumpHome(tester);
    await tester.tap(find.byTooltip('Save Parippu Curry'));
    await tester.pumpAndSettle();

    expect(find.text('Log in to save recipes.'), findsOneWidget);
  });
}
