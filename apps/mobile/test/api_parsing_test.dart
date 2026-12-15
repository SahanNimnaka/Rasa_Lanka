import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/api.dart';
import 'package:rasa_lanka/core/errors.dart';
import 'package:rasa_lanka/models/recognition_result.dart';
import 'package:rasa_lanka/models/recipe.dart';
import 'package:rasa_lanka/services/pantry_service.dart';
import 'package:rasa_lanka/services/recommendation_service.dart';

void main() {
  group('RecipeDetail parsing', () {
    test('parses media, images and sources from the API detail payload', () {
      final detail = RecipeDetail.fromJson({
        'id': 7,
        'name': 'Dhal Curry',
        'summary': 'Red lentils',
        'image_url': null,
        'base_servings': '4',
        'yield_basis': 'assumed',
        'category': {'id': 4, 'name': 'Parippu', 'slug': 'parippu'},
        'ingredients': [
          {
            'id': 1,
            'order': 1,
            'name': 'Red lentils',
            'ingredient': {'id': 3, 'name': 'Red lentils', 'image_url': null},
            'original_quantity_text': '200',
            'original_unit_text': 'g',
            'quantity': {
              'kind': 'exact',
              'value': '200.0000',
              'upper_bound': null,
              'unit': null,
            },
          },
        ],
        'instructions': [
          {'id': 1, 'step': 1, 'text': 'Wash the lentils.'},
        ],
        'images': [
          {
            'url': 'http://10.0.2.2:8000/media/recipes/1.jpg',
            'title': null,
            'alt_text': null,
          },
        ],
        'sources': [
          {'title': 'Source', 'url': 'https://example.com/recipe'},
        ],
        'media': [
          {
            'id': 5,
            'media_type': 'video',
            'url': null,
            'external_url': 'https://www.youtube.com/watch?v=abc',
            'mime_type': null,
            'title': 'Video',
            'description': null,
            'sort_order': 1,
          },
        ],
      });

      expect(detail.ingredients.single.baseQuantityValue, 200);
      expect(detail.media.single.isVideo, isTrue);
      expect(detail.media.single.playUrl, contains('youtube.com'));
      expect(detail.imageItems.single.url, contains('/media/'));
      expect(detail.sourceItems.single.url, contains('example.com'));
      expect(detail.categorySlug, 'parippu');
    });
  });

  group('RecognitionSuggestion parsing', () {
    test('accepts a string ingredient id from the Laravel API', () {
      final suggestion = RecognitionSuggestion.fromJson({
        'label': 'Brinjal',
        'confidence': 91.2,
        'ingredient_id': '12',
        'uncertain': false,
        'fallback_used': false,
      });
      expect(suggestion.ingredientId, 12);
    });
  });

  group('RecipeRecommendation parsing', () {
    test('reads name and image from the summary payload', () {
      final recommendation = RecipeRecommendation.fromJson({
        'id': 7,
        'match_percent': 100,
        'matched_count': 2,
        'missing_count': 0,
        'ingredient_count': 2,
        'matched_ingredients': [
          {'ingredient_id': 1, 'ingredient_name': 'Potato'},
        ],
        'missing_ingredients': [],
        'summary': {
          'id': 7,
          'name': 'Potato Curry',
          'summary': 'Comforting',
          'image_url': 'http://example.com/potato.jpg',
          'base_servings': '4.0000',
          'servings_label': 'Serves 4',
          'yield_basis': 'assumed',
          'prep_minutes': 10,
          'cook_minutes': 20,
          'total_minutes': 30,
          'category': {'name': 'Potato', 'slug': 'potato'},
        },
      });

      expect(recommendation.name, 'Potato Curry');
      expect(recommendation.summary, 'Comforting');
      expect(recommendation.imageUrl, contains('potato.jpg'));
      expect(recommendation.matchedNames, ['Potato']);
      expect(recommendation.categoryName, 'Potato');
    });
  });

  group('PantryEntry parsing', () {
    test('falls back to canonical_name', () {
      final entry = PantryEntry.fromJson({
        'id': 1,
        'quantity': '500.0000',
        'unit': 'g',
        'ingredient': {'id': 4, 'canonical_name': 'Onion', 'name': 'Onion'},
      });
      expect(entry.ingredientName, 'Onion');
      expect(entry.ingredientId, 4);
    });
  });

  group('unwrapApiData', () {
    test('unwraps the bare data envelope returned by catalog endpoints', () {
      expect(
        unwrapApiData({
          'data': {'id': 7, 'name': 'Wambatu Curry'},
        }),
        {'id': 7, 'name': 'Wambatu Curry'},
      );
    });

    test('unwraps the success envelope', () {
      expect(unwrapApiData({'success': true, 'data': [1, 2]}), [1, 2]);
    });

    test('passes through payloads without an envelope', () {
      expect(unwrapApiData({'id': 1}), {'id': 1});
    });
  });

  group('friendlyError', () {
    test('surfaces the first server validation message', () {
      final error = ApiException.fromJson({
        'success': false,
        'error': {
          'code': 'validation_failed',
          'message': 'The given data was invalid.',
          'details': {
            'email': ['The email has already been taken.'],
          },
        },
      });
      expect(friendlyError(error), 'The email has already been taken.');
    });

    test('maps 401 to a friendly sign-in message', () {
      const error = ApiException(
        code: 'unauthenticated',
        message: 'Unauthenticated.',
        statusCode: 401,
      );
      expect(friendlyError(error), 'Invalid email or password.');
    });
  });
}
