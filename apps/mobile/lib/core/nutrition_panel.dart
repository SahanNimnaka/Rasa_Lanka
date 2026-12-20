import 'package:flutter/material.dart';

import '../models/nutrition.dart';
import 'theme/app_theme.dart';

/// Small values keep one decimal; a precise-looking "564.9 kcal" would
/// overstate an estimate.
String formatNutrient(double value, String unit) {
  if (unit == 'kcal' || value >= 10) return '${value.round()} $unit';
  if (value > 0 && value < 0.05) return '<0.1 $unit';
  final text = value.toStringAsFixed(1);
  return '${text.endsWith('.0') ? text.substring(0, text.length - 2) : text} $unit';
}

/// Energy and nutrients of a recipe (per serving) or an ingredient (per 100 g).
class NutritionPanel extends StatelessWidget {
  final Nutrition nutrition;

  const NutritionPanel({super.key, required this.nutrition});

  @override
  Widget build(BuildContext context) {
    final n = nutrition;
    final main = <(String, double?, String)>[
      ('Energy', n.energyKcal, 'kcal'),
      ('Protein', n.protein, 'g'),
      ('Carbs', n.carbohydrate, 'g'),
      ('Fat', n.fat, 'g'),
    ];
    final more = <(String, double?, String)>[
      ('Saturated fat', n.saturatedFat, 'g'),
      ('Fibre', n.fibre, 'g'),
      ('Sodium', n.sodium, 'mg'),
      ('Potassium', n.potassium, 'mg'),
      ('Calcium', n.calcium, 'mg'),
      ('Iron', n.iron, 'mg'),
      ('Vitamin C', n.vitaminC, 'mg'),
      ('Vitamin A', n.vitaminA, 'µg'),
    ].where((item) => item.$2 != null).toList();
    final note = [
      if (n.foodName != null) 'Values are for: ${n.foodName}.',
      if (n.confidence == 'low')
        'Rough estimate: some amounts in this recipe had to be assumed.',
      if (n.saltNotCounted) 'Salt added to taste is not counted.',
      if (n.isPerServing)
        'Estimated from the ingredients, not reviewed by a nutritionist.',
      if (n.source != null) 'Source: ${n.source}.',
    ].join(' ');

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.local_fire_department_outlined,
                  size: 18,
                  color: AppTheme.terracotta,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text('Nutrition', style: AppTheme.displayStyle(17)),
                ),
                Text(
                  n.isPerServing ? 'Per serving' : 'Per 100 g',
                  style: const TextStyle(
                    color: AppTheme.muted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                for (var i = 0; i < main.length; i++) ...[
                  if (i > 0) const SizedBox(width: 6),
                  Expanded(child: _tile(main[i])),
                ],
              ],
            ),
            if (more.isNotEmpty)
              Theme(
                data: Theme.of(
                  context,
                ).copyWith(dividerColor: Colors.transparent),
                child: ExpansionTile(
                  tilePadding: EdgeInsets.zero,
                  dense: true,
                  title: const Text(
                    'More nutrients',
                    style: TextStyle(
                      color: AppTheme.terracotta,
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  children: [
                    for (final (label, value, unit) in more)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 5),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                label,
                                style: const TextStyle(color: AppTheme.muted),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Flexible(
                              child: Text(
                                '${label == 'Sodium' && n.saltNotCounted ? 'at least ' : ''}'
                                '${formatNutrient(value!, unit)}',
                                textAlign: TextAlign.right,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            if (note.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                note,
                style: const TextStyle(
                  color: AppTheme.muted,
                  fontSize: 11.5,
                  height: 1.4,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _tile((String, double?, String) item) {
    final (label, value, unit) = item;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
      decoration: BoxDecoration(
        color: AppTheme.sage.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppTheme.radiusControl),
      ),
      child: Column(
        children: [
          // Scales down instead of wrapping on narrow phones and large text.
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value == null ? '—' : formatNutrient(value, unit),
              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
            ),
          ),
          const SizedBox(height: 3),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              style: const TextStyle(color: AppTheme.muted, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }
}
