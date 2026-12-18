import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/recipe_card.dart';
import 'package:rasa_lanka/core/theme/app_theme.dart';
import 'package:rasa_lanka/models/recipe.dart';

const _longName =
    'Traditional Jaffna Style Crab Curry With Roasted Coconut And Murunga Leaves';
const _longSummary =
    'A rich, fiery northern Sri Lankan curry simmered slowly with roasted '
    'spices, tamarind, coconut milk and fresh drumstick leaves until thick.';

List<RecipeSummary> _recipes() => [
  const RecipeSummary(
    id: 1,
    name: _longName,
    summary: _longSummary,
    categoryName: 'Seafood and Coastal Specialities',
    totalMinutes: 95,
  ),
  const RecipeSummary(id: 2, name: 'Parippu', summary: ''),
  const RecipeSummary(
    id: 3,
    name: 'Kiribath',
    summary: 'Milk rice.',
    prepMinutes: 10,
    cookMinutes: 25,
  ),
  const RecipeSummary(id: 4, name: _longName, summary: _longSummary),
];

/// Mirrors the home screen's recipe grid.
Widget _grid({bool banner = false, bool footer = false}) {
  return MaterialApp(
    theme: AppTheme.light(),
    home: Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final tileWidth = (constraints.maxWidth - 12) / 2;
            final recipes = _recipes();
            return GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                mainAxisExtent: RecipeCard.gridItemExtent(
                  context,
                  tileWidth,
                  hasBanner: banner,
                  hasFooter: footer,
                ),
              ),
              itemCount: recipes.length,
              itemBuilder: (context, i) => RecipeCard(
                recipe: recipes[i],
                compact: true,
                bannerText: banner
                    ? '100% match (12/12) with every pantry ingredient'
                    : null,
                footerText: footer
                    ? 'Missing: Crab, Murunga leaves, Tamarind, Goraka'
                    : null,
                onTap: () {},
              ),
            );
          },
        ),
      ),
    ),
  );
}

/// Mirrors the browse / recommendations full-width lists.
Widget _list() {
  return MaterialApp(
    theme: AppTheme.light(),
    home: Scaffold(
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          for (final r in _recipes())
            RecipeCard(
              recipe: r,
              bannerText: '42% match (5/12)',
              bannerColor: AppTheme.terracotta,
              footerText: 'Missing: Crab, Murunga leaves, Tamarind, Goraka',
              onTap: () {},
            ),
        ],
      ),
    ),
  );
}

void main() {
  // Common Android logical widths, from small phones to large/foldables.
  const widths = [320.0, 360.0, 393.0, 411.0, 480.0, 600.0];
  const textScales = [1.0, 1.3, 2.0];

  for (final width in widths) {
    for (final scale in textScales) {
      testWidgets('recipe grid fits at ${width}dp, text x$scale', (
        tester,
      ) async {
        tester.view.physicalSize = Size(width * 3, 2400 * 3);
        tester.view.devicePixelRatio = 3;
        tester.platformDispatcher.textScaleFactorTestValue = scale;
        addTearDown(tester.view.reset);
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

        for (final variant in [
          _grid(),
          _grid(banner: true, footer: true),
          _list(),
        ]) {
          await tester.pumpWidget(variant);
          await tester.pump();
          expect(tester.takeException(), isNull);
        }

        // All grid cards share one height.
        await tester.pumpWidget(_grid());
        final heights = tester
            .widgetList<RecipeCard>(find.byType(RecipeCard))
            .map((w) => tester.getSize(find.byWidget(w)).height)
            .toSet();
        expect(heights.length, 1);
      });
    }
  }
}
