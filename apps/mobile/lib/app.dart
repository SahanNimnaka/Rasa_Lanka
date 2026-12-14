import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'features/splash_screen.dart';
import 'features/login_screen.dart';
import 'features/register_screen.dart';
import 'features/home_screen.dart';
import 'features/ingredients/ingredient_camera_screen.dart';
import 'features/ingredients/ingredient_recognition_screen.dart';
import 'features/ingredients/ingredient_quantities_screen.dart';
import 'features/ingredients/serving_size_screen_stub.dart';

final GoRouter router = GoRouter(
  initialLocation: '/',
  errorBuilder: (context, state) => Scaffold(
    body: Center(child: Text('Route not found: ${state.uri}')),
  ),
  routes: [
    GoRoute(
      path: '/',
      builder: (context, state) => const SplashScreen(),
    ),
    GoRoute(
      path: '/login',
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: '/register',
      builder: (context, state) => const RegisterScreen(),
    ),
    GoRoute(
      path: '/home',
      builder: (context, state) => const HomeScreen(),
    ),
    // Ingredient identification flow (Phase 3)
    GoRoute(
      path: '/ingredients/camera',
      builder: (context, state) => const IngredientCameraScreen(),
    ),
    GoRoute(
      path: '/ingredients/recognition',
      builder: (context, state) => const IngredientRecognitionScreen(),
    ),
    GoRoute(
      path: '/ingredients/quantities',
      builder: (context, state) => const IngredientQuantitiesScreen(),
    ),
    GoRoute(
      path: '/ingredients/serving-size',
      builder: (context, state) => const ServingSizeScreenStub(),
    ),
  ],
);
