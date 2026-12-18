import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/errors.dart';
import '../../core/portion_scaling.dart';
import '../../core/recipe_media_panel.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/recipe.dart';
import '../../services/catalog_service.dart';
import '../ingredients/ingredient_flow_provider.dart';

enum _Tab { ingredients, instructions, video }

class CookingInstructionsScreen extends ConsumerStatefulWidget {
  final int recipeId;

  const CookingInstructionsScreen({super.key, required this.recipeId});

  @override
  ConsumerState<CookingInstructionsScreen> createState() =>
      _CookingInstructionsScreenState();
}

class _CookingInstructionsScreenState
    extends ConsumerState<CookingInstructionsScreen> {
  RecipeDetail? _recipe;
  int _currentStepIndex = 0;
  final Set<int> _checkedIngredients = <int>{};
  bool _isLoading = true;
  bool _completed = false;
  String? _errorMessage;
  _Tab _tab = _Tab.instructions;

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
        _currentStepIndex = 0;
        _completed = false;
        _checkedIngredients.clear();
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = friendlyError(error);
        _isLoading = false;
      });
    }
  }

  List<RecipeInstruction> get _instructions {
    final list = [...?_recipe?.instructions];
    list.sort((a, b) => a.step.compareTo(b.step));
    return list;
  }

  bool get _hasInstructions => _instructions.isNotEmpty;

  void _previous() {
    if (_currentStepIndex > 0) {
      setState(() {
        _currentStepIndex--;
        _completed = false;
      });
    }
  }

  void _next() {
    if (!_hasInstructions) return;
    if (_currentStepIndex < _instructions.length - 1) {
      setState(() => _currentStepIndex++);
    } else {
      setState(() => _completed = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(
        appBar: BackAppBar('Cooking'),
        body: LoadingView(message: 'Loading instructions…'),
      );
    }
    if (_errorMessage != null || _recipe == null) {
      return Scaffold(
        appBar: const BackAppBar('Cooking'),
        body: FullErrorState(
          message: _errorMessage ?? 'Instructions could not be loaded.',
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

    return Scaffold(
      appBar: BackAppBar(recipe.name),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Container(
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
              ),
            ),
            Expanded(
              child: _tab == _Tab.ingredients
                  ? _ingredientsTab(recipe, scale, flow)
                  : _tab == _Tab.video
                  ? SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
                      child: RecipeMediaPanel(
                        recipeName: recipe.name,
                        media: recipe.media,
                        onShowInstructions: () =>
                            setState(() => _tab = _Tab.instructions),
                      ),
                    )
                  : _completed
                  ? _completionView(recipe)
                  : _instructionsTab(recipe),
            ),
          ],
        ),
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

  Widget _completionView(RecipeDetail recipe) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 84,
              height: 84,
              decoration: const BoxDecoration(
                color: AppTheme.forestGreen,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.check, color: Colors.white, size: 42),
            ),
            const SizedBox(height: 20),
            Text('Recipe complete!', style: AppTheme.displayStyle(28)),
            const SizedBox(height: 10),
            Text(
              'You finished cooking ${recipe.name}. Enjoy your meal!',
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppTheme.muted, height: 1.5),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: () => setState(() {
                  _currentStepIndex = 0;
                  _completed = false;
                  _tab = _Tab.instructions;
                }),
                child: const Text('Start again'),
              ),
            ),
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: () => popOrGoHome(context),
                child: const Text('Back to recipe'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _instructionsTab(RecipeDetail recipe) {
    if (!_hasInstructions) {
      return EmptyState(
        icon: Icons.restaurant_menu,
        title: 'No cooking instructions available.',
        message: recipe.summary.isEmpty ? null : recipe.summary,
        actionLabel: 'Back to recipe',
        onAction: () => popOrGoHome(context),
      );
    }
    final instructions = _instructions;
    final current =
        instructions[_currentStepIndex.clamp(0, instructions.length - 1)];
    final progress = (current.step) / instructions.length;
    final isLast = _currentStepIndex >= instructions.length - 1;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    'Step ${_currentStepIndex + 1} of ${instructions.length}',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  const Spacer(),
                  Text(
                    '${(progress.clamp(0, 1) * 100).round()}%',
                    style: const TextStyle(color: AppTheme.muted),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: progress.clamp(0, 1),
                  minHeight: 8,
                  backgroundColor: AppTheme.sage,
                  valueColor: const AlwaysStoppedAnimation(AppTheme.terracotta),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 22, 20, 26),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: const BoxDecoration(
                          color: AppTheme.sage,
                          shape: BoxShape.circle,
                        ),
                        child: Center(
                          child: Text(
                            '${current.step}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 17,
                              color: AppTheme.forestGreen,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        current.text,
                        style: const TextStyle(fontSize: 18, height: 1.6),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Text('All steps', style: AppTheme.displayStyle(18)),
              const SizedBox(height: 10),
              for (var i = 0; i < instructions.length; i++)
                InkWell(
                  onTap: () => setState(() {
                    _currentStepIndex = i;
                    _completed = false;
                  }),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      vertical: 10,
                      horizontal: 12,
                    ),
                    decoration: BoxDecoration(
                      color: i == _currentStepIndex
                          ? AppTheme.sage.withValues(alpha: 0.7)
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(
                        AppTheme.radiusControl,
                      ),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${instructions[i].step}.',
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            color: i == _currentStepIndex
                                ? AppTheme.forestGreen
                                : AppTheme.muted,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            instructions[i].text,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: i == _currentStepIndex
                                  ? AppTheme.ink
                                  : AppTheme.muted,
                              height: 1.4,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: AppTheme.lightBorder)),
          ),
          child: SafeArea(
            top: false,
            child: Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: _currentStepIndex > 0 ? _previous : null,
                    child: const Text('Previous'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: _next,
                    child: Text(isLast ? 'Finish' : 'Next'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _ingredientsTab(
    RecipeDetail recipe,
    PortionScale? scale,
    IngredientFlowState flow,
  ) {
    if (recipe.ingredients.isEmpty) {
      return const EmptyState(
        icon: Icons.shopping_basket_outlined,
        title: 'No ingredients listed.',
      );
    }
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
      children: [
        Text(
          '${_checkedIngredients.length} of ${recipe.ingredients.length} gathered',
          style: const TextStyle(color: AppTheme.muted),
        ),
        const SizedBox(height: 6),
        const Text(
          'Tick each ingredient as you gather it. Amounts marked ≈ are scaled estimates.',
          style: TextStyle(color: AppTheme.muted, fontSize: 13, height: 1.45),
        ),
        const SizedBox(height: 16),
        for (var i = 0; i < recipe.ingredients.length; i++) ...[
          Builder(
            builder: (context) {
              final line = recipe.ingredients[i];
              final scaled = scaleIngredientLine(line, scale);
              final quantityText = switch (scaled.treatment) {
                LineTreatment.scaled =>
                  scale == null
                      ? scaled.originalLabel
                      : scaled.label == null
                      ? null
                      : '≈ ${scaled.label}',
                LineTreatment.aromatic ||
                LineTreatment.fryingOil => 'Recipe amount',
                LineTreatment.asWritten => scaled.originalLabel,
              };
              final checked = _checkedIngredients.contains(line.id);
              return Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: CheckboxListTile(
                  value: checked,
                  onChanged: (value) {
                    setState(() {
                      if (value == true) {
                        _checkedIngredients.add(line.id);
                      } else {
                        _checkedIngredients.remove(line.id);
                      }
                    });
                  },
                  activeColor: AppTheme.forestGreen,
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 4,
                  ),
                  title: Text(
                    line.name,
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      decoration: checked ? TextDecoration.lineThrough : null,
                      color: checked ? AppTheme.muted : AppTheme.ink,
                    ),
                  ),
                  subtitle: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (quantityText != null)
                        Text(
                          quantityText,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                      if (scaled.treatment == LineTreatment.scaled &&
                          scaled.originalLabel != null &&
                          scaled.originalLabel != scaled.label)
                        Text(
                          'Recipe: ${scaled.originalLabel}',
                          style: const TextStyle(
                            color: AppTheme.muted,
                            fontSize: 12,
                          ),
                        ),
                      if (line.preparationNote != null &&
                          line.preparationNote!.isNotEmpty)
                        Text(
                          line.preparationNote!,
                          style: const TextStyle(
                            color: AppTheme.muted,
                            fontSize: 12,
                          ),
                        ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
        const SizedBox(height: 8),
        OutlinedButton(
          onPressed: () => setState(() => _tab = _Tab.instructions),
          child: const Text('Continue to instructions'),
        ),
      ],
    );
  }
}
