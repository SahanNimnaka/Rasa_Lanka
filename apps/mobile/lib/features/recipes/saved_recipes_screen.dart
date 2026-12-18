import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/theme/app_theme.dart';
import '../../models/recipe.dart';
import '../../services/user_recipes_service.dart';
import '../../utils/api_images.dart';
import '../../utils/recipe_image_widget.dart';
import '../main_navigation.dart';
import 'saved_recipes_provider.dart';

class SavedRecipesScreen extends ConsumerStatefulWidget {
  const SavedRecipesScreen({super.key});

  @override
  ConsumerState<SavedRecipesScreen> createState() =>
      _SavedRecipesScreenState();
}

class _SavedRecipesScreenState extends ConsumerState<SavedRecipesScreen> {
  List<RecipeSummary> _recipes = [];
  String? _category;
  int _page = 1;
  int _lastPage = 1;
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load(reset: true);
  }

  Future<void> _load({bool reset = false}) async {
    if (reset) {
      _page = 1;
      _recipes = [];
      _lastPage = 1;
    }
    if (_loading || (_loadingMore) || (!reset && _page > _lastPage)) return;
    setState(() {
      _loading = reset;
      _loadingMore = !reset;
      _error = null;
    });
    try {
      final result = await ref.read(userRecipesServiceProvider).saved(page: _page);
      if (!mounted) return;
      setState(() {
        if (reset) {
          _recipes = result.recipes;
        } else {
          _recipes = [..._recipes, ...result.recipes];
        }
        _lastPage = result.lastPage;
        _page++;
        _loading = false;
        _loadingMore = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error is ApiException
            ? error.displayMessage
            : 'Could not load saved recipes.';
        _loading = false;
        _loadingMore = false;
      });
    }
  }

  List<String> get _categories {
    final values = <String>{};
    for (final recipe in _recipes) {
      if (recipe.categoryName != null && recipe.categoryName!.isNotEmpty) {
        values.add(recipe.categoryName!);
      }
    }
    return values.toList()..sort();
  }

  List<RecipeSummary> get _visible => _category == null
      ? _recipes
      : _recipes.where((r) => r.categoryName == _category).toList();

  Future<void> _remove(RecipeSummary recipe) async {
    try {
      await ref.read(userRecipesServiceProvider).removeSaved(recipe.id);
      if (!mounted) return;
      await ref
          .read(savedRecipesProvider.notifier)
          .toggle(recipe.id, isSaved: false);
      if (!mounted) return;
      setState(() => _recipes.removeWhere((r) => r.id == recipe.id));
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Removed from saved recipes.')),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not remove this recipe.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Saved Recipes'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          if (_categories.isNotEmpty)
            SizedBox(
              height: 56,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  _chip('All', _category == null, () => setState(() => _category = null)),
                  for (final category in _categories)
                    _chip(category, _category == category,
                        () => setState(() => _category = category)),
                ],
              ),
            ),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  Expanded(child: Text(_error!, style: const TextStyle(color: AppTheme.chilliRed))),
                  TextButton(onPressed: () => _load(reset: true), child: const Text('Retry')),
                ],
              ),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _visible.isEmpty
                    ? const Center(
                        child: Padding(
                          padding: EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.favorite_border, size: 56, color: AppTheme.muted),
                              SizedBox(height: 12),
                              Text(
                                'No saved recipes yet.',
                                style: TextStyle(color: AppTheme.muted),
                              ),
                            ],
                          ),
                        ),
                      )
                    : NotificationListener<ScrollNotification>(
                        onNotification: (notification) {
                          if (notification.metrics.pixels >=
                                  notification.metrics.maxScrollExtent - 120 &&
                              !_loadingMore &&
                              _page <= _lastPage &&
                              _category == null) {
                            _load();
                          }
                          return false;
                        },
                        child: ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _visible.length + (_loadingMore ? 1 : 0),
                          itemBuilder: (context, index) {
                            if (index == _visible.length) {
                              return const Center(
                                child: Padding(
                                  padding: EdgeInsets.all(16),
                                  child: CircularProgressIndicator(),
                                ),
                              );
                            }
                            return _card(_visible[index]);
                          },
                        ),
                      ),
          ),
        ],
      ),
      bottomNavigationBar: const MainNavigation(currentIndex: 2),
    );
  }

  Widget _chip(String label, bool selected, VoidCallback onTap) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: AppTheme.sage,
      ),
    );
  }

  Widget _card(RecipeSummary recipe) {
    final image = resolveRecipeImageSource(
      imageUrl: recipe.imageUrl,
      name: recipe.name,
    );
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            children: [
              RecipeImage(
                source: image,
                width: double.infinity,
                height: 150,
              ),
              Positioned(
                right: 4,
                top: 4,
                child: CircleAvatar(
                  backgroundColor: Colors.white.withValues(alpha: 0.9),
                  child: IconButton(
                    icon: const Icon(Icons.favorite, color: AppTheme.chilliRed),
                    tooltip: 'Remove from saved',
                    onPressed: () => _remove(recipe),
                  ),
                ),
              ),
            ],
          ),
          ListTile(
            title: Text(
              recipe.name,
              style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.ink),
            ),
            subtitle: Text(
              [
                if (recipe.categoryName != null) recipe.categoryName,
                if (recipe.activityAt != null) _activityLabel(recipe.activityAt!),
              ].join(' · '),
            ),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {
              context.push('/recipes/${recipe.id}');
            },
          ),
        ],
      ),
    );
  }

  String _activityLabel(String iso) {
    final parsed = DateTime.tryParse(iso);
    if (parsed == null) return 'Saved recently';
    final local = parsed.toLocal();
    return 'Saved ${local.day}/${local.month}/${local.year}';
  }
}
