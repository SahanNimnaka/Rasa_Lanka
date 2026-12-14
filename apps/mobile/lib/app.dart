import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'features/splash_screen.dart';
import 'features/login_screen.dart';
import 'features/register_screen.dart';
import 'features/home_screen.dart';
import 'features/ingredients/ingredient_camera_screen.dart';
import 'features/ingredients/ingredient_recognition_screen.dart';
import 'features/ingredients/ingredient_quantities_screen.dart';
import 'features/ingredients/serving_size_screen.dart';
import 'features/recipes/recipe_recommendations_screen.dart';
import 'features/recipes/recipe_browse_screen.dart';
import 'features/recipes/recipe_detail_screen.dart';
import 'features/recipes/cooking_instructions_screen.dart';

final GoRouter router = GoRouter(
  initialLocation: '/',
  errorBuilder: (context, state) =>
      Scaffold(body: Center(child: Text('Route not found: ${state.uri}'))),
  routes: [
    GoRoute(path: '/', builder: (context, state) => const SplashScreen()),
    GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
    GoRoute(
      path: '/register',
      builder: (context, state) => const RegisterScreen(),
    ),
    GoRoute(path: '/home', builder: (context, state) => const HomeScreen()),
    // Ingredient identification flow (Phases 3-4)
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
      builder: (context, state) => const ServingSizeScreen(),
    ),
    // Recipe discovery and details (Phases 5-6)
    GoRoute(
      path: '/recipes/recommendations',
      builder: (context, state) => const RecipeRecommendationsScreen(),
    ),
    GoRoute(
      path: '/recipes/browse',
      builder: (context, state) => const RecipeBrowseScreen(),
    ),
    GoRoute(
      path: '/recipes/:id',
      builder: (context, state) {
        final id = int.tryParse(state.pathParameters['id'] ?? '');
        if (id == null) {
          return const Scaffold(
            body: Center(child: Text('Invalid recipe ID.')),
          );
        }
        return RecipeDetailScreen(recipeId: id);
      },
    ),
    GoRoute(
      path: '/recipes/:id/cooking',
      builder: (context, state) {
        final id = int.tryParse(state.pathParameters['id'] ?? '');
        if (id == null) {
          return const Scaffold(
            body: Center(child: Text('Invalid recipe ID.')),
          );
        }
        return CookingInstructionsScreen(recipeId: id);
      },
    ),
  ],
);
