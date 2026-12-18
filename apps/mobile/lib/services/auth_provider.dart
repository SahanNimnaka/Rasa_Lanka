import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
// ignore: implementation_imports
import 'package:flutter_riverpod/src/providers/legacy/change_notifier_provider.dart';
import '../core/api.dart';
import '../models/user.dart';
import 'auth_service.dart';

class AuthNotifier extends ChangeNotifier {
  final AuthService _service;

  AuthNotifier(this._service);

  User? _user;
  String? _token;
  bool _initialized = false;
  bool _onboardingSeen = false;

  User? get user => _user;
  bool get isLoggedIn => _token != null && _token!.isNotEmpty;
  bool get initialized => _initialized;
  bool get onboardingSeen => _onboardingSeen;

  Future<void> restore() async {
    if (_initialized) return;
    _onboardingSeen = await readOnboardingSeen();
    _token = await readToken();
    if (_token != null) {
      try {
        _user = await _service.getProfile();
      } catch (_) {
        await deleteToken();
        _token = null;
        _user = null;
      }
    }
    _initialized = true;
    notifyListeners();
  }

  Future<User> login(String email, String password) async {
    final user = await _service.login(email, password);
    _token = await readToken();
    _user = user;
    _initialized = true;
    notifyListeners();
    return user;
  }

  Future<User> registerAndLogin({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
  }) async {
    final user = await _service.registerAndLogin(
      name: name,
      email: email,
      password: password,
      passwordConfirmation: passwordConfirmation,
    );
    _token = await readToken();
    _user = user;
    _initialized = true;
    notifyListeners();
    return user;
  }

  Future<void> logout() async {
    await _service.logout();
    _token = null;
    _user = null;
    notifyListeners();
  }

  void updateUser(User user) {
    _user = user;
    notifyListeners();
  }

  Future<void> markOnboardingSeen() async {
    _onboardingSeen = true;
    await writeOnboardingSeen();
    notifyListeners();
  }
}

final authServiceProvider = Provider<AuthService>((ref) => AuthService());

final authProvider = ChangeNotifierProvider<AuthNotifier>((ref) {
  return AuthNotifier(ref.read(authServiceProvider));
});
