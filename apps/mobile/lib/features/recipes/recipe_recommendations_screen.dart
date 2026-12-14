import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/errors.dart';
import '../../services/pantry_service.dart';
import '../../services/recommendation_service.dart';
import '../ingredients/ingredient_flow_provider.dart';

/// Recipe recommendations screen (Phase 5).
///
/// Saves selected ingredients to the customer pantry, then fetches
/// recipe recommendations matched against pantry entries.
class RecipeRecommendationsScreen extends ConsumerStatefulWidget {
  const RecipeRecommendationsScreen({super.key});

  @override
  ConsumerState<RecipeRecommendationsScreen> createState() =>
      _RecipeRecommendationsScreenState();
}

class _RecipeRecommendationsScreenState
    extends ConsumerState<RecipeRecommendationsScreen> {
  List<RecipeRecommendation> _recommendations = [];
  bool _isLoading = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadRecommendations();
  }

  Future<void> _loadRecommendations() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final flow = ref.read(ingredientFlowProvider);
      final pantry = ref.read(pantryServiceProvider);
      final recommendation = ref.read(recommendationServiceProvider);

      // Save selected ingredients to pantry so recommendations can match.
      for (final ing in flow.state.selectedIngredients) {
        await pantry.save(
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
          unit: ing.unit,
        );
      }

      final desiredServings = flow.state.adultEquivalents > 0
          ? flow.state.adultEquivalents.round()
          : null;

      final results = await recommendation.fetch(desiredServings: desiredServings);
      if (!mounted) return;
      setState(() {
        _recommendations = results;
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

  void _retry() => _loadRecommendations();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Recommendations'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Column(
        children: [
          if (_isLoading)
            const Expanded(child: Center(child: CircularProgressIndicator()))
          else if (_errorMessage != null)
            _errorState(_errorMessage!, _retry)
          else if (_recommendations.isEmpty)
            const Expanded(
              child: Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.restaurant, size: 64, color: AppTheme.muted),
                    SizedBox(height: 16),
                    Text(
                      'No recipes found.',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.ink,
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      'Try adding more ingredients to your pantry.',
                      style: TextStyle(fontSize: 14, color: AppTheme.muted),
                    ),
                  ],
                ),
              ),
            )
          else
            Expanded(
              child: ListView.builder(
                padding: const EdgeInsets.all(12),
                itemCount: _recommendations.length,
                itemBuilder: (context, index) {
                  final r = _recommendations[index];
                  return _recipeCard(r);
                },
              ),
            ),
        ],
      ),
    );
  }

  Widget _errorState(String message, VoidCallback onRetry) {
    return Expanded(
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: AppTheme.chilliRed),
            const SizedBox(height: 16),
            Text(
              message,
              style: const TextStyle(
                fontSize: 16,
                color: AppTheme.chilliRed,
                fontWeight: FontWeight.w600,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: onRetry,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.terracotta,
                foregroundColor: Colors.white,
              ),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _recipeCard(RecipeRecommendation r) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        onTap: () => context.push('/recipes/${r.id}'),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Match info banner
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              color: _matchColor(r.matchPercent).withValues(alpha: 0.1),
              child: Row(
                children: [
                  Icon(Icons.check_circle_outline,
                      size: 16, color: _matchColor(r.matchPercent)),
                  const SizedBox(width: 6),
                  Text(
                    '${r.matchPercent}% match (${r.matchedCount}/${r.ingredientCount})',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: _matchColor(r.matchPercent),
                    ),
                  ),
                  if (r.missingCount > 0) ...[
                    const SizedBox(width: 8),
                    Icon(Icons.remove_circle_outline,
                        size: 16, color: AppTheme.chilliRed),
                    const SizedBox(width: 4),
                    Text(
                      '${r.missingCount} missing',
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppTheme.chilliRed,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            // Recipe content
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (r.imageUrl != null)
                        ClipRRect(
                          borderRadius: BorderRadius.circular(
                            AppTheme.radiusControl,
                          ),
                          child: Image.network(
                            r.imageUrl!,
                            width: 90,
                            height: 70,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => Container(
                              width: 90,
                              height: 70,
                              color: AppTheme.lightBorder,
                              child: const Icon(Icons.image,
                                  size: 24, color: AppTheme.muted),
                            ),
                          ),
                        ),
                      if (r.imageUrl == null)
                        Container(
                          width: 90,
                          height: 70,
                          color: AppTheme.lightBorder,
                          child: const Icon(Icons.image,
                              size: 24, color: AppTheme.muted),
                        ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              r.name,
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 16,
                                color: AppTheme.ink,
                              ),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            if (r.summary.isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text(
                                r.summary,
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: AppTheme.muted,
                                ),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                            const SizedBox(height: 8),
                            Text(
                              'Servings: ${r.servingsLabel ?? '?'}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppTheme.muted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Color _matchColor(int percent) {
    if (percent >= 75) return AppTheme.forestGreen;
    if (percent >= 40) return AppTheme.terracotta;
    return AppTheme.chilliRed;
  }
}
