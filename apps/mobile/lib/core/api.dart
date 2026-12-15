import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'errors.dart';

const String apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:8000',
);

const String kTokenKey = 'rasa_lanka_mobile_token';
const String kOnboardingSeenKey = 'rasa_lanka_onboarding_seen_v1';

const FlutterSecureStorage secureStorage = FlutterSecureStorage();

final Dio dio = Dio(
  BaseOptions(
    baseUrl: apiBaseUrl,
    connectTimeout: const Duration(seconds: 15),
    sendTimeout: const Duration(seconds: 60),
    receiveTimeout: const Duration(seconds: 60),
  ),
);

Future<String?> readToken() async {
  try {
    final token = await secureStorage.read(key: kTokenKey);
    if (token != null && token.isNotEmpty) return token;
  } catch (_) {}
  return null;
}

Future<void> writeToken(String token) async {
  await secureStorage.write(key: kTokenKey, value: token);
}

Future<void> deleteToken() async {
  try {
    await secureStorage.delete(key: kTokenKey);
  } catch (_) {}
}

Future<bool> readOnboardingSeen() async {
  try {
    return await secureStorage.read(key: kOnboardingSeenKey) == 'true';
  } catch (_) {
    return false;
  }
}

Future<void> writeOnboardingSeen() async {
  try {
    await secureStorage.write(key: kOnboardingSeenKey, value: 'true');
  } catch (_) {}
}

Future<Map<String, String>> authHeaders() async {
  final token = await readToken();
  if (token != null) {
    return {'Authorization': 'Bearer $token'};
  }
  return <String, String>{};
}

dynamic unwrapApiData(dynamic data) {
  if (data is Map) {
    if (data['success'] == true) {
      return data['data'];
    }
    if (data['success'] == false) {
      throw ApiException.fromJson(data);
    }
    if (data.length == 1 && data.containsKey('data')) {
      return data['data'];
    }
  }
  return data;
}

String? assetFileName(String path) {
  final normalized = path.replaceAll('\\', '/');
  final parts = normalized.split('/').where((p) => p.isNotEmpty).toList();
  return parts.isEmpty ? null : parts.last;
}
