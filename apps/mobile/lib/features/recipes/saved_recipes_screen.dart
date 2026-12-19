import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/relative_date.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/recipe.dart';
import '../../services/user_recipes_service.dart';
import '../main_navigation.dart';
import 'recipe_row.dart';
import 'saved_recipes_provider.dart';

class SavedRecipesScreen extends ConsumerStatefulWidget {
  const SavedRecipesScreen({super.key});

  @override
  ConsumerState<SavedRecipesScreen> createState() => _SavedRecipesScreenState();
}

class _SavedRecipesScreenState extends ConsumerState<SavedRecipesScreen> {
  List<RecipeSummary> _recipes = const [];
  String? _category;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  /// Loads every page, so the category filter covers the whole collection.
  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final service = ref.read(userRecipesServiceProvider);
      final recipes = <RecipeSummary>[];
      RecipeListPage result;
      var page = 1;
      do {
        result = await service.saved(page: page++);
        recipes.addAll(result.recipes);
      } while (result.hasMore && result.recipes.isNotEmpty);
      if (!mounted) return;
      setState(() {
        _recipes = recipes;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error is ApiException
            ? error.displayMessage
            : 'Could not load saved recipes.';
        _loading = false;
      });
    }
  }

  Future<void> _remove(RecipeSummary recipe) async {
    final messenger = ScaffoldMessenger.of(context);
    final notifier = ref.read(savedRecipesProvider.notifier);
    final index = _recipes.indexOf(recipe);
    setState(() => _recipes = [..._recipes]..remove(recipe));

    void putBack() {
      if (!mounted) return;
      setState(
        () =>
            _recipes = [..._recipes]
              ..insert(index.clamp(0, _recipes.length), recipe),
      );
    }

    try {
      await notifier.setSaved(recipe.id, saved: false);
    } catch (_) {
      putBack();
      messenger.showSnackBar(
        const SnackBar(content: Text('Could not remove this recipe.')),
      );
      return;
    }
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text('Removed ${recipe.name}.'),
          action: SnackBarAction(
            label: 'Undo',
            onPressed: () async {
              try {
                await notifier.setSaved(recipe.id, saved: true);
                putBack();
              } catch (_) {
                messenger.showSnackBar(
                  const SnackBar(content: Text('Could not save it again.')),
                );
              }
            },
          ),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final categories =
        _recipes.map((r) => r.categoryName).whereType<String>().toSet().toList()
          ..sort();
    // Removing the last recipe of a category drops its chip, so show all again.
    final category = categories.contains(_category) ? _category : null;
    final visible = category == null
        ? _recipes
        : _recipes.where((r) => r.categoryName == category).toList();

    return Scaffold(
      appBar: const BackAppBar('Saved Recipes'),
      body: SafeArea(
        child: _loading && _recipes.isEmpty
            ? const LoadingView(message: 'Loading saved recipes…')
            : _error != null && _recipes.isEmpty
            ? FullErrorState(message: _error!, onRetry: _load)
            : _recipes.isEmpty
            ? EmptyState(
                icon: Icons.favorite_border,
                title: 'No saved recipes yet',
                message: 'Tap the heart on a recipe to keep it here.',
                actionLabel: 'Find recipes',
                onAction: () => context.push('/recipes/browse'),
              )
            : RefreshIndicator(
                onRefresh: _load,
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
                  children: [
                    if (_error != null) ...[
                      ErrorBanner(message: _error!, onRetry: _load),
                      const SizedBox(height: 12),
                    ],
                    if (categories.length > 1) ...[
                      Wrap(
                        spacing: 8,
                        children: [
                          for (final name in [null, ...categories])
                            ChoiceChip(
                              label: Text(name ?? 'All'),
                              selected: category == name,
                              selectedColor: AppTheme.sage,
                              onSelected: (_) =>
                                  setState(() => _category = name),
                            ),
                        ],
                      ),
                      const SizedBox(height: 12),
                    ],
                    for (final recipe in visible)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: RecipeRow(
                          recipe: recipe,
                          caption: switch (relativeDay(recipe.activityAt)) {
                            final day? => 'Saved $day',
                            null => null,
                          },
                          trailing: IconButton(
                            icon: const Icon(Icons.favorite),
                            color: AppTheme.chilliRed,
                            tooltip: 'Remove ${recipe.name} from saved recipes',
                            onPressed: () => _remove(recipe),
                          ),
                          onTap: () => context.push('/recipes/${recipe.id}'),
                        ),
                      ),
                  ],
                ),
              ),
      ),
      bottomNavigationBar: const MainNavigation(currentIndex: 2),
    );
  }
}
