import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/models/selected_ingredient.dart';
import 'package:rasa_lanka/core/serving.dart';

void main() {
  group('validateQuantity', () {
    test('returns null for valid positive quantity', () {
      expect(validateQuantity('1'), isNull);
      expect(validateQuantity('2.5'), isNull);
      expect(validateQuantity('  3  '), isNull);
    });

    test('returns error for empty quantity', () {
      expect(validateQuantity(''), 'Enter a quantity.');
      expect(validateQuantity('   '), 'Enter a quantity.');
      expect(validateQuantity(null), 'Enter a quantity.');
    });

    test('returns error for negative quantity', () {
      expect(validateQuantity('-1'), 'Quantity cannot be negative.');
      expect(validateQuantity('-0.5'), 'Quantity cannot be negative.');
    });

    test('returns error for non-numeric quantity', () {
      expect(validateQuantity('abc'), 'Enter a valid number.');
      expect(validateQuantity('1.2.3'), 'Enter a valid number.');
    });

    test('returns error for zero quantity', () {
      expect(validateQuantity('0'), 'Quantity must be greater than zero.');
      expect(validateQuantity('0.0'), 'Quantity must be greater than zero.');
    });
  });

  group('defaultSelectedIngredient', () {
    test('creates ingredient with default quantity and unit', () {
      final ing = defaultSelectedIngredient(
        ingredientId: 42,
        ingredientName: 'Red lentils',
      );
      expect(ing.ingredientId, 42);
      expect(ing.ingredientName, 'Red lentils');
      expect(ing.quantity, '1');
      expect(ing.unit, 'piece');
      expect(ing.source, 'catalogue');
    });
  });

  group('measurement units', () {
    test('kMeasurementUnits contains the approved units', () {
      expect(kMeasurementUnits, contains('g'));
      expect(kMeasurementUnits, contains('kg'));
      expect(kMeasurementUnits, contains('ml'));
      expect(kMeasurementUnits, contains('l'));
      expect(kMeasurementUnits, contains('cup'));
      expect(kMeasurementUnits, contains('tsp'));
      expect(kMeasurementUnits, contains('tbsp'));
      expect(kMeasurementUnits, contains('piece'));
      expect(kMeasurementUnits, contains('sprig'));
      expect(kMeasurementUnits, contains('pinch'));
      expect(kMeasurementUnits.length, 10);
    });
  });

  group('AgeGroup (P4-01)', () {
    test('adultEquivalents uses the approved factors', () {
      expect(
        AgeGroup.adultEquivalents(smallKids: 2, kids: 3, adults: 4, elderly: 1),
        closeTo(2 * 0.46 + 3 * 0.77 + 4 * 1.00 + 1 * 0.80, 0.0001),
      );
    });

    test(
      'averageFactor is total adult equivalents divided by participants',
      () {
        final factor = AgeGroup.averageFactor(
          smallKids: 1,
          kids: 2,
          adults: 5,
          elderly: 1,
        );
        final expected = (1 * 0.46 + 2 * 0.77 + 5 * 1.00 + 1 * 0.80) / 9;
        expect(factor, closeTo(expected, 0.0001));
      },
    );

    test('negative counts are rejected', () {
      expect(
        () => validateAgeGroupCounts(
          smallKids: -1,
          kids: 0,
          adults: 0,
          elderly: 0,
        ),
        throwsArgumentError,
      );
    });

    test('zero participants are rejected', () {
      expect(
        () => validateAgeGroupCounts(
          smallKids: 0,
          kids: 0,
          adults: 0,
          elderly: 0,
        ),
        throwsArgumentError,
      );
    });
  });
}
