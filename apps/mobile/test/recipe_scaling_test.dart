import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/models/recipe.dart';

void main() {
  group('RecipeIngredient.scaleQuantity', () {
    test('returns null when quantity is not scalable (free text)', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Salt',
        originalQuantityText: 'to taste',
        originalUnitText: '',
        quantity: {
          'kind': 'text',
          'value': null,
          'unit': {},
        },
      );

      expect(
        ing.scaleQuantity(adultEquivalents: 2.0, baseServings: 4.0),
        isNull,
      );
    });

    test('returns null when quantity map is null', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Salt',
        originalQuantityText: 'a pinch',
        originalUnitText: '',
        quantity: null,
      );

      expect(
        ing.scaleQuantity(adultEquivalents: 2.0, baseServings: 4.0),
        isNull,
      );
    });

    test('returns null when base servings is zero or negative', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Rice',
        originalQuantityText: '200',
        originalUnitText: 'g',
        quantity: {
          'kind': 'exact',
          'value': 200,
          'unit': {},
        },
      );

      expect(
        ing.scaleQuantity(adultEquivalents: 2.0, baseServings: 0),
        isNull,
      );
      expect(
        ing.scaleQuantity(adultEquivalents: 2.0, baseServings: -1),
        isNull,
      );
    });

    test('scales exact quantity up and down', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Rice',
        originalQuantityText: '200',
        originalUnitText: 'g',
        quantity: {
          'kind': 'exact',
          'value': 200,
          'unit': {},
        },
      );

      // Double the servings: 200 * (4/2) = 400
      final scaled = ing.scaleQuantity(adultEquivalents: 4.0, baseServings: 2.0);
      expect(scaled, isNotNull);
      expect(scaled!['scaled_value'], closeTo(400.0, 0.001));
      expect(scaled['scaling_ratio'], closeTo(2.0, 0.001));
      expect(scaled['is_scaled'], isTrue);

      // Half the servings: 200 * (1/2) = 100
      final scaledHalf =
          ing.scaleQuantity(adultEquivalents: 1.0, baseServings: 2.0);
      expect(scaledHalf!['scaled_value'], closeTo(100.0, 0.001));
      expect(scaledHalf['scaling_ratio'], closeTo(0.5, 0.001));
    });

    test('scales approx quantity', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Onion',
        originalQuantityText: '1',
        originalUnitText: 'piece',
        quantity: {
          'kind': 'approx',
          'value': 1,
          'unit': {},
        },
      );

      final scaled = ing.scaleQuantity(adultEquivalents: 3.0, baseServings: 1.0);
      expect(scaled, isNotNull);
      expect(scaled!['scaled_value'], closeTo(3.0, 0.001));
    });

    test('scales range quantity using value and upper bound', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Chicken',
        originalQuantityText: '500-750',
        originalUnitText: 'g',
        quantity: {
          'kind': 'range',
          'value': 500,
          'upper_bound': 750,
          'unit': {},
        },
      );

      final scaled = ing.scaleQuantity(adultEquivalents: 2.0, baseServings: 4.0);
      expect(scaled, isNotNull);
      expect(scaled!['scaled_value'], closeTo(250.0, 0.001));
      expect(scaled['scaled_upper_bound'], closeTo(375.0, 0.001));
    });

    test('returns null for unsupported kind', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Spice',
        originalQuantityText: 'to taste',
        originalUnitText: '',
        quantity: {
          'kind': 'taste',
          'value': null,
          'unit': {},
        },
      );

      expect(
        ing.scaleQuantity(adultEquivalents: 2.0, baseServings: 4.0),
        isNull,
      );
    });

    test('preserves original quantity text alongside scaled value', () {
      final ing = RecipeIngredient(
        id: 1,
        order: 1,
        name: 'Rice',
        originalQuantityText: '200',
        originalUnitText: 'g',
        quantity: {
          'kind': 'exact',
          'value': 200,
          'unit': {},
        },
      );

      final scaled = ing.scaleQuantity(adultEquivalents: 2.0, baseServings: 1.0);
      expect(scaled!['original_quantity_text'], '200');
      expect(scaled['original_unit_text'], 'g');
    });
  });

  group('RecipeIngredient.isScalable', () {
    test('exact kind is scalable', () {
      final ing = RecipeIngredient(
        id: 1, order: 1, name: 'X',
        quantity: {'kind': 'exact', 'value': 1, 'unit': {}},
      );
      expect(ing.isScalable, isTrue);
    });

    test('range kind is scalable', () {
      final ing = RecipeIngredient(
        id: 1, order: 1, name: 'X',
        quantity: {'kind': 'range', 'value': 1, 'unit': {}},
      );
      expect(ing.isScalable, isTrue);
    });

    test('approx kind is scalable', () {
      final ing = RecipeIngredient(
        id: 1, order: 1, name: 'X',
        quantity: {'kind': 'approx', 'value': 1, 'unit': {}},
      );
      expect(ing.isScalable, isTrue);
    });

    test('text kind is not scalable', () {
      final ing = RecipeIngredient(
        id: 1, order: 1, name: 'X',
        quantity: {'kind': 'text', 'value': null, 'unit': {}},
      );
      expect(ing.isScalable, isFalse);
    });

    test('null quantity is not scalable', () {
      final ing = RecipeIngredient(
        id: 1, order: 1, name: 'X',
        quantity: null,
      );
      expect(ing.isScalable, isFalse);
    });
  });
}
