import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/errors.dart';

void main() {
  test(
    'shows Laravel validation field messages from the API error envelope',
    () {
      final requestOptions = RequestOptions(
        path: '/api/v1/auth/mobile/register',
      );
      final error = DioException(
        requestOptions: requestOptions,
        response: Response(
          requestOptions: requestOptions,
          statusCode: 422,
          data: {
            'success': false,
            'error': {
              'code': 'validation_failed',
              'message': 'The given data was invalid.',
              'details': {
                'email': ['The email has already been taken.'],
              },
            },
          },
        ),
      );

      final apiException = ApiException.fromDio(error);
      expect(apiException.code, 'validation_failed');
      expect(
        apiException.displayMessage,
        'The given data was invalid.\nemail: The email has already been taken.',
      );
    },
  );
}
