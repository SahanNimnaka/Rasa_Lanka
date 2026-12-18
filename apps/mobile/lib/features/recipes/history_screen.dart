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

class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});

  @override
  ConsumerState<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends ConsumerState<HistoryScreen> {
  List<RecipeSummary> _entries = [];
  int _page = 1;
  int _lastPage = 1;
  bool _loading = true;
  bool _loadingMore = false;
  bool _clearing = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load(reset: true);
  }

  Future<void> _load({bool reset = false}) async {
    if (reset) {
      _page = 1;
      _entries = [];
      _lastPage = 1;
    }
    if (_loading || _loadingMore || (!reset && _page > _lastPage)) return;
    setState(() {
      _loading = reset;
      _loadingMore = !reset;
      _error = null;
    });
    try {
      final result = await ref.read(userRecipesServiceProvider).history(page: _page);
      if (!mounted) return;
      setState(() {
        if (reset) {
          _entries = result.recipes;
        } else {
          _entries = [..._entries, ...result.recipes];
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
            : 'Could not load recipe history.';
        _loading = false;
        _loadingMore = false;
      });
    }
  }

  Future<void> _clear() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Clear history?'),
        content: const Text('This removes all recently viewed recipes.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Clear'),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true) return;
    setState(() => _clearing = true);
    try {
      await ref.read(userRecipesServiceProvider).clearHistory();
      if (!mounted) return;
      await _load(reset: true);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('History cleared.')),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not clear history.')),
      );
    } finally {
      if (mounted) setState(() => _clearing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Recently Viewed'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.delete_sweep_outlined),
            tooltip: 'Clear history',
            onPressed: _clearing ? null : _clear,
          ),
        ],
      ),
      body: Column(
        children: [
          if (_error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      _error!,
                      style: const TextStyle(color: AppTheme.chilliRed),
                    ),
                  ),
                  TextButton(
                    onPressed: () => _load(reset: true),
                    child: const Text('Retry'),
                  ),
                ],
              ),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _entries.isEmpty
                    ? const Center(
                        child: Padding(
                          padding: EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.history, size: 56, color: AppTheme.muted),
                              SizedBox(height: 12),
                              Text(
                                'No recently viewed recipes yet.',
                                textAlign: TextAlign.center,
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
                              _page <= _lastPage) {
                            _load();
                          }
                          return false;
                        },
                        child: ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _entries.length + (_loadingMore ? 1 : 0),
                          itemBuilder: (context, index) {
                            if (index == _entries.length) {
                              return const Center(
                                child: Padding(
                                  padding: EdgeInsets.all(16),
                                  child: CircularProgressIndicator(),
                                ),
                              );
                            }
                            return _card(_entries[index]);
                          },
                        ),
                      ),
          ),
        ],
      ),
      bottomNavigationBar: const MainNavigation(currentIndex: 3),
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
      child: ListTile(
        contentPadding: const EdgeInsets.all(12),
        leading: RecipeImage(
          source: image,
          width: 72,
          height: 72,
          borderRadius: BorderRadius.circular(AppTheme.radiusControl),
        ),
        title: Text(
          recipe.name,
          style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.ink),
        ),
        subtitle: Text(_viewedLabel(recipe.activityAt)),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => context.push('/recipes/${recipe.id}'),
      ),
    );
  }

  String _viewedLabel(String? iso) {
    final parsed = iso == null ? null : DateTime.tryParse(iso);
    if (parsed == null) return 'Viewed recently';
    final local = parsed.toLocal();
    return 'Viewed ${local.day}/${local.month}/${local.year}';
  }
}
