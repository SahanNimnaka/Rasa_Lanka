import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:rasa_lanka/features/home_screen.dart';

void main() {
  testWidgets('HomeScreen renders dashboard cards', (tester) async {
    final router = GoRouter(
      initialLocation: '/home',
      routes: [
        GoRoute(path: '/home', builder: (context, state) => const HomeScreen()),
        GoRoute(
          path: '/pantry',
          builder: (context, state) => const Scaffold(body: Text('pantry')),
        ),
        GoRoute(
          path: '/profile',
          builder: (context, state) => const Scaffold(body: Text('profile')),
        ),
        GoRoute(
          path: '/login',
          builder: (context, state) => const Scaffold(body: Text('login')),
        ),
        GoRoute(
          path: '/ingredients/camera',
          builder: (context, state) => const Scaffold(body: Text('camera')),
        ),
        GoRoute(
          path: '/recipes/recommendations',
          builder: (context, state) => const Scaffold(body: Text('rec')),
        ),
        GoRoute(
          path: '/recipes/browse',
          builder: (context, state) => const Scaffold(body: Text('browse')),
        ),
      ],
    );

    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      ProviderScope(child: MaterialApp.router(routerConfig: router)),
    );
    await tester.pumpAndSettle();

    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Identify Ingredients'), findsOneWidget);
    expect(find.text('Recipe Recommendations'), findsOneWidget);
    expect(find.text('Browse Recipes'), findsOneWidget);
    expect(find.text('Categories'), findsOneWidget);
  });
}
