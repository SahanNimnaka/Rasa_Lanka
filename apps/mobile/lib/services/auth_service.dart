import 'package:dio/dio.dart';
import '../core/api.dart';
import '../core/errors.dart';
import '../models/user.dart';

Future<void> saveToken(String token) => writeToken(token);

Future<void> clearToken() => deleteToken();

class AuthService {
  Future<Options> _authOptions() async {
    return Options(headers: await authHeaders());
  }

  Future<User> login(String email, String password) async {
    final response = await dio.post(
      '/api/v1/auth/mobile/login',
      data: {'email': email.trim(), 'password': password},
    );
    final data = unwrapApiData(response.data);
    if (data is Map && data['access_token'] is String) {
      await saveToken(data['access_token'] as String);
      final userJson = data['user'];
      if (userJson is Map) return User.fromJson(userJson);
      return getProfile();
    }
    throw const ApiException(
      code: 'invalid_response',
      message: 'Login response did not include an access token.',
    );
  }

  Future<User> register({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
  }) async {
    final response = await dio.post(
      '/api/v1/auth/mobile/register',
      data: {
        'name': name.trim(),
        'email': email.trim(),
        'password': password,
        'password_confirmation': passwordConfirmation,
      },
    );
    final data = unwrapApiData(response.data);
    if (data is Map) {
      final nested = data['user'];
      if (nested is Map) return User.fromJson(nested);
      return User.fromJson(data);
    }
    throw const ApiException(
      code: 'invalid_response',
      message: 'Unexpected register response.',
    );
  }

  Future<User> registerAndLogin({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
  }) async {
    await register(
      name: name,
      email: email,
      password: password,
      passwordConfirmation: passwordConfirmation,
    );
    return login(email, password);
  }

  Future<void> logout() async {
    try {
      await dio.post(
        '/api/v1/auth/mobile/logout',
        options: await _authOptions(),
      );
    } catch (_) {
    } finally {
      await clearToken();
    }
  }

  Future<User> getProfile() async {
    final response = await dio.get(
      '/api/v1/auth/me',
      options: await _authOptions(),
    );
    final data = unwrapApiData(response.data);
    if (data is Map) return User.fromJson(data);
    throw const ApiException(
      code: 'invalid_response',
      message: 'Unexpected profile response.',
    );
  }

  Future<User> updateProfile({
    required String name,
    required String email,
  }) async {
    final response = await dio.patch(
      '/api/v1/me',
      data: {'name': name.trim(), 'email': email.trim()},
      options: await _authOptions(),
    );
    final data = unwrapApiData(response.data);
    if (data is Map) return User.fromJson(data);
    throw const ApiException(
      code: 'invalid_response',
      message: 'Unexpected profile response.',
    );
  }

  Future<void> requestPasswordReset(String email) async {
    final response = await dio.post(
      '/api/v1/auth/password/reset-request',
      data: {'email': email.trim()},
    );
    unwrapApiData(response.data);
  }

  Future<void> resetPassword({
    required String email,
    required String token,
    required String password,
    required String passwordConfirmation,
  }) async {
    final response = await dio.post(
      '/api/v1/auth/password/reset',
      data: {
        'email': email.trim(),
        'token': token.trim(),
        'password': password,
        'password_confirmation': passwordConfirmation,
      },
    );
    unwrapApiData(response.data);
  }
}
