import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../models/category.dart';
import '../../models/recipe.dart';
import '../../services/catalog_service.dart';

/// Recipe browse screen (Phase 5).
///
/// Lists published recipes with category filtering, search, and pagination.
class RecipeBrowseScreen extends ConsumerStatefulWidget {
  const RecipeBrowseScreen({super.key});

  @override
  ConsumerState<RecipeBrowseScreen> createState() => _RecipeBrowseScreenState();
}

class _RecipeBrowseScreenState extends ConsumerState<RecipeBrowseScreen> {
  final _searchController = TextEditingController();
  List<Category> _categories = [];
  Category? _selectedCategory;
  String _search = '';
  int _page = 1;
  final int _perPage = 15;
  bool _isLoading = false;
  bool _isLoadingMore = false;
  String? _errorMessage;
  List<RecipeSummary> _recipes = [];
  bool _hasMore = true;

  @override
  void initState() {
    super.initState();
    _loadCategories();
    _loadRecipes(reset: true);
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadCategories() async {
    try {
      final cats = await ref.read(catalogServiceProvider).fetchCategories();
      if (!mounted) return;
      setState(() => _categories = cats);
    } catch (e) {
      // Categories are optional for browse; ignore failure silently.
    }
  }

  Future<void> _loadRecipes({bool reset = false}) async {
    if (reset) {
      _page = 1;
      _recipes = [];
      _hasMore = true;
    }
    if (_isLoading || (!_hasMore && !reset)) return;

    setState(() {
      _isLoadingMore = !reset;
      _isLoading = reset;
    });

    try {
      final results = await ref.read(catalogServiceProvider).fetchRecipes(
            page: _page,
            perPage: _perPage,
            category: _selectedCategory?.slug,
            search: _search.isNotEmpty ? _search : null,
          );
      if (!mounted) return;
      setState(() {
        if (reset) _recipes = results;
        _recipes.addAll(results);
        _hasMore = results.length >= _perPage;
        _page++;
        _isLoading = false;
        _isLoadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorMessage = e.toString();
        _isLoading = false;
        _isLoadingMore = false;
      });
    }
  }

  void _onCategoryChanged(Category? category) {
    setState(() => _selectedCategory = category);
    _loadRecipes(reset: true);
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() {
      _search = '';
      _selectedCategory = null;
    });
    _loadRecipes(reset: true);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Browse Recipes'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Column(
        children: [
          // Category filter chips
          if (_categories.isNotEmpty) ...[
            Container(
              height: 70,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: _categories.length + 1,
                itemBuilder: (context, index) {
                  if (index == 0) {
                    return _filterChip('All', _selectedCategory == null, () =>
                        _onCategoryChanged(null));
                  }
                  final cat = _categories[index - 1];
                  final selected = _selectedCategory?.id == cat.id;
                  return _filterChip(cat.name, selected, () =>
                      _onCategoryChanged(cat));
                },
              ),
            ),
          ],
          // Search bar
          Padding(
            padding: const EdgeInsets.all(12),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Search recipes…',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _search.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear),
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _search = '');
                          _loadRecipes(reset: true);
                        },
                      )
                    : null,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                ),
                isDense: true,
              ),
              onSubmitted: (_) => _loadRecipes(reset: true),
            ),
          ),
          if (_errorMessage != null)
            Container(
              padding: const EdgeInsets.all(12),
              color: AppTheme.chilliRed.withValues(alpha: 0.1),
              child: Row(
                children: [
                  const Icon(Icons.error_outline,
                      color: AppTheme.chilliRed, size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(_errorMessage!,
                        style: const TextStyle(
                            color: AppTheme.chilliRed, fontSize: 13)),
                  ),
                ],
              ),
            ),
          // Recipe list
          Expanded(
            child: _isLoading && _recipes.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : _recipes.isEmpty
                    ? const Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.restaurant, size: 64,
                                color: AppTheme.muted),
                            SizedBox(height: 16),
                            Text('No recipes found.',
                                style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                    color: AppTheme.ink)),
                          ],
                        ),
                      )
                    : NotificationListener<ScrollNotification>(
                        onNotification: (notification) {
                          if (notification.metrics.pixels >=
                                  notification.metrics.maxScrollExtent - 100 &&
                              !_isLoadingMore &&
                              _hasMore) {
                            _loadRecipes();
                          }
                          return false;
                        },
                        child: ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _recipes.length,
                          itemBuilder: (context, index) {
                            final r = _recipes[index];
                            return _recipeCard(r);
                          },
                        ),
                      ),
          ),
          // Clear filters
          if (_search.isNotEmpty || _selectedCategory != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: _clearFilters,
                  child: const Text('Clear filters'),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _filterChip(String label, bool selected, VoidCallback onTap) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: AppTheme.sage,
        labelStyle: TextStyle(
          color: selected ? AppTheme.forestGreen : AppTheme.muted,
          fontSize: 12,
        ),
        shape: const StadiumBorder(
          side: BorderSide(color: AppTheme.lightBorder),
        ),
      ),
    );
  }

  Widget _recipeCard(RecipeSummary r) {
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
            if (r.imageUrl != null)
              ClipRRect(
                borderRadius: BorderRadius.vertical(
                  top: Radius.circular(AppTheme.radiusCard),
                ),
                child: Image.network(
                  r.imageUrl!,
                  width: double.infinity,
                  height: 160,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    width: double.infinity,
                    height: 160,
                    color: AppTheme.lightBorder,
                    child: const Icon(Icons.image,
                        size: 32, color: AppTheme.muted),
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(14),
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
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      if (r.prepMinutes != null)
                        _infoChip(Icons.access_time, '${r.prepMinutes} min prep'),
                      if (r.cookMinutes != null)
                        _infoChip(Icons.access_time, '${r.cookMinutes} min cook'),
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

  Widget _infoChip(IconData icon, String text) {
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
            Icon(icon, size: 14, color: AppTheme.forestGreen),
            const SizedBox(width: 4),
            Text(text,
                style: const TextStyle(
                    fontSize: 11,
                    color: AppTheme.forestGreen,
                    fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }
}
