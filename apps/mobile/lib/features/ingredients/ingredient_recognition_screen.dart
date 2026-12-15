import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/ingredient.dart';
import '../../models/recognition_result.dart';
import '../../services/catalog_service.dart';
import 'ingredient_flow_provider.dart';

class IngredientRecognitionScreen extends ConsumerStatefulWidget {
  const IngredientRecognitionScreen({super.key});

  @override
  ConsumerState<IngredientRecognitionScreen> createState() =>
      _IngredientRecognitionScreenState();
}

class _IngredientRecognitionScreenState
    extends ConsumerState<IngredientRecognitionScreen> {
  final _searchController = TextEditingController();
  Timer? _debounce;
  int _requestSeq = 0;
  int _page = 1;
  static const int _perPage = 20;
  bool _isLoading = true;
  bool _isLoadingMore = false;
  bool _hasMore = false;
  String? _errorMessage;
  List<Ingredient> _catalogue = [];

  @override
  void initState() {
    super.initState();
    _loadCatalogue(reset: true);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadCatalogue({bool reset = false}) async {
    final seq = ++_requestSeq;
    final targetPage = reset ? 1 : _page + 1;
    setState(() {
      if (reset) {
        _page = 1;
        _isLoading = true;
      } else {
        _isLoadingMore = true;
      }
    });
    try {
      final ingredients = await ref
          .read(catalogServiceProvider)
          .fetchIngredients(
            page: targetPage,
            perPage: _perPage,
            search: _searchController.text.trim().isEmpty
                ? null
                : _searchController.text.trim(),
          );
      if (!mounted || seq != _requestSeq) return;
      setState(() {
        if (reset) {
          _catalogue = ingredients;
          _page = 1;
        } else {
          _catalogue = [..._catalogue, ...ingredients];
          _page = targetPage;
        }
        _hasMore = ingredients.length >= _perPage;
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
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () {
      if (mounted) _loadCatalogue(reset: true);
    });
  }

  void _toggleIngredient(Ingredient ingredient) {
    final notifier = ref.read(ingredientFlowProvider.notifier);
    final selected = ref.read(ingredientFlowProvider).state.selectedIngredients;
    if (selected.any((i) => i.ingredientId == ingredient.id)) {
      notifier.removeIngredient(ingredient.id);
    } else {
      notifier.addIngredient(ingredient, source: 'catalogue');
    }
  }

  void _acceptSuggestion(RecognitionSuggestion suggestion) {
    if (suggestion.ingredientId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            '"${suggestion.label}" is not in the catalogue yet. Search below for the closest ingredient.',
          ),
        ),
      );
      return;
    }
    ref
        .read(ingredientFlowProvider.notifier)
        .addRecognitionSuggestion(suggestion);
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(ingredientFlowProvider).state;
    final selected = flow.selectedIngredients;
    final result = flow.recognitionResult;

    return Scaffold(
      appBar: const BackAppBar('Your Ingredients'),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
              children: [
                if (flow.localImagePath != null || flow.image?.url != null) ...[
                  ClipRRect(
                    borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                    child: flow.localImagePath != null
                        ? Image.file(
                            File(flow.localImagePath!),
                            height: 170,
                            width: double.infinity,
                            fit: BoxFit.cover,
                            errorBuilder: (_, _, _) =>
                                imagePlaceholder(height: 170),
                          )
                        : Image.network(
                            flow.image!.url!,
                            height: 170,
                            width: double.infinity,
                            fit: BoxFit.cover,
                            errorBuilder: (_, _, _) =>
                                imagePlaceholder(height: 170),
                          ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Photo kept for your reference.',
                    style: TextStyle(color: AppTheme.muted, fontSize: 12),
                  ),
                  const SizedBox(height: 16),
                ],
                if (result != null) ...[
                  if (result.isUnavailable)
                    _unavailableNotice(result.reason)
                  else
                    _suggestionsSection(result, selected),
                  const SizedBox(height: 20),
                ],
                Text('Ingredient catalogue', style: AppTheme.displayStyle(20)),
                const SizedBox(height: 12),
                TextField(
                  controller: _searchController,
                  onChanged: _onSearchChanged,
                  decoration: InputDecoration(
                    hintText: 'Search ingredients',
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchController.text.isEmpty
                        ? null
                        : IconButton(
                            icon: const Icon(Icons.clear),
                            tooltip: 'Clear search',
                            onPressed: () {
                              _searchController.clear();
                              setState(() {});
                              _loadCatalogue(reset: true);
                            },
                          ),
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'e.g. lentils, coconut, onion',
                  style: TextStyle(color: AppTheme.muted, fontSize: 12),
                ),
                const SizedBox(height: 14),
                if (_errorMessage != null) ...[
                  ErrorBanner(
                    message: _errorMessage!,
                    onRetry: () => _loadCatalogue(reset: true),
                  ),
                  const SizedBox(height: 14),
                ],
                if (_isLoading && _catalogue.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 36),
                    child: LoadingView(message: 'Loading ingredients…'),
                  )
                else if (_catalogue.isEmpty)
                  const EmptyState(
                    icon: Icons.search_off,
                    title: 'No ingredients found.',
                    message: 'Try a different search.',
                  )
                else
                  ..._catalogue.map((ingredient) {
                    final isSelected = selected.any(
                      (i) => i.ingredientId == ingredient.id,
                    );
                    return _catalogueRow(ingredient, isSelected);
                  }),
                if (_hasMore) ...[
                  const SizedBox(height: 12),
                  OutlinedButton(
                    onPressed: _isLoadingMore ? null : () => _loadCatalogue(),
                    child: _isLoadingMore
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Load more'),
                  ),
                ],
                const SizedBox(height: 12),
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
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Selected (${selected.length})',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  if (selected.isEmpty) ...[
                    const SizedBox(height: 4),
                    const Text(
                      'Select at least one ingredient to continue.',
                      style: TextStyle(color: AppTheme.muted, fontSize: 13),
                    ),
                  ] else ...[
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: selected.map((item) {
                        return Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: AppTheme.sage,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(
                              color: AppTheme.forestGreen.withValues(
                                alpha: 0.35,
                              ),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                item.ingredientName,
                                style: const TextStyle(
                                  color: AppTheme.forestGreen,
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13,
                                ),
                              ),
                              const SizedBox(width: 6),
                              InkWell(
                                onTap: () => ref
                                    .read(ingredientFlowProvider.notifier)
                                    .removeIngredient(item.ingredientId),
                                child: const Icon(
                                  Icons.close,
                                  size: 17,
                                  color: AppTheme.forestGreen,
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ],
                  const SizedBox(height: 14),
                  RLButton(
                    'Confirm & Continue',
                    icon: Icons.arrow_forward,
                    onPressed: selected.isEmpty
                        ? null
                        : () => context.push('/ingredients/quantities'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _unavailableNotice(String? reason) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.sage.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        border: Border.all(color: AppTheme.forestGreen.withValues(alpha: 0.22)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.info_outline, color: AppTheme.forestGreen),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              reason ??
                  'Automatic ingredient recognition is not available yet. Your photo is not analysed — choose the ingredients you have from the catalogue below.',
              style: const TextStyle(height: 1.45),
            ),
          ),
        ],
      ),
    );
  }

  Widget _suggestionsSection(RecognitionResult result, List<dynamic> selected) {
    if (result.suggestions.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppTheme.sage.withValues(alpha: 0.65),
          borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        ),
        child: const Text(
          'No ingredients were recognised in this photo. Choose what you have from the catalogue below.',
          style: TextStyle(height: 1.45),
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Recognition suggestions', style: AppTheme.displayStyle(20)),
        const SizedBox(height: 6),
        const Text(
          'Tap a suggestion to add it. Check uncertain suggestions carefully.',
          style: TextStyle(color: AppTheme.muted, fontSize: 13),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: result.suggestions.map((suggestion) {
            final already =
                suggestion.ingredientId != null &&
                selected.any((i) => i.ingredientId == suggestion.ingredientId);
            final uncertain =
                suggestion.uncertain || suggestion.confidence == null;
            return SizedBox(
              width: 168,
              child: Card(
                color: already
                    ? AppTheme.sage.withValues(alpha: 0.7)
                    : uncertain
                    ? AppTheme.chilliRed.withValues(alpha: 0.05)
                    : Colors.white,
                child: InkWell(
                  borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                  onTap: already ? null : () => _acceptSuggestion(suggestion),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                suggestion.label,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            if (already)
                              const Icon(
                                Icons.check_circle,
                                color: AppTheme.forestGreen,
                                size: 20,
                              ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        if (uncertain)
                          const Text(
                            'Not sure, please check',
                            style: TextStyle(
                              color: AppTheme.chilliRed,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          )
                        else
                          Text(
                            '${suggestion.confidence!.toStringAsFixed(0)}% confidence',
                            style: const TextStyle(
                              color: AppTheme.muted,
                              fontSize: 12,
                            ),
                          ),
                        if (suggestion.ingredientId == null) ...[
                          const SizedBox(height: 4),
                          const Text(
                            'No catalogue match',
                            style: TextStyle(
                              color: AppTheme.muted,
                              fontSize: 12,
                            ),
                          ),
                        ],
                        if (already) ...[
                          const SizedBox(height: 4),
                          const Text(
                            'Added',
                            style: TextStyle(
                              color: AppTheme.forestGreen,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _catalogueRow(Ingredient ingredient, bool selected) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        onTap: () => _toggleIngredient(ingredient),
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              IngredientThumb(
                name: ingredient.canonicalName,
                imageUrl: ingredient.imageUrl,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      ingredient.canonicalName,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 15,
                      ),
                    ),
                    const SizedBox(height: 3),
                    const Text(
                      'RasaLanka ingredient catalogue',
                      style: TextStyle(color: AppTheme.muted, fontSize: 11),
                    ),
                  ],
                ),
              ),
              Checkbox(
                value: selected,
                onChanged: (_) => _toggleIngredient(ingredient),
                activeColor: AppTheme.terracotta,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
