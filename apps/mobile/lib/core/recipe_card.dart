import 'package:flutter/material.dart';
import 'theme/app_theme.dart';
import 'widgets.dart';
import '../models/recipe.dart';

class RecipeCard extends StatelessWidget {
  final RecipeSummary recipe;
  final VoidCallback onTap;
  final String? bannerText;
  final Color? bannerColor;
  final String? footerText;

  const RecipeCard({
    super.key,
    required this.recipe,
    required this.onTap,
    this.bannerText,
    this.bannerColor,
    this.footerText,
  });

  @override
  Widget build(BuildContext context) {
    final metaParts = <String>[
      if (recipe.metaLabel != null) recipe.metaLabel!,
      if (recipe.timeLabel != null) recipe.timeLabel!,
    ];
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            RecipeImage(
              imageUrl: recipe.imageUrl,
              name: recipe.name,
              height: 150,
              width: double.infinity,
            ),
            if (bannerText != null)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 7,
                ),
                color: (bannerColor ?? AppTheme.forestGreen).withValues(
                  alpha: 0.12,
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.check_circle_outline,
                      size: 16,
                      color: bannerColor ?? AppTheme.forestGreen,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        bannerText!,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: bannerColor ?? AppTheme.forestGreen,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    recipe.name,
                    style: AppTheme.displayStyle(17),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  if (recipe.summary.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(
                      recipe.summary,
                      style: const TextStyle(
                        color: AppTheme.muted,
                        fontSize: 13,
                        height: 1.4,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                  if (metaParts.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(
                          Icons.access_time,
                          size: 14,
                          color: AppTheme.muted,
                        ),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            metaParts.join(' · '),
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppTheme.muted,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ],
                  if (footerText != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      footerText!,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppTheme.chilliRed,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
