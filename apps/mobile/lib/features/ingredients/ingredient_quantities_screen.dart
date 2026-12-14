import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../models/selected_ingredient.dart';
import 'ingredient_flow_provider.dart';

/// Screen 3: per-ingredient quantity and unit entry.
class IngredientQuantitiesScreen extends ConsumerStatefulWidget {
  const IngredientQuantitiesScreen({super.key});

  @override
  ConsumerState<IngredientQuantitiesScreen> createState() =>
      _IngredientQuantitiesScreenState();
}

class _IngredientQuantitiesScreenState
    extends ConsumerState<IngredientQuantitiesScreen> {
  final Map<int, TextEditingController> _quantityControllers = {};
  final Map<int, TextEditingController> _unitControllers = {};
  final Map<int, String?> _errors = {};

  @override
  void initState() {
    super.initState();
    _initControllers();
  }

  @override
  void dispose() {
    for (final c in _quantityControllers.values) {
      c.dispose();
    }
    for (final c in _unitControllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  void _initControllers() {
    final selected = ref.read(ingredientFlowProvider).state.selectedIngredients;
    for (final i in selected) {
      _quantityControllers[i.ingredientId] = TextEditingController(
        text: i.quantity,
      );
      _unitControllers[i.ingredientId] = TextEditingController(text: i.unit);
    }
  }

  List<SelectedIngredient> get _selected =>
      ref.read(ingredientFlowProvider).state.selectedIngredients;

  void _onQuantityChanged(int ingredientId, String value) {
    ref
        .read(ingredientFlowProvider.notifier)
        .updateQuantity(ingredientId, value);
    setState(() {
      _errors[ingredientId] = validateQuantity(value);
    });
  }

  void _onUnitChanged(int ingredientId, String value) {
    ref.read(ingredientFlowProvider.notifier).updateUnit(ingredientId, value);
  }

  bool get _hasErrors => _errors.values.any((e) => e != null);

  void _next() {
    if (_hasErrors || _selected.isEmpty) {
      setState(() {});
      return;
    }
    context.push('/ingredients/serving-size');
  }

  Widget _buildUnitDropdown(int ingredientId) {
    final controller = _unitControllers[ingredientId]!;
    return DropdownButtonFormField<String>(
      initialValue: kMeasurementUnits.contains(controller.text)
          ? controller.text
          : null,
      items: kMeasurementUnits
          .map((u) => DropdownMenuItem(value: u, child: Text(u)))
          .toList(),
      onChanged: (value) {
        if (value == null) return;
        controller.text = value;
        _onUnitChanged(ingredientId, value);
      },
      decoration: const InputDecoration(
        labelText: 'Unit',
        border: OutlineInputBorder(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final selected = _selected;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Ingredient Quantities'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'How much do you have?',
              style: Theme.of(
                context,
              ).textTheme.headlineMedium?.copyWith(color: AppTheme.ink),
            ),
            const SizedBox(height: 8),
            const Text(
              'Enter the quantity and unit for each ingredient. '
              'These are saved for recipe matching — quantities are never sent to the backend.',
              style: TextStyle(fontSize: 13, color: AppTheme.muted),
            ),
            const SizedBox(height: 24),
            Expanded(
              child: ListView.builder(
                itemCount: selected.length,
                itemBuilder: (context, index) {
                  final i = selected[index];
                  final qtyCtrl =
                      _quantityControllers[i.ingredientId] ??
                      TextEditingController(text: i.quantity);
                  final error = _errors[i.ingredientId];

                  return Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: ListTile(
                      contentPadding: const EdgeInsets.all(16),
                      title: Text(
                        i.ingredientName,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          color: AppTheme.ink,
                        ),
                      ),
                      subtitle: Row(
                        children: [
                          const SizedBox(width: 8),
                          Text(
                            'Source: ${i.source == 'recognition' ? 'Recognition suggestion' : 'Catalogue'}',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppTheme.muted,
                            ),
                          ),
                        ],
                      ),
                      trailing: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          SizedBox(
                            width: 110,
                            child: TextField(
                              controller: qtyCtrl,
                              keyboardType:
                                  const TextInputType.numberWithOptions(
                                    decimal: true,
                                  ),
                              decoration: InputDecoration(
                                labelText: 'Quantity',
                                errorText: error,
                                border: const OutlineInputBorder(),
                                contentPadding: const EdgeInsets.symmetric(
                                  vertical: 8,
                                  horizontal: 8,
                                ),
                              ),
                              onChanged: (v) =>
                                  _onQuantityChanged(i.ingredientId, v),
                            ),
                          ),
                          const SizedBox(height: 8),
                          SizedBox(
                            width: 110,
                            child: _buildUnitDropdown(i.ingredientId),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
            if (_hasErrors)
              Container(
                padding: const EdgeInsets.all(12),
                color: AppTheme.chilliRed.withValues(alpha: 0.1),
                child: const Row(
                  children: [
                    Icon(
                      Icons.error_outline,
                      color: AppTheme.chilliRed,
                      size: 18,
                    ),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Please fix the quantity errors above.',
                        style: TextStyle(
                          color: AppTheme.chilliRed,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: _hasErrors ? null : _next,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.terracotta,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                  ),
                ),
                child: const Text(
                  'Next: Serving Size',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
