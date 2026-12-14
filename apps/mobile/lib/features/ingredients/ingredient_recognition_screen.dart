import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../models/ingredient.dart';
import '../../models/recognition_result.dart';
import '../../models/selected_ingredient.dart';
import '../../services/catalog_service.dart';
import 'ingredient_flow_provider.dart';

/// Screen 2: recognition results + manual ingredient selection.
class IngredientRecognitionScreen extends ConsumerStatefulWidget {
  const IngredientRecognitionScreen({super.key});

  @override
  ConsumerState<IngredientRecognitionScreen> createState() =>
      _IngredientRecognitionScreenState();
}

class _IngredientRecognitionScreenState
    extends ConsumerState<IngredientRecognitionScreen> {
  final _searchController = TextEditingController();
  String _deferredSearch = '';
  int _page = 1;
  bool _isLoadingMore = false;
  String? _errorMessage;
  List<Ingredient> _catalogue = [];

  @override
  void initState() {
    super.initState();
    _loadCatalogue();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadCatalogue({bool reset = false}) async {
    if (reset) _page = 1;
    setState(() => _isLoadingMore = _page > 1);
    try {
      final ingredients = await ref
          .read(catalogServiceProvider)
          .fetchIngredients(
            page: _page,
            perPage: 10,
            search: _deferredSearch.isNotEmpty ? _deferredSearch : null,
          );
      if (!mounted) return;
      setState(() {
        if (reset) _catalogue = ingredients;
        _isLoadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorMessage = e.toString();
        _isLoadingMore = false;
      });
    }
  }

  RecognitionResult? get _recognitionResult =>
      ref.read(ingredientFlowProvider).state.recognitionResult;
  List<SelectedIngredient> get _selected =>
      ref.read(ingredientFlowProvider).state.selectedIngredients;

  void _onSearchChanged(String value) {
    setState(() {
      _errorMessage = null;
      _deferredSearch = value;
      _page = 1;
    });
    _loadCatalogue(reset: true);
  }

  void _toggleIngredient(Ingredient ingredient) {
    final notifier = ref.read(ingredientFlowProvider.notifier);
    final already = _selected.any((i) => i.ingredientId == ingredient.id);
    if (already) {
      notifier.removeIngredient(ingredient.id);
    } else {
      notifier.addIngredient(ingredient, source: 'catalogue');
    }
  }

  void _acceptSuggestion(RecognitionSuggestion suggestion) {
    final notifier = ref.read(ingredientFlowProvider.notifier);
    notifier.addRecognitionSuggestion(suggestion);
  }

  void _removeSelected(int ingredientId) {
    ref.read(ingredientFlowProvider.notifier).removeIngredient(ingredientId);
  }

  void _confirm() {
    if (_selected.isEmpty) {
      setState(() => _errorMessage = 'Select at least one ingredient.');
      return;
    }
    context.push('/ingredients/quantities');
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(ingredientFlowProvider);
    final image = flow.state.image;
    final result = _recognitionResult;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Choose Your Ingredients'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Column(
        children: [
          // Photo header
          if (image != null) ...[
            Container(
              width: double.infinity,
              height: 150,
              color: AppTheme.warmCream,
              child: image.url != null
                  ? Image.network(image.url!, fit: BoxFit.cover)
                  : const Icon(
                      Icons.image_not_supported,
                      size: 48,
                      color: AppTheme.muted,
                    ),
            ),
            const SizedBox(height: 12),
          ],
          // Recognition section
          if (result != null) ...[
            if (result.isUnavailable) ...[
              _unavailableNotice(result.reason),
            ] else ...[
              _recognitionSuggestions(result),
            ],
            const SizedBox(height: 16),
          ],
          // Catalogue search
          Expanded(
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      hintText: 'Search ingredients…',
                      prefixIcon: const Icon(Icons.search),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(
                          AppTheme.radiusControl,
                        ),
                      ),
                    ),
                    onChanged: _onSearchChanged,
                  ),
                ),
                const SizedBox(height: 12),
                if (_errorMessage != null) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    color: AppTheme.chilliRed.withValues(alpha: 0.1),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.error_outline,
                          color: AppTheme.chilliRed,
                          size: 18,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _errorMessage!,
                            style: const TextStyle(
                              color: AppTheme.chilliRed,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                Expanded(
                  child: _isLoadingMore && _catalogue.isEmpty
                      ? const Center(child: CircularProgressIndicator())
                      : _catalogue.isEmpty
                      ? const Center(child: Text('No ingredients found.'))
                      : ListView.builder(
                          itemCount: _catalogue.length,
                          itemBuilder: (context, index) {
                            final ingredient = _catalogue[index];
                            final alreadySelected = _selected.any(
                              (i) => i.ingredientId == ingredient.id,
                            );
                            return _catalogueRow(ingredient, alreadySelected);
                          },
                        ),
                ),
              ],
            ),
          ),
          // Selected chips bar
          if (_selected.isNotEmpty) ...[
            Container(
              padding: const EdgeInsets.all(16),
              color: AppTheme.warmCream,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        'Selected (${_selected.length})',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                          color: AppTheme.ink,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _selected.map((i) => _selectedChip(i)).toList(),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: _confirm,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.terracotta,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                  ),
                ),
                child: const Text(
                  'Confirm & Continue',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 24),
          ],
        ],
      ),
    );
  }

  Widget _unavailableNotice(String? reason) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      color: AppTheme.sage,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(
                Icons.info_outline,
                color: AppTheme.forestGreen,
                size: 18,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Recognition not available',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppTheme.forestGreen,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            reason ??
                'Automatic ingredient recognition is not available yet. Your photo is not analysed — choose the ingredients you have from the catalogue below.',
            style: const TextStyle(fontSize: 13, color: AppTheme.ink),
          ),
        ],
      ),
    );
  }

  Widget _recognitionSuggestions(RecognitionResult result) {
    if (result.suggestions.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(16),
        color: AppTheme.warmCream,
        child: const Text(
          'No ingredients were recognised. Choose from the catalogue below.',
          style: TextStyle(fontSize: 13, color: AppTheme.muted),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            children: [
              const Text(
                'Recognition suggestions',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
              ),
              const Spacer(),
              Text(
                '(${result.suggestions.length})',
                style: const TextStyle(fontSize: 12, color: AppTheme.muted),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        SizedBox(
          height: 70,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            itemCount: result.suggestions.length,
            itemBuilder: (context, index) {
              final s = result.suggestions[index];
              final alreadySelected = _selected.any(
                (i) => i.ingredientId == s.ingredientId,
              );
              return _suggestionChip(s, alreadySelected);
            },
          ),
        ),
      ],
    );
  }

  Widget _suggestionChip(RecognitionSuggestion s, bool alreadySelected) {
    final uncertain = s.uncertain || s.confidence == null;
    return Container(
      width: 150,
      margin: const EdgeInsets.only(left: 16),
      decoration: BoxDecoration(
        color: alreadySelected
            ? AppTheme.sage
            : (uncertain
                  ? AppTheme.chilliRed.withValues(alpha: 0.1)
                  : Colors.white),
        border: Border.all(
          color: alreadySelected
              ? AppTheme.forestGreen
              : (uncertain ? AppTheme.chilliRed : AppTheme.lightBorder),
        ),
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(AppTheme.radiusCard),
          onTap: alreadySelected ? null : () => _acceptSuggestion(s),
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        s.label,
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                          color: alreadySelected
                              ? AppTheme.forestGreen
                              : AppTheme.ink,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (alreadySelected)
                      const Icon(
                        Icons.check_circle,
                        color: AppTheme.forestGreen,
                        size: 16,
                      ),
                  ],
                ),
                const SizedBox(height: 4),
                if (uncertain)
                  const Text(
                    'Not sure, please check',
                    style: TextStyle(fontSize: 10, color: AppTheme.chilliRed),
                  ),
                if (s.confidence != null && !uncertain)
                  Text(
                    '${s.confidence!.toInt()}% match',
                    style: const TextStyle(fontSize: 10, color: AppTheme.muted),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _catalogueRow(Ingredient ingredient, bool alreadySelected) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      title: Text(
        ingredient.canonicalName,
        style: const TextStyle(
          fontWeight: FontWeight.w600,
          color: AppTheme.ink,
        ),
      ),
      trailing: Checkbox(
        value: alreadySelected,
        onChanged: (_) => _toggleIngredient(ingredient),
        activeColor: AppTheme.forestGreen,
      ),
    );
  }

  Widget _selectedChip(SelectedIngredient i) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: AppTheme.sage,
        border: Border.all(color: AppTheme.forestGreen),
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            i.ingredientName,
            style: const TextStyle(
              color: AppTheme.forestGreen,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(width: 6),
          GestureDetector(
            onTap: () => _removeSelected(i.ingredientId),
            child: const Icon(
              Icons.close,
              size: 16,
              color: AppTheme.forestGreen,
            ),
          ),
        ],
      ),
    );
  }
}
