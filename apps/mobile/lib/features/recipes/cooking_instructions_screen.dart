import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/errors.dart';
import '../../models/recipe.dart';
import '../../services/catalog_service.dart';

/// Step-by-step cooking instructions screen (Phase 6).
///
/// Displays ordered cooking steps with previous/next navigation and
/// progress indication.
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
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadRecipe();
  }

  Future<void> _loadRecipe() async {
    try {
      final recipe = await ref.read(catalogServiceProvider).fetchRecipe(widget.recipeId);
      if (!mounted) return;
      setState(() {
        _recipe = recipe;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        if (e is ApiException) {
          _errorMessage = e.message;
        } else {
          _errorMessage = e.toString();
        }
      });
    }
  }

  List<RecipeInstruction> get _instructions =>
      _recipe?.instructions ?? const [];

  bool get _hasInstructions => _instructions.isNotEmpty;

  RecipeInstruction get _currentInstruction =>
      _instructions[_currentStepIndex];

  double get _progress =>
      _hasInstructions
          ? (_currentStepIndex + 1) / _instructions.length
          : 0;

  void _previous() {
    if (_currentStepIndex > 0) {
      setState(() => _currentStepIndex--);
    }
  }

  void _next() {
    if (_currentStepIndex < _instructions.length - 1) {
      setState(() => _currentStepIndex++);
    }
  }

  Widget _mediaForStep(RecipeInstruction step) {
    // Instructions don't carry per-step media in the API; show recipe-level
    // images instead if available.
    return const SizedBox.shrink();
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('Cooking'),
          backgroundColor: AppTheme.forestGreen,
        ),
        body: const Center(child: CircularProgressIndicator()),
      );
    }
    if (_errorMessage != null) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('Cooking'),
          backgroundColor: AppTheme.forestGreen,
        ),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 64, color: AppTheme.chilliRed),
              const SizedBox(height: 16),
              Text(_errorMessage!,
                  style: const TextStyle(color: AppTheme.chilliRed, fontSize: 16)),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () {
                  setState(() {
                    _isLoading = true;
                    _errorMessage = null;
                  });
                  _loadRecipe();
                },
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }
    final recipe = _recipe!;

    return Scaffold(
      appBar: AppBar(
        title: Text(recipe.name, maxLines: 1, overflow: TextOverflow.ellipsis),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: _hasInstructions
          ? Column(
              children: [
                // Progress header
                Container(
                  padding: const EdgeInsets.all(16),
                  color: AppTheme.warmCream,
                  child: Column(
                    children: [
                      Text(
                        'Step ${_currentStepIndex + 1} of ${_instructions.length}',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          color: AppTheme.ink,
                        ),
                      ),
                      const SizedBox(height: 8),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: LinearProgressIndicator(
                          value: _progress,
                          backgroundColor: AppTheme.lightBorder,
                          valueColor: const AlwaysStoppedAnimation(
                            AppTheme.forestGreen,
                          ),
                          minHeight: 8,
                        ),
                      ),
                    ],
                  ),
                ),
                // Step content
                Expanded(
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 600),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          _mediaForStep(_currentInstruction),
                          const SizedBox(height: 24),
                          Text(
                            _currentInstruction.text,
                            style: const TextStyle(
                              fontSize: 18,
                              color: AppTheme.ink,
                              height: 1.6,
                            ),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 24),
                        ],
                      ),
                    ),
                  ),
                ),
                // Navigation
                Container(
                  padding: const EdgeInsets.all(20),
                  child: Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: _currentStepIndex > 0 ? _previous : null,
                          child: const Text('Previous'),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: ElevatedButton(
                          onPressed: _currentStepIndex <
                                  _instructions.length - 1
                              ? _next
                              : null,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppTheme.terracotta,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(
                                AppTheme.radiusControl,
                              ),
                            ),
                          ),
                          child: Text(_currentStepIndex >=
                                  _instructions.length - 1
                              ? 'Finish'
                              : 'Next'),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            )
          : Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.restaurant_menu, size: 64,
                      color: AppTheme.muted),
                  const SizedBox(height: 16),
                  const Text(
                    'No cooking instructions available.',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.ink,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    recipe.summary,
                    style: const TextStyle(fontSize: 14, color: AppTheme.muted),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
    );
  }
}
