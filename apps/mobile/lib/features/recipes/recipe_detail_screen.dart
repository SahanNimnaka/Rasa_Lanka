import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../core/theme/app_theme.dart';
import '../../core/errors.dart';
import '../../models/recipe.dart';
import '../../services/catalog_service.dart';
import '../ingredients/ingredient_flow_provider.dart';

/// Recipe details screen (Phase 6).
///
/// Displays full recipe information with original and scaled ingredient
/// quantities, media, and cooking navigation.
class RecipeDetailScreen extends ConsumerStatefulWidget {
  final int recipeId;

  const RecipeDetailScreen({super.key, required this.recipeId});

  @override
  ConsumerState<RecipeDetailScreen> createState() => _RecipeDetailScreenState();
}

class _RecipeDetailScreenState extends ConsumerState<RecipeDetailScreen> {
  RecipeDetail? _recipe;
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadRecipe();
  }

  Future<void> _loadRecipe() async {
    try {
      final recipe = await ref.read(catalogServiceProvider).fetchRecipe(widget.recipeId);
      if (!mounted) return;
      setState(() {
        _recipe = recipe;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        if (e is ApiException) {
          _errorMessage = e.message;
        } else {
          _errorMessage = e.toString();
        }
      });
    }
  }

  double get _adultEquivalents =>
      ref.read(ingredientFlowProvider).state.adultEquivalents;

  double get _baseServings {
    final text = _recipe?.baseServings;
    if (text == null) return 1.0;
    final parsed = double.tryParse(text);
    return (parsed != null && parsed > 0) ? parsed : 1.0;
  }

  void _viewImage(String url) {
    // Open image full-screen (simple dialog).
    showDialog(
      context: context,
      builder: (dialogContext) => Dialog(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CachedNetworkImage(
              imageUrl: url,
              width: double.infinity,
              height: 300,
              fit: BoxFit.cover,
            ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Recipe'), backgroundColor: AppTheme.forestGreen),
        body: const Center(child: CircularProgressIndicator()),
      );
    }
    if (_errorMessage != null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Recipe'), backgroundColor: AppTheme.forestGreen),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 64, color: AppTheme.chilliRed),
              const SizedBox(height: 16),
              Text(_errorMessage!,
                  style: const TextStyle(color: AppTheme.chilliRed, fontSize: 16)),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () {
                  setState(() {
                    _isLoading = true;
                    _errorMessage = null;
                  });
                  _loadRecipe();
                },
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }
    final recipe = _recipe!;
    final images = recipe.images ?? [];
    final media = recipe.sources ?? [];

    return Scaffold(
      appBar: AppBar(
        title: Text(recipe.name, maxLines: 1, overflow: TextOverflow.ellipsis),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Hero image
            if (recipe.imageUrl != null)
              GestureDetector(
                onTap: () => _viewImage(recipe.imageUrl!),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                  child: CachedNetworkImage(
                    imageUrl: recipe.imageUrl!,
                    width: double.infinity,
                    height: 220,
                    fit: BoxFit.cover,
                  ),
                ),
              ),
            const SizedBox(height: 16),
            // Title and category
            Text(
              recipe.name,
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    color: AppTheme.ink,
                  ),
            ),
            if (recipe.servingsLabel != null) ...[
              const SizedBox(height: 6),
              Text(
                'Servings: ${recipe.servingsLabel} (base: ${recipe.baseServings ?? '?'})',
                style: const TextStyle(fontSize: 13, color: AppTheme.muted),
              ),
            ],
            const SizedBox(height: 12),
            if (recipe.summary.isNotEmpty) ...[
              Text(
                recipe.summary,
                style: const TextStyle(fontSize: 15, color: AppTheme.ink, height: 1.5),
              ),
              const SizedBox(height: 16),
            ],
            // Time info
            if (recipe.prepMinutes != null || recipe.cookMinutes != null)
              Row(
                children: [
                  if (recipe.prepMinutes != null)
                    _timeChip('Prep', '${recipe.prepMinutes} min'),
                  if (recipe.cookMinutes != null)
                    _timeChip('Cook', '${recipe.cookMinutes} min'),
                  if (recipe.totalMinutes != null)
                    _timeChip('Total', '${recipe.totalMinutes} min'),
                ],
              ),
            const SizedBox(height: 20),
            // Ingredients with scaling
            Text(
              'Ingredients',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: AppTheme.ink,
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              'Adult equivalents: ${_adultEquivalents.toStringAsFixed(1)}',
              style: const TextStyle(fontSize: 13, color: AppTheme.muted),
            ),
            const SizedBox(height: 12),
            ...recipe.ingredients.map((ing) => _ingredientRow(ing)).toList(),
            const SizedBox(height: 24),
            // Additional images
            if (images.isNotEmpty) ...[
              Text(
                'More Images',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  color: AppTheme.ink,
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 100,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: images.length,
                  itemBuilder: (context, index) {
                    final img = images[index];
                    final url = img['url']?.toString() ?? '';
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: GestureDetector(
                        onTap: () => _viewImage(url),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                          child: CachedNetworkImage(
                            imageUrl: url,
                            width: 100,
                            height: 100,
                            fit: BoxFit.cover,
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 20),
            ],
            // Videos / media
            if (media.isNotEmpty) ...[
              Text(
                'Media',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  color: AppTheme.ink,
                ),
              ),
              const SizedBox(height: 8),
              ...media.map((m) {
                final type = m['media_type']?.toString() ?? '';
                final url = m['url']?.toString() ?? '';
                final title = m['title']?.toString() ?? '';
                if (type == 'video') {
                  return _videoTile(url, title);
                }
                return _imageTile(url, title);
              }).toList(),
              const SizedBox(height: 24),
            ],
            // Cooking instructions entry
            if (recipe.instructions.isNotEmpty)
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton.icon(
                  onPressed: () => context.push('/recipes/${recipe.id}/cooking'),
                  icon: const Icon(Icons.restaurant_menu),
                  label: const Text('Start Cooking Instructions'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.terracotta,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                    ),
                  ),
                ),
              ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _timeChip(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: AppTheme.warmCream,
          borderRadius: BorderRadius.circular(AppTheme.radiusControl),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.access_time, size: 14, color: AppTheme.forestGreen),
            const SizedBox(width: 4),
            Text('$label: $value',
                style: const TextStyle(
                    fontSize: 11,
                    color: AppTheme.forestGreen,
                    fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }

  Widget _ingredientRow(RecipeIngredient ing) {
    final scaled = ing.scaleQuantity(
      adultEquivalents: _adultEquivalents,
      baseServings: _baseServings,
    );
    final hasScaled = scaled != null && _adultEquivalents > 0;

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Order number
          Container(
            width: 20,
            height: 20,
            decoration: BoxDecoration(
              color: AppTheme.sage,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Text(
                '${ing.order}',
                style: const TextStyle(
                  fontSize: 11,
                  color: AppTheme.forestGreen,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  ing.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    color: AppTheme.ink,
                    fontSize: 14,
                  ),
                ),
                const SizedBox(height: 2),
                Row(
                  children: [
                    // Original quantity
                    Text(
                      '${ing.originalQuantityText ?? ''} ${ing.originalUnitText ?? ''}'.trim(),
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppTheme.muted,
                      ),
                    ),
                    if (hasScaled) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.forestGreen.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          '≈ ${scaled['scaled_value']?.toStringAsFixed(1)} ${(scaled['unit'] as Map?)?['symbol'] ?? scaled['original_unit_text'] ?? ''}'.trim().isNotEmpty
                              ? '≈ ${scaled['scaled_value']?.toStringAsFixed(1)} ${(scaled['unit'] as Map?)?['symbol'] ?? scaled['original_unit_text'] ?? ''}'
                              : 'scaled',
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppTheme.forestGreen,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ],
                  ),
                 ],
                ),
              ),
            ],
          ),
        );
  }

  Widget _imageTile(String url, String title) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: ClipRRect(
          borderRadius: BorderRadius.circular(AppTheme.radiusControl),
          child: CachedNetworkImage(
            imageUrl: url,
            width: 50,
            height: 50,
            fit: BoxFit.cover,
          ),
        ),
        title: Text(title,
            style: const TextStyle(fontSize: 13, color: AppTheme.ink)),
        trailing: const Icon(Icons.chevron_right, size: 18),
        onTap: () => _viewImage(url),
      ),
    );
  }

  Widget _videoTile(String url, String title) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: const Icon(Icons.play_circle, color: AppTheme.terracotta, size: 32),
        title: Text(title,
            style: const TextStyle(fontSize: 13, color: AppTheme.ink)),
        subtitle: Text(url,
            style: const TextStyle(fontSize: 11, color: AppTheme.muted),
            maxLines: 1,
            overflow: TextOverflow.ellipsis),
        trailing: const Icon(Icons.chevron_right, size: 18),
        onTap: () {
          // Open external video player for external URLs, or show inline for
          // stored media.
          if (url.startsWith('http')) {
            // External video (YouTube, Vimeo, etc.) — open in browser.
            showDialog(
              context: context,
              builder: (dialogContext) => AlertDialog(
                title: const Text('Open Video'),
                content: Text(
                    'This video is hosted externally. Open it in your browser?'),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(dialogContext),
                    child: const Text('Cancel'),
                  ),
                  TextButton(
                    onPressed: () {
                      Navigator.pop(dialogContext);
                      // Note: url_launcher not added as a dependency; show URL
                      // for the customer to copy.
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text('Video URL: $url'),
                          duration: const Duration(seconds: 5),
                        ),
                      );
                    },
                    child: const Text('Copy URL'),
                  ),
                ],
              ),
            );
          } else {
            _viewImage(url);
          }
        },
      ),
    );
  }
}
