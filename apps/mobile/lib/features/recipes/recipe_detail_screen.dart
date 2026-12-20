import 'dart:async';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/nutrition_panel.dart';
import '../../core/portion_scaling.dart';
import '../../core/recipe_media_panel.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/recipe.dart';
import '../../services/auth_provider.dart';
import '../../services/catalog_service.dart';
import '../../services/user_recipes_service.dart';
import '../ingredients/ingredient_flow_provider.dart';
import 'save_recipe_button.dart';

enum _Tab { ingredients, instructions, video }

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
  _Tab _tab = _Tab.ingredients;
  int _selectedImageIndex = 0;

  @override
  void initState() {
    super.initState();
    _loadRecipe();
  }

  Future<void> _loadRecipe() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final recipe = await ref
          .read(catalogServiceProvider)
          .fetchRecipe(widget.recipeId);
      if (!mounted) return;
      setState(() {
        _recipe = recipe;
        _isLoading = false;
      });
      if (ref.read(authProvider).isLoggedIn) {
        // Best-effort: failures are swallowed by the service.
        unawaited(
          ref.read(userRecipesServiceProvider).recordViewThrottled(recipe.id),
        );
      }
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
    if (_isLoading) {
      return const Scaffold(
        appBar: BackAppBar('Recipe'),
        body: LoadingView(message: 'Loading recipe…'),
      );
    }
    if (_errorMessage != null || _recipe == null) {
      return Scaffold(
        appBar: const BackAppBar('Recipe'),
        body: FullErrorState(
          message: _errorMessage ?? 'This recipe could not be loaded.',
          onRetry: _loadRecipe,
        ),
      );
    }
    final recipe = _recipe!;
    final flow = ref.watch(ingredientFlowProvider).state;
    final scale = recipePortionScale(
      baseServings: recipe.baseServings,
      yieldBasis: recipe.yieldBasis,
      adultPortions: flow.adultEquivalents,
    );
    final haveIds = flow.selectedIngredients.map((e) => e.ingredientId).toSet();
    final haveCount = recipe.ingredients
        .where(
          (line) =>
              line.ingredientId != null && haveIds.contains(line.ingredientId),
        )
        .length;
    final anySpice = recipe.ingredients.any(
      (line) =>
          scaleIngredientLine(line, scale).isSpice &&
          scaleIngredientLine(line, scale).treatment == LineTreatment.scaled,
    );
    final heroUrl = _heroImageUrl(recipe);

    return Scaffold(
      appBar: BackAppBar(
        recipe.name,
        actions: [
          SaveRecipeButton(recipeId: recipe.id, recipeName: recipe.name),
          TextButton(
            onPressed: () => context.push('/recipes/${recipe.id}/cooking'),
            child: const Text('Cook'),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Stack(
                children: [
                  RecipeImage(
                    imageUrl: heroUrl,
                    name: recipe.name,
                    height: 240,
                    width: double.infinity,
                  ),
                  if (recipe.imageUrl == null && recipe.imageItems.isEmpty)
                    const Positioned(
                      left: 12,
                      bottom: 12,
                      child: _Badge('Representative photo'),
                    ),
                ],
              ),
            ),
            if (recipe.imageItems.length > 1) ...[
              const SizedBox(height: 10),
              SizedBox(
                height: 64,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: recipe.imageItems.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 8),
                  itemBuilder: (context, index) {
                    final item = recipe.imageItems[index];
                    final selected = index == _selectedImageIndex;
                    return GestureDetector(
                      onTap: () => setState(() => _selectedImageIndex = index),
                      child: Container(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: selected
                                ? AppTheme.terracotta
                                : AppTheme.lightBorder,
                            width: selected ? 2 : 1,
                          ),
                        ),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: CachedNetworkImage(
                            imageUrl: item.url,
                            width: 86,
                            height: 64,
                            fit: BoxFit.cover,
                            errorWidget: (_, _, _) =>
                                imagePlaceholder(width: 86, height: 64),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
            const SizedBox(height: 18),
            if (recipe.categoryName != null) ...[
              Align(
                alignment: Alignment.centerLeft,
                child: ActionChip(
                  avatar: const Icon(
                    Icons.sell_outlined,
                    size: 16,
                    color: AppTheme.forestGreen,
                  ),
                  label: Text(recipe.categoryName!),
                  onPressed: recipe.categorySlug == null
                      ? null
                      : () => context.push(
                          '/recipes/browse?category=${recipe.categorySlug}',
                        ),
                ),
              ),
              const SizedBox(height: 12),
            ],
            Text(recipe.name, style: AppTheme.displayStyle(30)),
            if (recipe.originLabel != null) ...[
              const SizedBox(height: 6),
              Text(
                recipe.originLabel!,
                style: const TextStyle(color: AppTheme.muted),
              ),
            ],
            const SizedBox(height: 10),
            Wrap(
              spacing: 16,
              runSpacing: 6,
              children: [
                if (recipe.totalMinutes != null)
                  _meta(Icons.access_time, '${recipe.totalMinutes} min total')
                else if (recipe.prepMinutes != null ||
                    recipe.cookMinutes != null)
                  _meta(
                    Icons.access_time,
                    [
                      if (recipe.prepMinutes != null)
                        '${recipe.prepMinutes} min prep',
                      if (recipe.cookMinutes != null)
                        '${recipe.cookMinutes} min cook',
                    ].join(' · '),
                  ),
                if (recipe.servingsLabel != null)
                  _meta(Icons.people_outline, recipe.servingsLabel!),
              ],
            ),
            if (recipe.summary.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(
                recipe.summary,
                style: const TextStyle(height: 1.55, fontSize: 15),
              ),
            ],
            if (recipe.prepMinutes != null ||
                recipe.cookMinutes != null ||
                recipe.totalMinutes != null) ...[
              const SizedBox(height: 18),
              _factsCard(recipe),
            ],
            if (recipe.nutrition != null) ...[
              const SizedBox(height: 18),
              NutritionPanel(nutrition: recipe.nutrition!),
            ],
            const SizedBox(height: 18),
            _portionNote(recipe, flow, scale),
            const SizedBox(height: 20),
            _tabs(),
            const SizedBox(height: 18),
            if (_tab == _Tab.ingredients) ...[
              Text(
                'You have $haveCount of ${recipe.ingredients.length} listed ingredients.',
                style: const TextStyle(color: AppTheme.muted),
              ),
              const SizedBox(height: 4),
              const Text(
                'Tap an ingredient to see details.',
                style: TextStyle(color: AppTheme.muted, fontSize: 13),
              ),
              if (anySpice) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.sage.withValues(alpha: 0.6),
                    borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                  ),
                  child: const Row(
                    children: [
                      Icon(
                        Icons.info_outline,
                        color: AppTheme.forestGreen,
                        size: 18,
                      ),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Cooking for children? Consider using less chilli and pepper.',
                          style: TextStyle(fontSize: 13),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 14),
              ...recipe.ingredients.map(
                (line) => _ingredientRow(line, scale, flow),
              ),
            ] else if (_tab == _Tab.instructions)
              ..._instructionsList(recipe)
            else
              RecipeMediaPanel(
                recipeName: recipe.name,
                media: recipe.media,
                onShowInstructions: () =>
                    setState(() => _tab = _Tab.instructions),
              ),
            if (recipe.sourceItems.isNotEmpty) ...[
              const SizedBox(height: 26),
              Text('Recipe sources', style: AppTheme.displayStyle(20)),
              const SizedBox(height: 12),
              for (final source in recipe.sourceItems)
                Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const Icon(
                      Icons.description_outlined,
                      color: AppTheme.forestGreen,
                    ),
                    title: Text(
                      source.title.isEmpty ? 'Recipe source' : source.title,
                    ),
                    trailing: TextButton(
                      onPressed: () => openExternalUrl(context, source.url),
                      child: const Text('View source'),
                    ),
                  ),
                ),
            ],
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: () => context.push('/recipes/${recipe.id}/cooking'),
              icon: const Icon(Icons.restaurant_menu),
              label: const Text('Start Cooking'),
            ),
          ],
        ),
      ),
    );
  }

  String? _heroImageUrl(RecipeDetail recipe) {
    if (recipe.imageUrl != null && recipe.imageUrl!.isNotEmpty) {
      return recipe.imageUrl;
    }
    if (recipe.imageItems.isNotEmpty) {
      final index = _selectedImageIndex.clamp(0, recipe.imageItems.length - 1);
      return recipe.imageItems[index].url;
    }
    return null;
  }

  Widget _meta(IconData icon, String text) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 16, color: AppTheme.muted),
        const SizedBox(width: 5),
        Text(
          text,
          style: const TextStyle(
            color: AppTheme.muted,
            fontSize: 13,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }

  Widget _factsCard(RecipeDetail recipe) {
    final facts = <(String, String?)>[
      (
        'Preparation',
        recipe.prepMinutes == null ? null : '${recipe.prepMinutes} min',
      ),
      (
        'Cooking',
        recipe.cookMinutes == null ? null : '${recipe.cookMinutes} min',
      ),
      (
        'Total',
        recipe.totalMinutes == null ? null : '${recipe.totalMinutes} min',
      ),
    ].where((fact) => fact.$2 != null).toList();
    if (facts.isEmpty) return const SizedBox.shrink();
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Row(
          children: [
            for (var i = 0; i < facts.length; i++) ...[
              if (i > 0)
                Container(width: 1, height: 36, color: AppTheme.lightBorder),
              Expanded(
                child: Column(
                  children: [
                    Text(
                      facts[i].$2!,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 15,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      facts[i].$1,
                      style: const TextStyle(
                        color: AppTheme.muted,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _portionNote(
    RecipeDetail recipe,
    IngredientFlowState flow,
    PortionScale? scale,
  ) {
    if (scale == null) {
      if (flow.adultEquivalents > 0) {
        return Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppTheme.sage.withValues(alpha: 0.6),
            borderRadius: BorderRadius.circular(AppTheme.radiusCard),
          ),
          child: Text(
            'Quantities are shown as written for this recipe.${recipe.servingsLabel != null ? ' Original recipe: ${recipe.servingsLabel}.' : ''}',
            style: const TextStyle(height: 1.45, fontSize: 13),
          ),
        );
      }
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppTheme.sage.withValues(alpha: 0.6),
          borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Ingredient amounts below are for the original recipe.',
              style: TextStyle(height: 1.45, fontSize: 13),
            ),
            TextButton(
              onPressed: () => context.push('/ingredients/serving-size'),
              child: const Text('Who are you cooking for?'),
            ),
          ],
        ),
      );
    }
    final who = flow.participantTotal == 1
        ? '1 person'
        : '${flow.participantTotal} people';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.sage.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Amounts estimated for $who, about ${formatAdultPortions(scale.adultPortions)} adult ${scale.adultPortions == 1 ? 'portion' : 'portions'}.'
            '${recipe.servingsLabel != null ? ' Original recipe: ${recipe.servingsLabel}.' : ''}'
            ' Amounts marked ≈ are scaled estimates; the recipe\'s own amount is shown below each one. Whole spices, leaves and oil for frying stay at the recipe amount, and "to taste" or range amounts are shown as written.'
            '${scale.yieldEstimated ? ' This recipe\'s serving count is an estimate, so scaled amounts are rougher.' : ''}',
            style: const TextStyle(height: 1.5, fontSize: 13),
          ),
          TextButton(
            onPressed: () => context.push('/ingredients/serving-size'),
            child: const Text('Change who you\'re cooking for'),
          ),
        ],
      ),
    );
  }

  Widget _tabs() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppTheme.sage.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          _tabButton(_Tab.ingredients, 'Ingredients'),
          _tabButton(_Tab.instructions, 'Instructions'),
          _tabButton(_Tab.video, 'Video'),
        ],
      ),
    );
  }

  Widget _tabButton(_Tab tab, String label) {
    final selected = _tab == tab;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _tab = tab),
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: selected ? AppTheme.terracotta : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            style: TextStyle(
              color: selected ? Colors.white : AppTheme.ink,
              fontWeight: FontWeight.w600,
              fontSize: 14,
            ),
          ),
        ),
      ),
    );
  }

  List<Widget> _instructionsList(RecipeDetail recipe) {
    if (recipe.instructions.isEmpty) {
      return const [
        EmptyState(
          icon: Icons.menu_book_outlined,
          title: 'No instructions available',
          message: 'This recipe has no published cooking instructions yet.',
        ),
      ];
    }
    final sorted = [...recipe.instructions]
      ..sort((a, b) => a.step.compareTo(b.step));
    return [
      for (final step in sorted)
        Padding(
          padding: const EdgeInsets.only(bottom: 18),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 30,
                height: 30,
                decoration: const BoxDecoration(
                  color: AppTheme.sage,
                  shape: BoxShape.circle,
                ),
                child: Center(
                  child: Text(
                    '${step.step}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: AppTheme.forestGreen,
                      fontSize: 13,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Step ${step.step}',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 4),
                    Text(step.text, style: const TextStyle(height: 1.55)),
                  ],
                ),
              ),
            ],
          ),
        ),
    ];
  }

  Widget _ingredientRow(
    RecipeIngredient line,
    PortionScale? scale,
    IngredientFlowState flow,
  ) {
    final scaled = scaleIngredientLine(line, scale);
    final selectedForUser =
        line.ingredientId != null &&
        flow.selectedIngredients.any(
          (item) => item.ingredientId == line.ingredientId,
        );
    final userItem = selectedForUser
        ? flow.selectedIngredients.firstWhere(
            (item) => item.ingredientId == line.ingredientId,
          )
        : null;
    final quantityText = switch (scaled.treatment) {
      LineTreatment.scaled =>
        scale == null
            ? scaled.originalLabel
            : scaled.label == null
            ? null
            : '≈ ${scaled.label}',
      LineTreatment.aromatic || LineTreatment.fryingOil => 'Recipe amount',
      LineTreatment.asWritten => scaled.originalLabel,
    };
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        onTap: () => _showIngredientSheet(line, scaled, userItem),
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  IngredientThumb(
                    name: line.ingredientName ?? line.name,
                    imageUrl: line.ingredientImageUrl,
                    size: 48,
                  ),
                  if (selectedForUser)
                    Positioned(
                      right: 0,
                      bottom: 0,
                      child: Container(
                        width: 18,
                        height: 18,
                        decoration: const BoxDecoration(
                          color: AppTheme.forestGreen,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.check,
                          color: Colors.white,
                          size: 12,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      line.name,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 15,
                      ),
                    ),
                    if (line.ingredientName != null &&
                        line.ingredientName!.toLowerCase() !=
                            line.name.toLowerCase()) ...[
                      const SizedBox(height: 2),
                      Text(
                        'Catalogue: ${line.ingredientName}',
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                    if (line.preparationNote != null &&
                        line.preparationNote!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        line.preparationNote!,
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                    if (line.requiredLabel != null &&
                        line.requiredLabel!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        line.requiredLabel!,
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                    if (userItem != null) ...[
                      const SizedBox(height: 3),
                      Text(
                        'You have: ${userItem.quantity} ${userItem.unit}',
                        style: const TextStyle(
                          color: AppTheme.forestGreen,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 10),
              ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: MediaQuery.sizeOf(context).width * 0.35,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    if (quantityText != null)
                      Text(
                        quantityText,
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                        ),
                        textAlign: TextAlign.right,
                      ),
                    if (scaled.treatment == LineTreatment.scaled &&
                        scaled.originalLabel != null &&
                        scaled.originalLabel != scaled.label) ...[
                      const SizedBox(height: 3),
                      Text(
                        'Recipe: ${scaled.originalLabel}',
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 11,
                        ),
                        textAlign: TextAlign.right,
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showIngredientSheet(
    RecipeIngredient line,
    ScaledLine scaled,
    dynamic userItem,
  ) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetContext) {
        return SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    IngredientThumb(
                      name: line.ingredientName ?? line.name,
                      imageUrl: line.ingredientImageUrl,
                      size: 64,
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Text(line.name, style: AppTheme.displayStyle(22)),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                if (line.ingredientDescription?.trim().isNotEmpty ?? false) ...[
                  Text(
                    line.ingredientDescription!.trim(),
                    style: const TextStyle(height: 1.5),
                  ),
                  const SizedBox(height: 16),
                ],
                if (line.ingredientNutrition != null) ...[
                  NutritionPanel(nutrition: line.ingredientNutrition!),
                  const SizedBox(height: 18),
                ],
                if (line.ingredientName != null)
                  _sheetRow('Catalogue ingredient', line.ingredientName!),
                if (scaled.originalLabel != null)
                  _sheetRow('Recipe quantity', scaled.originalLabel!),
                if (scaled.label != null)
                  _sheetRow('Shown quantity', scaled.label!),
                if (line.preparationNote != null &&
                    line.preparationNote!.isNotEmpty)
                  _sheetRow('Preparation', line.preparationNote!),
                if (line.requiredLabel != null &&
                    line.requiredLabel!.isNotEmpty)
                  _sheetRow('Required', line.requiredLabel!),
                if (userItem != null)
                  _sheetRow(
                    'You have',
                    '${userItem.quantityLabel} ${userItem.unit}',
                  ),
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () => Navigator.pop(sheetContext),
                    child: const Text('Close'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _sheetRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 130,
            child: Text(
              label.toUpperCase(),
              style: const TextStyle(
                color: AppTheme.muted,
                fontSize: 11,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.8,
              ),
            ),
          ),
          Expanded(child: Text(value, style: const TextStyle(height: 1.4))),
        ],
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  final String text;

  const _Badge(this.text);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.55),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        text,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
