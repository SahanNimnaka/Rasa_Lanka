import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/relative_date.dart';
import '../../core/widgets.dart';
import '../../models/recipe.dart';
import '../../services/user_recipes_service.dart';
import 'recipe_row.dart';

class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});

  @override
  ConsumerState<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends ConsumerState<HistoryScreen> {
  List<RecipeSummary> _entries = const [];
  int _page = 0;
  bool _hasMore = false;
  bool _loading = false;
  bool _clearing = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load(reset: true);
  }

  Future<void> _load({bool reset = false}) async {
    if (_loading) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final page = reset ? 1 : _page + 1;
      final result = await ref
          .read(userRecipesServiceProvider)
          .history(page: page);
      if (!mounted) return;
      setState(() {
        _entries = reset ? result.recipes : [..._entries, ...result.recipes];
        _page = page;
        _hasMore = result.hasMore;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error is ApiException
            ? error.displayMessage
            : 'Could not load recipe history.';
        _loading = false;
      });
    }
  }

  Future<void> _clear() async {
    final confirmed = await showConfirmDialog(
      context,
      title: 'Clear history?',
      message:
          'This removes all recently viewed recipes. '
          'Saved recipes are not affected.',
      confirmLabel: 'Clear',
      destructive: true,
    );
    if (!mounted || !confirmed) return;
    setState(() => _clearing = true);
    String message;
    try {
      await ref.read(userRecipesServiceProvider).clearHistory();
      message = 'History cleared.';
      if (mounted) {
        setState(() {
          _entries = const [];
          _hasMore = false;
        });
      }
    } catch (_) {
      message = 'Could not clear history.';
    }
    if (!mounted) return;
    setState(() => _clearing = false);
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: BackAppBar(
        'Recently Viewed',
        actions: [
          if (_entries.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.delete_sweep_outlined),
              tooltip: 'Clear history',
              onPressed: _clearing ? null : _clear,
            ),
        ],
      ),
      body: SafeArea(
        child: _entries.isNotEmpty
            ? RefreshIndicator(
                onRefresh: () => _load(reset: true),
                child: ListView.separated(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
                  itemCount: _entries.length + 1,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (context, index) => index == _entries.length
                      ? _footer()
                      : _row(_entries[index]),
                ),
              )
            : _loading
            ? const LoadingView(message: 'Loading history…')
            : _error != null
            ? FullErrorState(
                message: _error!,
                onRetry: () => _load(reset: true),
              )
            : EmptyState(
                icon: Icons.history,
                title: 'Nothing viewed yet',
                message: 'Recipes you open will appear here.',
                actionLabel: 'Find recipes',
                onAction: () => context.push('/recipes/browse'),
              ),
      ),
    );
  }

  Widget _row(RecipeSummary recipe) {
    final day = relativeDay(recipe.activityAt);
    return RecipeRow(
      recipe: recipe,
      caption: day == null ? null : 'Viewed $day',
      onTap: () => context.push('/recipes/${recipe.id}'),
    );
  }

  Widget _footer() {
    if (_error != null) {
      return ErrorBanner(message: _error!, onRetry: _load);
    }
    if (!_hasMore) return const SizedBox.shrink();
    return RLButton(
      'Load more',
      filled: false,
      loading: _loading,
      onPressed: _load,
    );
  }
}
