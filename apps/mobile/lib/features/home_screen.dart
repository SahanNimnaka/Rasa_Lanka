import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';

/// Customer home screen (Phase 5).
///
/// Entry points for ingredient identification, recipe browsing, and
/// recommendations.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rasa Lanka'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () => context.go('/login'),
            tooltip: 'Logout',
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 16),
            Text(
              'Welcome back',
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    color: AppTheme.ink,
                  ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Discover Sri Lankan recipes from your ingredients.',
              style: TextStyle(fontSize: 14, color: AppTheme.muted),
            ),
            const SizedBox(height: 28),
            // Quick action cards
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 1.6,
              children: [
                _actionCard(
                  context: context,
                  icon: Icons.camera_alt,
                  title: 'Identify Ingredients',
                  subtitle: 'Scan or choose a photo',
                  color: AppTheme.forestGreen,
                  onTap: () => context.push('/ingredients/camera'),
                ),
                _actionCard(
                  context: context,
                  icon: Icons.restaurant_menu,
                  title: 'Recipe Recommendations',
                  subtitle: 'Based on your pantry',
                  color: AppTheme.terracotta,
                  onTap: () => context.push('/recipes/recommendations'),
                ),
                _actionCard(
                  context: context,
                  icon: Icons.explore,
                  title: 'Browse Recipes',
                  subtitle: 'All published recipes',
                  color: AppTheme.terracotta,
                  onTap: () => context.push('/recipes/browse'),
                ),
                _actionCard(
                  context: context,
                  icon: Icons.category,
                  title: 'Categories',
                  subtitle: 'Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin',
                  color: AppTheme.forestGreen,
                  onTap: () => context.push('/recipes/browse'),
                ),
              ],
            ),
            const Spacer(),
            const Text(
              'Six canonical categories: Brinjal, Chicken, Jackfruit, '
              'Parippu, Potato, Pumpkin.',
              style: TextStyle(fontSize: 11, color: AppTheme.muted),
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }

  Widget _actionCard({
    required BuildContext context,
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                ),
                child: Icon(icon, color: color, size: 28),
              ),
              const SizedBox(height: 12),
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                  color: AppTheme.ink,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 6),
              Text(
                subtitle,
                style: const TextStyle(fontSize: 11, color: AppTheme.muted),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
