import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/recipe.dart';

/// Compact photo-and-text row used by the saved and history lists.
class RecipeRow extends StatelessWidget {
  const RecipeRow({
    super.key,
    required this.recipe,
    required this.onTap,
    this.caption,
    this.trailing,
  });

  final RecipeSummary recipe;
  final VoidCallback onTap;
  final String? caption;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final meta = [
      ?recipe.metaLabel,
      if (recipe.totalMinutes != null) '${recipe.totalMinutes} min',
    ].join(' · ');
    const captionStyle = TextStyle(color: AppTheme.muted, fontSize: 12);
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Row(
            children: [
              RecipeImage(
                imageUrl: recipe.imageUrl,
                name: recipe.name,
                width: 84,
                height: 84,
                borderRadius: BorderRadius.circular(AppTheme.radiusControl),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      recipe.name,
                      style: AppTheme.displayStyle(16),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (meta.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(meta, style: captionStyle),
                    ],
                    if (caption != null) ...[
                      const SizedBox(height: 4),
                      Text(caption!, style: captionStyle),
                    ],
                  ],
                ),
              ),
              trailing ??
                  const Icon(Icons.chevron_right, color: AppTheme.muted),
            ],
          ),
        ),
      ),
    );
  }
}
