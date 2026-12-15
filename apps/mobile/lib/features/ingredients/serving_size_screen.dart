import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/portion_scaling.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import 'ingredient_flow_provider.dart';

class _Group {
  final String key;
  final String label;
  final String factorLabel;

  const _Group(this.key, this.label, this.factorLabel);
}

const List<_Group> _groups = <_Group>[
  _Group('smallKids', 'Small kids (1–4 yrs)', '×0.46'),
  _Group('kids', 'Kids (5–12 yrs)', '×0.77'),
  _Group('adults', 'Adults & teens (13–59 yrs)', '×1.0'),
  _Group('elderly', 'Elderly (60+ yrs)', '×0.8'),
];

class ServingSizeScreen extends ConsumerStatefulWidget {
  const ServingSizeScreen({super.key});

  @override
  ConsumerState<ServingSizeScreen> createState() => _ServingSizeScreenState();
}

class _ServingSizeScreenState extends ConsumerState<ServingSizeScreen> {
  final Map<String, TextEditingController> _controllers = {};

  @override
  void initState() {
    super.initState();
    final flow = ref.read(ingredientFlowProvider).state;
    for (final group in _groups) {
      _controllers[group.key] = TextEditingController(
        text: '${_countFor(flow, group.key)}',
      );
    }
  }

  @override
  void dispose() {
    for (final controller in _controllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  int _countFor(IngredientFlowState flow, String key) {
    return switch (key) {
      'smallKids' => flow.smallKids,
      'kids' => flow.kids,
      'adults' => flow.adults,
      _ => flow.elderly,
    };
  }

  void _onTyped(String key, String value) {
    final parsed = int.tryParse(value.trim());
    final notifier = ref.read(ingredientFlowProvider.notifier);
    if (parsed == null) {
      if (value.trim().isEmpty) notifier.setAgeGroupCount(key, 0);
      return;
    }
    notifier.setAgeGroupCount(key, parsed);
  }

  void _step(String key, bool increment) {
    final notifier = ref.read(ingredientFlowProvider.notifier);
    if (increment) {
      notifier.incrementAgeGroup(key);
    } else {
      notifier.decrementAgeGroup(key);
    }
    final flow = ref.read(ingredientFlowProvider).state;
    _controllers[key]?.text = '${_countFor(flow, key)}';
  }

  @override
  Widget build(BuildContext context) {
    final flow = ref.watch(ingredientFlowProvider).state;
    final ae = flow.adultEquivalents;
    final peopleWord = flow.participantTotal == 1 ? 'person' : 'people';

    return Scaffold(
      appBar: const BackAppBar('Serving Size'),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 20),
                children: [
                  Center(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: Image.asset(
                        'assets/images/recipes/dhal-curry.jpg',
                        width: 200,
                        height: 110,
                        fit: BoxFit.cover,
                        errorBuilder: (_, _, _) => Container(
                          width: 200,
                          height: 110,
                          color: AppTheme.sage,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'Serving Size',
                    textAlign: TextAlign.center,
                    style: AppTheme.displayStyle(28),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'Who are you cooking for?',
                    style: AppTheme.displayStyle(20),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Add everyone by age so we can estimate how much of each ingredient you need. Up to 20 people.',
                    style: TextStyle(color: AppTheme.muted, height: 1.5),
                  ),
                  const SizedBox(height: 20),
                  for (final group in _groups) _counter(group, flow),
                  const SizedBox(height: 20),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.sage.withValues(alpha: 0.65),
                      borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                      border: Border.all(
                        color: AppTheme.forestGreen.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${flow.participantTotal} $peopleWord · about ${formatAdultPortions(ae)} adult ${ae == 1 ? 'portion' : 'portions'}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            color: AppTheme.forestGreen,
                            fontSize: 15,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Adult portions use provisional energy factors (small kids ×0.46, kids ×0.77, adults ×1.0, elderly ×0.8). Amounts are estimates, not nutrition advice.',
                          style: TextStyle(
                            color: AppTheme.muted,
                            fontSize: 12,
                            height: 1.45,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    '${flow.selectedIngredients.length} selected ${flow.selectedIngredients.length == 1 ? 'ingredient' : 'ingredients'}',
                    style: const TextStyle(color: AppTheme.muted, fontSize: 13),
                  ),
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
                child: RLButton(
                  'Find Recipes',
                  icon: Icons.restaurant_menu,
                  onPressed: flow.participantTotal > 0
                      ? () => context.push('/recipes/recommendations')
                      : null,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _counter(_Group group, IngredientFlowState flow) {
    final count = _countFor(flow, group.key);
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    group.label,
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    group.factorLabel,
                    style: const TextStyle(color: AppTheme.muted, fontSize: 12),
                  ),
                ],
              ),
            ),
            IconButton(
              icon: const Icon(Icons.remove),
              tooltip: 'Remove one',
              color: AppTheme.forestGreen,
              onPressed: count > 0 ? () => _step(group.key, false) : null,
            ),
            SizedBox(
              width: 56,
              child: TextField(
                controller: _controllers[group.key],
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                decoration: const InputDecoration(
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(vertical: 10),
                ),
                onChanged: (value) => _onTyped(group.key, value),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.add),
              tooltip: 'Add one',
              color: AppTheme.forestGreen,
              onPressed: flow.participantTotal >= 20
                  ? null
                  : () => _step(group.key, true),
            ),
          ],
        ),
      ),
    );
  }
}
