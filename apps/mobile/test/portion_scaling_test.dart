import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/portion_scaling.dart';
import 'package:rasa_lanka/models/recipe.dart';

RecipeIngredient line({
  String name = 'Pumpkin',
  String? quantityText = '500',
  String? unitText = 'g',
  String? kind = 'exact',
  Object? value = '500',
  Object? upper,
}) {
  return RecipeIngredient.fromJson({
    'id': 1,
    'order': 1,
    'name': name,
    'ingredient': {'id': 9, 'name': name, 'image_url': null},
    'original_quantity_text': quantityText,
    'original_unit_text': unitText,
    'quantity': {
      'kind': kind,
      'value': value,
      'upper_bound': upper,
      'unit': {'id': 1, 'code': 'g', 'label': 'Gram', 'symbol': 'g'},
    },
  });
}

void main() {
  group('recipePortionScale', () {
    test('null without usable servings or yield basis', () {
      expect(
        recipePortionScale(
          baseServings: null,
          yieldBasis: 'source_stated',
          adultPortions: 4,
        ),
        isNull,
      );
      expect(
        recipePortionScale(
          baseServings: '4',
          yieldBasis: 'unknown',
          adultPortions: 4,
        ),
        isNull,
      );
      expect(
        recipePortionScale(
          baseServings: '4',
          yieldBasis: 'assumed',
          adultPortions: 0,
        ),
        isNull,
      );
    });

    test('factor is adult portions divided by base servings', () {
      final scale = recipePortionScale(
        baseServings: '4',
        yieldBasis: 'assumed',
        adultPortions: 2,
      );
      expect(scale, isNotNull);
      expect(scale!.factor, 0.5);
      expect(scale.yieldEstimated, isTrue);
    });
  });

  group('scaleIngredientLine', () {
    final scale = recipePortionScale(
      baseServings: '2',
      yieldBasis: 'source_stated',
      adultPortions: 4,
    )!;

    test('scales an exact main ingredient from a string quantity', () {
      final scaled = scaleIngredientLine(line(), scale);
      expect(scaled.treatment, LineTreatment.scaled);
      expect(scaled.label, contains('1000'));
      expect(scaled.originalLabel, '500 g');
    });

    test('keeps aromatics at the recipe amount', () {
      final scaled = scaleIngredientLine(
        line(
          name: 'Curry leaves',
          quantityText: '2',
          unitText: 'sprigs',
          value: '2',
        ),
        scale,
      );
      expect(scaled.treatment, LineTreatment.aromatic);
      expect(scaled.label, scaled.originalLabel);
    });

    test('keeps frying oil at the recipe amount', () {
      final scaled = scaleIngredientLine(
        line(name: 'Coconut oil for deep frying', value: '500'),
        scale,
      );
      expect(scaled.treatment, LineTreatment.fryingOil);
    });

    test('shows ranges as written', () {
      final scaled = scaleIngredientLine(
        line(
          name: 'Salt',
          kind: 'range',
          value: '1',
          upper: '2',
          quantityText: '1-2',
          unitText: 'tsp',
        ),
        scale,
      );
      expect(scaled.treatment, LineTreatment.asWritten);
    });

    test('flags ground spices', () {
      final scaled = scaleIngredientLine(
        line(
          name: 'Ground chilli powder',
          quantityText: '1',
          unitText: 'tsp',
          value: '1',
        ),
        scale,
      );
      expect(scaled.isSpice, isTrue);
    });
  });

  group('formatAmount', () {
    test('grams round to a sensible step and never to zero', () {
      expect(formatAmount(27, 'g'), '25');
      expect(formatAmount(0.4, 'g'), '1');
    });

    test('fractions render as glyphs', () {
      expect(formatAmount(0.5, 'cup'), '½');
      expect(formatAmount(1.5, 'tsp'), '1 ½');
    });
  });
}
