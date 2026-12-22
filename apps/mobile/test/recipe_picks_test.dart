import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/models/recipe.dart';
import 'package:rasa_lanka/utils/recipe_picks.dart';

RecipeSummary _r(int id, String? slug, {int? minutes}) => RecipeSummary(
  id: id,
  name: 'Recipe $id',
  summary: '',
  categorySlug: slug,
  totalMinutes: minutes,
);

void main() {
  test('pickVariedRecipes takes one recipe from each category in turn', () {
    final recipes = [
      _r(1, 'brinjal'),
      _r(2, 'brinjal'),
      _r(3, 'brinjal'),
      _r(4, 'chicken'),
      _r(5, 'chicken'),
      _r(6, 'potato'),
    ];
    expect(pickVariedRecipes(recipes, 5).map((r) => r.id), [1, 4, 6, 2, 5]);
    expect(pickVariedRecipes(recipes.take(2).toList(), 6).length, 2);
    expect(pickVariedRecipes(const [], 6), isEmpty);
  });

  test(
    'quickRecipes keeps quick recipes not already shown, quickest first',
    () {
      final shown = _r(1, 'x', minutes: 10);
      final recipes = [
        shown,
        _r(2, 'x', minutes: 30),
        _r(3, 'x', minutes: 20),
        _r(4, 'x', minutes: 45),
        _r(5, 'x'),
      ];
      expect(quickRecipes(recipes, 30, exclude: [shown]).map((r) => r.id), [
        3,
        2,
      ]);
    },
  );

  test('timeOfDayGreeting follows the clock', () {
    expect(timeOfDayGreeting(6), 'Good morning');
    expect(timeOfDayGreeting(13), 'Good afternoon');
    expect(timeOfDayGreeting(19), 'Good evening');
    expect(timeOfDayGreeting(2), 'Good evening');
  });
}
