import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../core/api.dart';
import '../core/errors.dart';
import '../models/user.dart';

Future<void> saveToken(String token) async {
  const storage = FlutterSecureStorage();
  await storage.write(key: kTokenKey, value: token);
}

Future<void> clearToken() async {
  const storage = FlutterSecureStorage();
  await storage.delete(key: kTokenKey);
}

class AuthService {
  Future<User?> login(String email, String password) async {
    final response = await dio.post(
      '/api/v1/auth/mobile/login',
      data: {'email': email, 'password': password},
      options: Options(headers: await authHeaders()),
    );
    final data = unwrapApiData(response.data);
    if (data is Map && data['access_token'] is String) {
      await saveToken(data['access_token'] as String);
      return User.fromJson(data['user'] as Map? ?? const {});
    }
    return null;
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
        'name': name,
        'email': email,
        'password': password,
        'password_confirmation': passwordConfirmation,
      },
      options: Options(headers: await authHeaders()),
    );
    final data = unwrapApiData(response.data);
    if (data is Map) {
      return User.fromJson(data);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Unexpected register response',
    );
  }

  Future<void> logout() async {
    await dio.post(
      '/api/v1/auth/logout',
      options: Options(headers: await authHeaders()),
    );
    await clearToken();
  }

  Future<User> getProfile() async {
    final response = await dio.get(
      '/api/v1/auth/me',
      options: Options(headers: await authHeaders()),
    );
    final data = unwrapApiData(response.data);
    if (data is Map) {
      return User.fromJson(data);
    }
    throw ApiException(
      code: 'invalid_response',
      message: 'Unexpected profile response',
    );
  }
}
