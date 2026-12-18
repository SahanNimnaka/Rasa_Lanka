import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/auth_session.dart';
import '../../core/theme/app_theme.dart';
import 'saved_recipes_provider.dart';

/// Filled/outline heart backed by the real saved-recipes endpoint.
class SaveRecipeButton extends ConsumerWidget {
  const SaveRecipeButton({
    super.key,
    required this.recipeId,
    this.onImage = false,
    this.size = 24,
  });

  final int recipeId;
  final bool onImage;
  final double size;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final savedState = ref.watch(savedRecipesProvider);
    final saved = savedState.isSaved(recipeId);
    final foreground = onImage ? Colors.white : AppTheme.chilliRed;

    return IconButton(
      icon: Icon(
        saved ? Icons.favorite : Icons.favorite_border,
        color: saved ? (onImage ? Colors.white : AppTheme.chilliRed) : foreground,
        size: size,
      ),
      tooltip: saved ? 'Remove from saved' : 'Save recipe',
      onPressed: () async {
        if (!(await isAuthenticated())) {
          if (context.mounted) context.go('/login');
          return;
        }
        try {
          await ref
              .read(savedRecipesProvider.notifier)
              .toggle(recipeId, isSaved: !saved);
        } catch (_) {
          if (!context.mounted) return;
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Could not update saved recipes.')),
          );
        }
      },
    );
  }
}
