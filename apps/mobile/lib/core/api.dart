import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'errors.dart';

const String apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:8000',
);

const String kTokenKey = 'rasa_lanka_mobile_token';

final Dio dio = Dio(BaseOptions(baseUrl: apiBaseUrl));

Future<Map<String, String>> authHeaders() async {
  final storage = const FlutterSecureStorage();
  final token = await storage.read(key: kTokenKey);
  if (token != null && token.isNotEmpty) {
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
  }
  return data;
}
