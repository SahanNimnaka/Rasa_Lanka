import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../core/api.dart';
import 'auth_service.dart';

const String kOnboardingCompletedKey = 'rasa_lanka_onboarding_completed';

class StartupService {
  StartupService({
    FlutterSecureStorage storage = const FlutterSecureStorage(),
    AuthService? authService,
  }) : _storage = storage,
       _authService = authService ?? AuthService();

  static const Duration _profileTimeout = Duration(seconds: 15);

  final FlutterSecureStorage _storage;
  final AuthService _authService;

  Future<String> resolveDestination() async {
    final onboardingCompleted =
        await _storage.read(key: kOnboardingCompletedKey) == 'true';
    final token = await _storage.read(key: kTokenKey);

    if (token == null || token.isEmpty) {
      return onboardingCompleted ? '/login' : '/onboarding';
    }

    try {
      await _authService.getProfile().timeout(_profileTimeout);
      return '/home';
    } on DioException catch (error) {
      if (error.response?.statusCode != 401) rethrow;
      await _storage.delete(key: kTokenKey);
      return onboardingCompleted ? '/login' : '/onboarding';
    }
  }

  Future<void> markOnboardingCompleted() {
    return _storage.write(key: kOnboardingCompletedKey, value: 'true');
  }
}
