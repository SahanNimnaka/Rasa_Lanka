import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/recipe_card.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/category.dart';
import '../../models/recipe.dart';
import '../../services/catalog_service.dart';
import '../main_navigation.dart';
import 'save_recipe_button.dart';

class RecipeBrowseScreen extends ConsumerStatefulWidget {
  final String? initialCategorySlug;

  /// Opens with the keyboard ready, for links that look like a search field.
  final bool focusSearch;

  const RecipeBrowseScreen({
    super.key,
    this.initialCategorySlug,
    this.focusSearch = false,
  });

  @override
  ConsumerState<RecipeBrowseScreen> createState() => _RecipeBrowseScreenState();
}

class _RecipeBrowseScreenState extends ConsumerState<RecipeBrowseScreen> {
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();
  Timer? _debounce;
  int _requestSeq = 0;

  List<Category> _categories = const [];
  String? _selectedSlug;
  int _page = 1;
  static const int _perPage = 15;
  bool _isLoading = true;
  bool _isLoadingMore = false;
  bool _hasMore = true;
  String? _errorMessage;
  List<RecipeSummary> _recipes = const [];

  String get _search => _searchController.text.trim();

  @override
  void initState() {
    super.initState();
    _selectedSlug = widget.initialCategorySlug;
    _scrollController.addListener(_onScroll);
    _loadCategories();
    _loadRecipes(reset: true);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    final position = _scrollController.position;
    if (position.pixels >= position.maxScrollExtent - 240 &&
        !_isLoadingMore &&
        _hasMore &&
        !_isLoading) {
      _loadRecipes();
    }
  }

  Future<void> _loadCategories() async {
    try {
      final categories = await ref
          .read(catalogServiceProvider)
          .fetchCategories();
      if (!mounted) return;
      setState(() => _categories = categories);
    } catch (_) {
      if (!mounted) return;
      setState(() => _categories = canonicalCategories);
    }
  }

  Future<void> _loadRecipes({bool reset = false}) async {
    if (!reset && (!_hasMore || _isLoadingMore)) return;
    final seq = ++_requestSeq;
    final targetPage = reset ? 1 : _page + 1;
    setState(() {
      if (reset) {
        _page = 1;
        _hasMore = true;
        _isLoading = true;
        _isLoadingMore = false;
      } else {
        _isLoadingMore = true;
      }
    });
    try {
      final results = await ref
          .read(catalogServiceProvider)
          .fetchRecipes(
            page: targetPage,
            perPage: _perPage,
            category: _selectedSlug,
            search: _search.isEmpty ? null : _search,
          );
      if (!mounted || seq != _requestSeq) return;
      setState(() {
        if (reset) {
          _recipes = results;
          _page = 1;
          if (_scrollController.hasClients) _scrollController.jumpTo(0);
        } else {
          _recipes = [..._recipes, ...results];
          _page = targetPage;
        }
        _hasMore = results.length >= _perPage;
        _isLoading = false;
        _isLoadingMore = false;
        _errorMessage = null;
      });
    } catch (error) {
      if (!mounted || seq != _requestSeq) return;
      setState(() {
        _errorMessage = friendlyError(error);
        _isLoading = false;
        _isLoadingMore = false;
      });
    }
  }

  void _onSearchChanged(String value) {
    setState(() {});
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () {
      if (mounted) _loadRecipes(reset: true);
    });
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() => _selectedSlug = null);
    _loadRecipes(reset: true);
  }

  /// The list loads page by page, so "15+" until the last page is in.
  String get _countLabel {
    final count = _recipes.length;
    if (_hasMore && count > 0) return '$count+ recipes';
    return count == 1 ? '1 recipe' : '$count recipes';
  }

  String get _heading {
    if (_selectedSlug == null) return 'All recipes';
    for (final category in _categories) {
      if (category.slug == _selectedSlug) return '${category.name} recipes';
    }
    return 'Recipes';
  }

  @override
  Widget build(BuildContext context) {
    final hasFilters = _selectedSlug != null || _search.isNotEmpty;
    return Scaffold(
      appBar: const BackAppBar('Find Recipes'),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: _searchController,
                    autofocus: widget.focusSearch,
                    onChanged: _onSearchChanged,
                    textInputAction: TextInputAction.search,
                    onSubmitted: (_) => _loadRecipes(reset: true),
                    decoration: InputDecoration(
                      hintText: 'Search recipes by name',
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: _search.isEmpty
                          ? null
                          : IconButton(
                              icon: const Icon(Icons.clear),
                              tooltip: 'Clear search',
                              onPressed: () {
                                _searchController.clear();
                                setState(() {});
                                _loadRecipes(reset: true);
                              },
                            ),
                    ),
                  ),
                  if (_categories.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    SizedBox(
                      height: 38,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: [
                          _chip('All', _selectedSlug == null, () {
                            setState(() => _selectedSlug = null);
                            _loadRecipes(reset: true);
                          }),
                          for (final category in _categories)
                            _chip(
                              category.name,
                              _selectedSlug == category.slug,
                              () {
                                setState(() => _selectedSlug = category.slug);
                                _loadRecipes(reset: true);
                              },
                            ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          _heading,
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 15,
                          ),
                        ),
                      ),
                      Text(
                        _countLabel,
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 13,
                        ),
                      ),
                      if (hasFilters)
                        TextButton(
                          onPressed: _clearFilters,
                          child: const Text('Reset'),
                        ),
                    ],
                  ),
                ],
              ),
            ),
            if (_errorMessage != null && _recipes.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
                child: ErrorBanner(
                  message: _errorMessage!,
                  onRetry: () => _loadRecipes(reset: true),
                ),
              ),
            // Earlier results stay on screen while a new search runs.
            SizedBox(
              height: 3,
              child: _isLoading && _recipes.isNotEmpty
                  ? const LinearProgressIndicator(
                      semanticsLabel: 'Updating recipes',
                    )
                  : null,
            ),
            Expanded(
              child: _isLoading && _recipes.isEmpty
                  ? const LoadingView(message: 'Loading recipes…')
                  : _errorMessage != null && _recipes.isEmpty
                  ? FullErrorState(
                      message: _errorMessage!,
                      onRetry: () => _loadRecipes(reset: true),
                    )
                  : _recipes.isEmpty
                  ? EmptyState(
                      icon: Icons.restaurant,
                      title: 'No recipes found.',
                      message: hasFilters
                          ? 'Try a different search or category.'
                          : null,
                      actionLabel: hasFilters ? 'Clear filters' : null,
                      onAction: hasFilters ? _clearFilters : null,
                    )
                  : RefreshIndicator(
                      onRefresh: () => _loadRecipes(reset: true),
                      child: ListView.separated(
                        controller: _scrollController,
                        keyboardDismissBehavior:
                            ScrollViewKeyboardDismissBehavior.onDrag,
                        padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
                        itemCount: _recipes.length + (_isLoadingMore ? 1 : 0),
                        separatorBuilder: (_, _) => const SizedBox(height: 16),
                        itemBuilder: (context, index) {
                          if (index >= _recipes.length) {
                            return const Padding(
                              padding: EdgeInsets.symmetric(vertical: 16),
                              child: Center(child: CircularProgressIndicator()),
                            );
                          }
                          final recipe = _recipes[index];
                          return RecipeCard(
                            recipe: recipe,
                            imageAction: SaveRecipeButton(
                              recipeId: recipe.id,
                              recipeName: recipe.name,
                              onImage: true,
                            ),
                            onTap: () => context.push('/recipes/${recipe.id}'),
                          );
                        },
                      ),
                    ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: const MainNavigation(currentIndex: 1),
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
        labelStyle: TextStyle(
          color: selected ? AppTheme.forestGreen : AppTheme.muted,
          fontSize: 13,
          fontWeight: FontWeight.w600,
        ),
        shape: const StadiumBorder(
          side: BorderSide(color: AppTheme.lightBorder),
        ),
      ),
    );
  }
}
