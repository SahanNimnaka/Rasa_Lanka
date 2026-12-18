import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'api.dart';

Future<bool> isAuthenticated() async {
  const storage = FlutterSecureStorage();
  final token = await storage.read(key: kTokenKey);
  return token != null && token.isNotEmpty;
}
