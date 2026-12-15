import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/selected_ingredient.dart';
import 'ingredient_flow_provider.dart';

class IngredientQuantitiesScreen extends ConsumerStatefulWidget {
  const IngredientQuantitiesScreen({super.key});

  @override
  ConsumerState<IngredientQuantitiesScreen> createState() =>
      _IngredientQuantitiesScreenState();
}

class _IngredientQuantitiesScreenState
    extends ConsumerState<IngredientQuantitiesScreen> {
  final Map<int, TextEditingController> _quantityControllers = {};
  final Map<int, String?> _errors = {};

  @override
  void dispose() {
    for (final controller in _quantityControllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  TextEditingController _controllerFor(SelectedIngredient item) {
    return _quantityControllers.putIfAbsent(
      item.ingredientId,
      () => TextEditingController(text: item.quantity),
    );
  }

  void _onQuantityChanged(int ingredientId, String value) {
    ref
        .read(ingredientFlowProvider.notifier)
        .updateQuantity(ingredientId, value);
    setState(() => _errors[ingredientId] = validateQuantity(value));
  }

  bool get _hasErrors => _errors.values.any((error) => error != null);

  void _next() {
    final selected = ref.read(ingredientFlowProvider).state.selectedIngredients;
    var hasError = false;
    for (final item in selected) {
      final error = validateQuantity(
        _quantityControllers[item.ingredientId]?.text ?? item.quantity,
      );
      _errors[item.ingredientId] = error;
      if (error != null) hasError = true;
    }
    setState(() {});
    if (hasError || selected.isEmpty) return;
    context.push('/ingredients/serving-size');
  }

  @override
  Widget build(BuildContext context) {
    final selected = ref.watch(
      ingredientFlowProvider.select((value) => value.state.selectedIngredients),
    );

    return Scaffold(
      appBar: const BackAppBar('Ingredient Quantities'),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
                children: [
                  Text(
                    'Enter Ingredient Quantities',
                    style: AppTheme.displayStyle(26),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'How much do you have?',
                    style: AppTheme.displayStyle(20),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Enter the amount for each ingredient. These quantities are saved to your pantry when you view recipe recommendations.',
                    style: TextStyle(color: AppTheme.muted, height: 1.5),
                  ),
                  const SizedBox(height: 20),
                  if (selected.isEmpty)
                    EmptyState(
                      icon: Icons.shopping_basket_outlined,
                      title: 'No ingredients were selected.',
                      message: 'Go back to choose ingredients first.',
                      actionLabel: 'Choose ingredients',
                      onAction: () => popOrGoHome(context),
                    )
                  else
                    ...selected.map((item) => _ingredientCard(item)),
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
                    if (_hasErrors) ...[
                      const ErrorBanner(
                        message: 'Please fix the quantity errors above.',
                      ),
                      const SizedBox(height: 12),
                    ],
                    RLButton(
                      'Next',
                      icon: Icons.arrow_forward,
                      onPressed: selected.isEmpty || _hasErrors ? null : _next,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _ingredientCard(SelectedIngredient item) {
    final controller = _controllerFor(item);
    final error = _errors[item.ingredientId];
    final units = kMeasurementUnits.contains(item.unit)
        ? kMeasurementUnits
        : <String>[item.unit, ...kMeasurementUnits];
    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                IngredientThumb(name: item.ingredientName, size: 52),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.ingredientName,
                        style: AppTheme.displayStyle(17),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        item.source == 'recognition'
                            ? 'Suggested by ingredient recognition'
                            : 'RasaLanka ingredient catalogue',
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  flex: 5,
                  child: TextField(
                    controller: controller,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                    ),
                    decoration: InputDecoration(
                      labelText: 'Quantity',
                      hintText: 'e.g. 500',
                      errorText: error,
                    ),
                    onChanged: (value) =>
                        _onQuantityChanged(item.ingredientId, value),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 4,
                  child: DropdownButtonFormField<String>(
                    initialValue: units.contains(item.unit) ? item.unit : null,
                    decoration: const InputDecoration(labelText: 'Unit'),
                    items: units
                        .map(
                          (unit) =>
                              DropdownMenuItem(value: unit, child: Text(unit)),
                        )
                        .toList(),
                    onChanged: (value) {
                      if (value == null) return;
                      ref
                          .read(ingredientFlowProvider.notifier)
                          .updateUnit(item.ingredientId, value);
                    },
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
