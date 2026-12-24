import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../services/auth_provider.dart';
import 'saved_recipes_provider.dart';

/// Filled/outline heart backed by the real saved-recipes endpoint.
class SaveRecipeButton extends ConsumerWidget {
  const SaveRecipeButton({
    super.key,
    required this.recipeId,
    required this.recipeName,
    this.onImage = false,
  });

  final int recipeId;
  final String recipeName;

  /// Adds a white disc so the heart stays visible over a photo.
  final bool onImage;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final saved = ref.watch(
      savedRecipesProvider.select((state) => state.isSaved(recipeId)),
    );

    return IconButton(
      style: onImage
          ? IconButton.styleFrom(
              backgroundColor: Colors.white.withValues(alpha: 0.94),
            )
          : null,
      isSelected: saved,
      // The heart springs in when it fills, and eases out when it empties.
      icon: AnimatedSwitcher(
        duration: const Duration(milliseconds: 450),
        switchInCurve: Curves.elasticOut,
        switchOutCurve: Curves.easeIn,
        transitionBuilder: (child, animation) =>
            ScaleTransition(scale: animation, child: child),
        child: Icon(
          saved ? Icons.favorite : Icons.favorite_border,
          key: ValueKey(saved),
        ),
      ),
      color: AppTheme.chilliRed,
      iconSize: 22,
      tooltip: saved
          ? 'Remove $recipeName from saved recipes'
          : 'Save $recipeName',
      onPressed: () => _toggle(context, ref, saved),
    );
  }

  Future<void> _toggle(BuildContext context, WidgetRef ref, bool saved) async {
    final messenger = ScaffoldMessenger.of(context);
    if (!ref.read(authProvider).isLoggedIn) {
      final router = GoRouter.of(context);
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            content: const Text('Log in to save recipes.'),
            action: SnackBarAction(
              label: 'Log in',
              onPressed: () => router.push('/login'),
            ),
          ),
        );
      return;
    }
    try {
      await ref
          .read(savedRecipesProvider.notifier)
          .setSaved(recipeId, saved: !saved);
    } catch (_) {
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(content: Text('Could not update saved recipes.')),
        );
    }
  }
}
