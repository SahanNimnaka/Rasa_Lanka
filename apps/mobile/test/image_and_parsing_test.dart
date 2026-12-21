import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/api.dart';
import 'package:rasa_lanka/core/image_assets.dart' as assets;
import 'package:rasa_lanka/models/category.dart';
import 'package:rasa_lanka/models/ingredient.dart';
import 'package:rasa_lanka/models/recognition_result.dart';
import 'package:rasa_lanka/services/recommendation_service.dart';
import 'package:rasa_lanka/utils/api_images.dart';
import 'package:rasa_lanka/utils/ingredient_images.dart';
import 'package:rasa_lanka/utils/recipe_images.dart' as recipes;

void main() {
  group('image resolvers', () {
    test('recipe names get a photo of the same dish, or none', () {
      const cases = <String, String?>{
        'Polos Curry (Baby Jackfruit Curry) – Toasted Spice Mix': 'polos',
        "Kolamba's Polos (Young Jackfruit Curry)": 'polos',
        'Green Jackfruit Curry in Coconut Milk (Kiri Kos)': 'kos',
        'Deviled Potatoes – Sri Lankan Potato Fry': 'devilled-potato',
        'Sri Lankan Potato Fry (Ala Thel Dala)': 'devilled-potato',
        'Creamy Sri Lankan Potato Curry (Ala Curry)': 'potato',
        'Sri Lankan Eggplant Salad (Fried Brinjal Salad)': 'moju',
        'Wambatu Moju – Sri Lankan Brinjal Pickle (Tamarind Style)': 'moju',
        'Brinjal Pahi – Sweet and Sour Eggplant Curry': 'brinjal',
        'Wambatu Curry – Fried Brinjal with Coconut Milk': 'brinjal',
        'Creamy Sri Lankan Pumpkin Curry – Wattakka Kalu Pol': 'pumpkin',
        'Sri Lankan Devilled Chicken (Air-Fried)': null,
        'Kos Mallum (Jackfruit-Coconut Sambol)': null,
      };
      cases.forEach((name, key) {
        final expected =
            key == null ? null : 'assets/images/recipes/$key.jpg';
        expect(recipes.recipeImageForName(name), expected, reason: name);
        expect(assets.recipeImageAssetForName(name), expected, reason: name);
      });
    });

    test('admin-uploaded recipe image wins over bundled fallback', () {
      expect(
        resolveRecipeImageSource(
          imageUrl: 'https://admin.example.test/cover.jpg',
          name: 'Dhal Curry',
        ),
        'https://admin.example.test/cover.jpg',
      );
    });

    test('recipe name falls back to bundled web photo', () {
      expect(
        resolveRecipeImageSource(name: 'Dhal Curry'),
        'assets/images/recipes/dhal-curry.jpg',
      );
      expect(resolveRecipeImageSource(name: 'Kale salad'), isNull);
    });

    test('localhost API image is normalised for the emulator', () {
      expect(
        resolveApiImageUrl('http://localhost:8000/api/v1/media/ingredients/1.jpg'),
        '$apiBaseUrl/api/v1/media/ingredients/1.jpg',
      );
    });

    test('absolute, root-relative and bundled asset paths are handled', () {
      expect(
        resolveApiImageUrl('https://cdn.example.test/x.jpg'),
        'https://cdn.example.test/x.jpg',
      );
      expect(
        resolveApiImageUrl('/api/v1/media/categories/2.jpg'),
        '$apiBaseUrl/api/v1/media/categories/2.jpg',
      );
      expect(
        resolveApiImageUrl('/images/ingredients/tomato.jpg'),
        'images/ingredients/tomato.jpg',
      );
      expect(resolveApiImageUrl('   '), isNull);
    });

    test('ingredient image prefers API photo, then bundled representative', () {
      expect(
        resolveIngredientImageSource(
          imageUrl: 'http://localhost/api/v1/media/ingredients/7.jpg',
          name: 'Tomato',
        ),
        '$apiBaseUrl/api/v1/media/ingredients/7.jpg',
      );
      expect(
        resolveIngredientImageSource(name: 'Tomato'),
        ingredientImageForName('Tomato'),
      );
      expect(ingredientImageForName('Tomato'), isNotNull);
      expect(ingredientImageForName('mystery ingredient'), isNull);
    });
  });

  group('API model parsing', () {
    test('ingredient and category image URLs are parsed', () {
      final ingredient = Ingredient.fromJson({
        'id': 3,
        'canonical_name': 'Tomato',
        'normalized_name': 'tomato',
        'image_url': 'https://api.test/media/tomato.jpg',
      });
      expect(ingredient.imageUrl, 'https://api.test/media/tomato.jpg');

      final category = Category.fromJson({
        'id': 1,
        'name': 'Chicken',
        'slug': 'chicken',
        'sort_order': 1,
        'image_url': 'https://api.test/media/chicken.jpg',
      });
      expect(category.imageUrl, 'https://api.test/media/chicken.jpg');
    });

    test('recognition suggestion parses Laravel string ingredient IDs', () {
      final suggestion = RecognitionSuggestion.fromJson({
        'label': 'Tomato',
        'model_label': 'tomato',
        'confidence': 87.5,
        'ingredient_id': '12',
        'uncertain': false,
      });
      expect(suggestion.ingredientId, 12);
      expect(suggestion.confidence, 87.5);
      expect(suggestion.uncertain, isFalse);
    });

    test('recommendations parse nested summary and category fields', () {
      final recommendation = RecipeRecommendation.fromJson({
        'id': 9,
        'match_percent': 80,
        'matched_count': 4,
        'missing_count': 1,
        'ingredient_count': 5,
        'summary': {
          'name': 'Chicken Curry',
          'summary': 'A Sri Lankan favourite.',
          'image_url': '/api/v1/media/recipes/9.jpg',
          'category': {'name': 'Chicken', 'slug': 'chicken'},
          'servings_label': '4 adults',
          'base_servings': '4',
          'prep_minutes': 15,
        },
      });

      expect(recommendation.name, 'Chicken Curry');
      expect(recommendation.categoryName, 'Chicken');
      expect(recommendation.categorySlug, 'chicken');
      expect(recommendation.imageUrl, '/api/v1/media/recipes/9.jpg');
      expect(recommendation.prepMinutes, 15);
    });
  });
}
