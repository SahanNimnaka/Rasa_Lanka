import '../models/recipe.dart';

/// Total time in minutes, or prep + cook when only those are known.
int? recipeMinutes(RecipeSummary recipe) {
  if (recipe.totalMinutes != null) return recipe.totalMinutes;
  final prep = recipe.prepMinutes;
  final cook = recipe.cookMinutes;
  return prep != null && cook != null ? prep + cook : null;
}

/// Picks [count] recipes covering as many categories as possible: one from
/// each category in turn, keeping the API's order within a category. The
/// first page of the catalogue is all brinjal dishes, which looks repetitive.
List<RecipeSummary> pickVariedRecipes(List<RecipeSummary> recipes, int count) {
  final groups = <String, List<RecipeSummary>>{};
  for (final recipe in recipes) {
    groups.putIfAbsent(recipe.categorySlug ?? '', () => []).add(recipe);
  }
  final queues = groups.values.toList();
  final picked = <RecipeSummary>[];
  for (var round = 0; picked.length < count; round++) {
    final before = picked.length;
    for (final queue in queues) {
      if (picked.length >= count) break;
      if (round < queue.length) picked.add(queue[round]);
    }
    if (picked.length == before) break;
  }
  return picked;
}

/// Recipes ready in [maxMinutes] or less, quickest first, skipping [exclude].
List<RecipeSummary> quickRecipes(
  List<RecipeSummary> recipes,
  int maxMinutes, {
  List<RecipeSummary> exclude = const [],
}) {
  final shown = {for (final recipe in exclude) recipe.id};
  final quick = [
    for (final recipe in recipes)
      if (!shown.contains(recipe.id) &&
          (recipeMinutes(recipe) ?? 0) > 0 &&
          recipeMinutes(recipe)! <= maxMinutes)
        recipe,
  ];
  quick.sort((a, b) => recipeMinutes(a)!.compareTo(recipeMinutes(b)!));
  return quick;
}

/// "Good morning" / "Good afternoon" / "Good evening" for [hour].
String timeOfDayGreeting(int hour) {
  if (hour >= 4 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}
