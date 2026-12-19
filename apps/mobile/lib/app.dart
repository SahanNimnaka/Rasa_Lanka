import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'core/widgets.dart';
import 'features/about_screen.dart';
import 'features/forgot_password_screen.dart';
import 'features/home_screen.dart';
import 'features/ingredients/ingredient_camera_screen.dart';
import 'features/ingredients/ingredient_quantities_screen.dart';
import 'features/ingredients/ingredient_recognition_screen.dart';
import 'features/ingredients/serving_size_screen.dart';
import 'features/login_screen.dart';
import 'features/onboarding_screen.dart';
import 'features/pantry_screen.dart';
import 'features/preferences_screen.dart';
import 'features/profile_edit_screen.dart';
import 'features/profile_screen.dart';
import 'features/recipes/cooking_instructions_screen.dart';
import 'features/recipes/history_screen.dart';
import 'features/recipes/recipe_browse_screen.dart';
import 'features/recipes/recipe_detail_screen.dart';
import 'features/recipes/recipe_recommendations_screen.dart';
import 'features/recipes/saved_recipes_screen.dart';
import 'features/register_screen.dart';
import 'features/reset_password_screen.dart';
import 'features/settings_screen.dart';
import 'features/splash_screen.dart';
import 'services/auth_provider.dart';

bool _isPublicGuestRoute(String location) {
  if (location == '/home' || location == '/about') return true;
  if (location.startsWith('/recipes/')) return true;
  return false;
}

final routerProvider = Provider<GoRouter>((ref) {
  final auth = ref.read(authProvider);
  return GoRouter(
    initialLocation: '/',
    refreshListenable: auth,
    redirect: (context, state) {
      final location = state.matchedLocation;
      if (!auth.initialized) {
        return location == '/' ? null : '/';
      }
      if (!auth.onboardingSeen && location != '/onboarding') {
        return '/onboarding';
      }
      if (!auth.isLoggedIn) {
        if (location == '/login' ||
            location == '/register' ||
            location == '/forgot-password' ||
            location == '/reset-password' ||
            location == '/onboarding' ||
            location == '/' ||
            _isPublicGuestRoute(location)) {
          return null;
        }
        return '/login';
      }
      if (location == '/login' || location == '/register') {
        return '/home';
      }
      return null;
    },
    errorBuilder: (context, state) => Scaffold(
      appBar: const BackAppBar('Page not found', showBack: false),
      body: EmptyState(
        icon: Icons.explore_off_outlined,
        title: 'Page not found',
        message: 'The page ${state.uri} does not exist.',
        actionLabel: 'Go to home',
        onAction: () => context.go('/home'),
      ),
    ),
    routes: [
      GoRoute(path: '/', builder: (context, state) => const SplashScreen()),
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      GoRoute(
        path: '/register',
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: '/reset-password',
        builder: (context, state) {
          final params = state.uri.queryParameters;
          return ResetPasswordScreen(
            initialEmail: params['email'],
            initialToken: params['token'],
          );
        },
      ),
      GoRoute(path: '/home', builder: (context, state) => const HomeScreen()),
      GoRoute(
        path: '/pantry',
        builder: (context, state) => const PantryScreen(),
      ),
      GoRoute(
        path: '/profile',
        builder: (context, state) => const ProfileScreen(),
      ),
      GoRoute(
        path: '/profile/edit',
        builder: (context, state) => const ProfileEditScreen(),
      ),
      GoRoute(
        path: '/saved',
        builder: (context, state) => const SavedRecipesScreen(),
      ),
      GoRoute(
        path: '/history',
        builder: (context, state) => const HistoryScreen(),
      ),
      GoRoute(
        path: '/preferences',
        builder: (context, state) => const PreferencesScreen(),
      ),
      GoRoute(
        path: '/settings',
        builder: (context, state) => const SettingsScreen(),
      ),
      GoRoute(path: '/about', builder: (context, state) => const AboutScreen()),
      GoRoute(
        path: '/ingredients/camera',
        builder: (context, state) => IngredientCameraScreen(
          autopick: state.uri.queryParameters['autopick'],
        ),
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
      GoRoute(
        path: '/recipes/recommendations',
        builder: (context, state) => RecipeRecommendationsScreen(
          fromPantry: state.uri.queryParameters['source'] == 'pantry',
        ),
      ),
      GoRoute(
        path: '/recipes/browse',
        builder: (context, state) => RecipeBrowseScreen(
          initialCategorySlug: state.uri.queryParameters['category'],
          focusSearch: state.uri.queryParameters['focus'] == 'search',
        ),
      ),
      GoRoute(
        path: '/recipes/:id',
        builder: (context, state) {
          final id = int.tryParse(state.pathParameters['id'] ?? '');
          if (id == null) {
            return Scaffold(
              appBar: const BackAppBar('Recipe'),
              body: EmptyState(
                icon: Icons.restaurant,
                title: 'Invalid recipe',
                message: 'This recipe link is not valid.',
                actionLabel: 'Browse recipes',
                onAction: () => context.push('/recipes/browse'),
              ),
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
            return Scaffold(
              appBar: const BackAppBar('Cooking'),
              body: EmptyState(
                icon: Icons.restaurant,
                title: 'Invalid recipe',
                message: 'This recipe link is not valid.',
                actionLabel: 'Browse recipes',
                onAction: () => context.push('/recipes/browse'),
              ),
            );
          }
          return CookingInstructionsScreen(recipeId: id);
        },
      ),
    ],
  );
});
