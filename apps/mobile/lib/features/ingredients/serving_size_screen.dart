import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import 'ingredient_flow_provider.dart';

/// Screen 4: serving-size participant entry (P4-01 age groups).
///
/// Computes total adult equivalents from participant counts and persists
/// them in the ingredient flow state so the recommendation flow can use
/// them as `desired_servings`.
class ServingSizeScreen extends ConsumerStatefulWidget {
  const ServingSizeScreen({super.key});

  @override
  ConsumerState<ServingSizeScreen> createState() => _ServingSizeScreenState();
}

class _ServingSizeScreenState extends ConsumerState<ServingSizeScreen> {
  static const Map<String, MapEntry<String, String>> _groups = {
    'smallKids': MapEntry('Small kids (1\u20134 yrs)', 'small_kids'),
    'kids': MapEntry('Kids (5\u201312 yrs)', 'kids'),
    'adults': MapEntry('Adults (13\u201359 yrs)', 'adults'),
    'elderly': MapEntry('Elderly (60+ yrs)', 'elderly'),
  };

  final Map<String, TextEditingController> _controllers = {};

  @override
  void initState() {
    super.initState();
    final flow = ref.read(ingredientFlowProvider).state;
    _groups.forEach((key, _) {
      final initial = _initialValue(flow, key);
      _controllers[key] = TextEditingController(text: initial.toString());
    });
  }

  int _initialValue(IngredientFlowState state, String key) {
    switch (key) {
      case 'smallKids':
        return state.smallKids;
      case 'kids':
        return state.kids;
      case 'adults':
        return state.adults;
      case 'elderly':
        return state.elderly;
    }
    return 0;
  }

  @override
  void dispose() {
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  void _increment(String key) {
    ref.read(ingredientFlowProvider.notifier).incrementAgeGroup(key);
    _syncControllers();
  }

  void _decrement(String key) {
    ref.read(ingredientFlowProvider.notifier).decrementAgeGroup(key);
    _syncControllers();
  }

  void _onSubmitted(String key, String value) {
    final parsed = int.tryParse(value);
    if (parsed == null || parsed < 0) return;
    final notifier = ref.read(ingredientFlowProvider.notifier);
    switch (key) {
      case 'smallKids':
        notifier.updateAgeGroupCount(
          smallKids: parsed,
          kids: _readInt('kids'),
          adults: _readInt('adults'),
          elderly: _readInt('elderly'),
        );
        break;
      case 'kids':
        notifier.updateAgeGroupCount(
          smallKids: _readInt('smallKids'),
          kids: parsed,
          adults: _readInt('adults'),
          elderly: _readInt('elderly'),
        );
        break;
      case 'adults':
        notifier.updateAgeGroupCount(
          smallKids: _readInt('smallKids'),
          kids: _readInt('kids'),
          adults: parsed,
          elderly: _readInt('elderly'),
        );
        break;
      case 'elderly':
        notifier.updateAgeGroupCount(
          smallKids: _readInt('smallKids'),
          kids: _readInt('kids'),
          adults: _readInt('adults'),
          elderly: parsed,
        );
        break;
    }
    _syncControllers();
  }

  int _readInt(String key) {
    final text = _controllers[key]?.text.trim() ?? '0';
    final parsed = int.tryParse(text);
    return (parsed != null && parsed >= 0) ? parsed : 0;
  }

  void _syncControllers() {
    final flow = ref.read(ingredientFlowProvider).state;
    _controllers['smallKids']?.text = flow.smallKids.toString();
    _controllers['kids']?.text = flow.kids.toString();
    _controllers['adults']?.text = flow.adults.toString();
    _controllers['elderly']?.text = flow.elderly.toString();
  }

  void _continue() {
    final flow = ref.read(ingredientFlowProvider).state;
    if (flow.participantTotal <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please add at least one participant.'),
          backgroundColor: AppTheme.chilliRed,
        ),
      );
      return;
    }
    context.push('/recipes/recommendations');
  }

  Widget _counter(String key, String label, String hint) {
    final flow = ref.watch(ingredientFlowProvider).state;
    final count = switch (key) {
      'smallKids' => flow.smallKids,
      'kids' => flow.kids,
      'adults' => flow.adults,
      'elderly' => flow.elderly,
      _ => 0,
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                label,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  color: AppTheme.ink,
                  fontSize: 14,
                ),
              ),
            ),
            Text(
              hint,
              style: const TextStyle(
                fontSize: 11,
                color: AppTheme.muted,
                fontStyle: FontStyle.italic,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            IconButton(
              icon: const Icon(Icons.remove),
              onPressed: count > 0 ? () => _decrement(key) : null,
              color: AppTheme.forestGreen,
              constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
            ),
            SizedBox(
              width: 70,
              child: TextField(
                controller: _controllers[key],
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                decoration: const InputDecoration(
                  border: OutlineInputBorder(),
                  contentPadding: EdgeInsets.symmetric(vertical: 8),
                ),
                onSubmitted: (v) => _onSubmitted(key, v),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.add),
              onPressed: () => _increment(key),
              color: AppTheme.forestGreen,
              constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
            ),
          ],
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(ingredientFlowProvider).state;
    final selectedCount = flow.selectedIngredients.length;
    final ae = flow.adultEquivalents;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Serving Size'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Who are you cooking for?',
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    color: AppTheme.ink,
                  ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Select the number of people in each age group. '
              'This scales ingredient quantities for your recipes.',
              style: TextStyle(fontSize: 14, color: AppTheme.muted),
            ),
            const SizedBox(height: 24),
            for (final e in _groups.entries)
              _counter(e.key, e.value.key, e.value.value),
            const SizedBox(height: 24),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppTheme.warmCream,
                borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                border: Border.all(color: AppTheme.lightBorder),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Total participants',
                        style: TextStyle(fontSize: 14, color: AppTheme.muted),
                      ),
                      Text(
                        '${flow.participantTotal}',
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.ink,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Adult equivalents',
                        style: TextStyle(fontSize: 14, color: AppTheme.muted),
                      ),
                      Text(
                        ae.toStringAsFixed(2),
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.forestGreen,
                        ),
                      ),
                    ],
                  ),
                  if (flow.participantTotal > 0) ...[
                    const SizedBox(height: 8),
                    Text(
                      'Scaling factor: ${(ae / flow.participantTotal).toStringAsFixed(2)}\u00d7 per person',
                      style: const TextStyle(fontSize: 12, color: AppTheme.muted),
                    ),
                  ],
                ],
              ),
            ),
            const Spacer(),
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: flow.participantTotal > 0 ? _continue : null,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.terracotta,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppTheme.radiusControl),
                  ),
                ),
                child: const Text(
                  'Get Recipe Recommendations',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Selected ingredients: $selectedCount',
              style: const TextStyle(fontSize: 13, color: AppTheme.muted),
            ),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }
}
