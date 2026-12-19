import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/portion_scaling.dart';
import '../../core/recipe_card.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../services/pantry_service.dart';
import '../../services/recommendation_service.dart';
import '../ingredients/ingredient_flow_provider.dart';
import 'save_recipe_button.dart';

class RecipeRecommendationsScreen extends ConsumerStatefulWidget {
  final bool fromPantry;

  const RecipeRecommendationsScreen({super.key, this.fromPantry = false});

  @override
  ConsumerState<RecipeRecommendationsScreen> createState() =>
      _RecipeRecommendationsScreenState();
}

class _RecipeRecommendationsScreenState
    extends ConsumerState<RecipeRecommendationsScreen> {
  List<RecipeRecommendation> _recommendations = const [];
  bool _isLoading = true;
  bool _highMatchOnly = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final flow = ref.read(ingredientFlowProvider).state;
      if (!widget.fromPantry && flow.selectedIngredients.isNotEmpty) {
        final pantry = ref.read(pantryServiceProvider);
        final failures = <String>[];
        for (final item in flow.selectedIngredients) {
          try {
            await pantry.save(
              ingredientId: item.ingredientId,
              quantity: item.quantity,
              unit: item.unit,
            );
          } catch (_) {
            failures.add(item.ingredientName);
          }
        }
        if (failures.isNotEmpty) {
          throw ApiException(
            code: 'pantry_save_failed',
            message:
                'Could not save ${failures.join(', ')} to your pantry. Check your connection and try again.',
          );
        }
      }
      final results = await ref
          .read(recommendationServiceProvider)
          .fetchForServings(adultEquivalents: flow.adultEquivalents);
      if (!mounted) return;
      setState(() {
        _recommendations = results;
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = friendlyError(error);
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(ingredientFlowProvider).state;
    final filtered = _highMatchOnly
        ? _recommendations.where((r) => r.matchPercent >= 80).toList()
        : _recommendations;
    final subtitle = widget.fromPantry
        ? 'Matched against your pantry'
        : flow.selectedIngredients.isEmpty
        ? 'Matched against your pantry'
        : 'Matched against ${flow.selectedIngredients.length} selected ${flow.selectedIngredients.length == 1 ? 'ingredient' : 'ingredients'}'
              '${flow.participantTotal > 0 ? ' · cooking for about ${formatAdultPortions(flow.adultEquivalents)} adult ${flow.adultEquivalents == 1 ? 'portion' : 'portions'}' : ''}';

    return Scaffold(
      appBar: const BackAppBar('Recommended Recipes'),
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(subtitle, style: const TextStyle(color: AppTheme.muted)),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      FilterChip(
                        label: const Text('High match (80% or more)'),
                        selected: _highMatchOnly,
                        onSelected: (value) =>
                            setState(() => _highMatchOnly = value),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: _isLoading
                  ? const LoadingView(message: 'Finding recipes for you…')
                  : _errorMessage != null
                  ? FullErrorState(message: _errorMessage!, onRetry: _load)
                  : filtered.isEmpty
                  ? EmptyState(
                      icon: Icons.restaurant_menu,
                      title: _highMatchOnly
                          ? 'No high-match recipes'
                          : 'No recipes found',
                      message: _highMatchOnly
                          ? 'Turn off the high-match filter to see all recommendations.'
                          : 'Try choosing different ingredients.',
                      actionLabel: 'Choose ingredients',
                      onAction: () => context.push('/ingredients/camera'),
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
                        itemCount: filtered.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 16),
                        itemBuilder: (context, index) {
                          final recipe = filtered[index];
                          final matchColor = recipe.matchPercent >= 75
                              ? AppTheme.forestGreen
                              : recipe.matchPercent >= 40
                              ? AppTheme.terracotta
                              : AppTheme.chilliRed;
                          return RecipeCard(
                            recipe: recipe,
                            imageAction: SaveRecipeButton(
                              recipeId: recipe.id,
                              recipeName: recipe.name,
                              onImage: true,
                            ),
                            bannerText:
                                '${recipe.matchPercent}% match (${recipe.matchedCount}/${recipe.ingredientCount})',
                            bannerColor: matchColor,
                            footerText: recipe.missingNames.isEmpty
                                ? null
                                : 'Missing: ${recipe.missingNames.take(4).join(', ')}',
                            onTap: () => context.push('/recipes/${recipe.id}'),
                          );
                        },
                      ),
                    ),
            ),
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 16),
              child: Text(
                'Recipes are ranked by how many of their listed ingredients are in your pantry.',
                style: TextStyle(color: AppTheme.muted, fontSize: 12),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
