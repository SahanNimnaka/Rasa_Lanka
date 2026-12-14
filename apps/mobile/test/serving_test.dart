import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/serving.dart';

void main() {
  test('adultEquivalents uses the approved factors', () {
    expect(
      AgeGroup.adultEquivalents(smallKids: 2, kids: 3, adults: 4, elderly: 1),
      closeTo(2 * 0.46 + 3 * 0.77 + 4 * 1.00 + 1 * 0.80, 0.0001),
    );
  });

  test('averageFactor is total adult equivalents divided by participants', () {
    final factor = AgeGroup.averageFactor(
      smallKids: 1,
      kids: 2,
      adults: 5,
      elderly: 1,
    );
    final expected = (1 * 0.46 + 2 * 0.77 + 5 * 1.00 + 1 * 0.80) / 9;
    expect(factor, closeTo(expected, 0.0001));
  });

  test('negative counts are rejected', () {
    expect(
      () =>
          validateAgeGroupCounts(smallKids: -1, kids: 0, adults: 0, elderly: 0),
      throwsArgumentError,
    );
  });

  test('zero participants are rejected', () {
    expect(
      () =>
          validateAgeGroupCounts(smallKids: 0, kids: 0, adults: 0, elderly: 0),
      throwsArgumentError,
    );
  });
}
