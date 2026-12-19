import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../core/theme/app_theme.dart';

/// Primary customer navigation: Home / Search / Saved / Profile.
class MainNavigation extends StatelessWidget {
  const MainNavigation({super.key, required this.currentIndex});

  final int currentIndex;

  static const List<String> _paths = [
    '/home',
    '/recipes/browse',
    '/saved',
    '/profile',
  ];

  /// Keeps Home underneath the other tabs, so Android's back button returns
  /// there instead of closing the app.
  void _open(BuildContext context, int index) {
    if (index == currentIndex) return;
    if (index == 0) {
      context.go(_paths[0]);
    } else if (currentIndex == 0) {
      context.push(_paths[index]);
    } else {
      context.pushReplacement(_paths[index]);
    }
  }

  @override
  Widget build(BuildContext context) {
    return NavigationBar(
      selectedIndex: currentIndex,
      onDestinationSelected: (index) => _open(context, index),
      backgroundColor: Colors.white,
      indicatorColor: AppTheme.sage,
      destinations: const [
        NavigationDestination(
          icon: Icon(Icons.home_outlined),
          selectedIcon: Icon(Icons.home),
          label: 'Home',
        ),
        NavigationDestination(
          icon: Icon(Icons.search_outlined),
          selectedIcon: Icon(Icons.search),
          label: 'Search',
        ),
        NavigationDestination(
          icon: Icon(Icons.favorite_border),
          selectedIcon: Icon(Icons.favorite),
          label: 'Saved',
        ),
        NavigationDestination(
          icon: Icon(Icons.person_outline),
          selectedIcon: Icon(Icons.person),
          label: 'Profile',
        ),
      ],
    );
  }
}
