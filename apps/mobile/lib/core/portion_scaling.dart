import '../models/recipe.dart';

enum LineTreatment { scaled, aromatic, fryingOil, asWritten }

class PortionScale {
  final double factor;
  final double adultPortions;
  final double baseServings;
  final bool yieldEstimated;

  const PortionScale({
    required this.factor,
    required this.adultPortions,
    required this.baseServings,
    required this.yieldEstimated,
  });
}

class ScaledLine {
  final LineTreatment treatment;
  final String? label;
  final String? originalLabel;
  final bool isSpice;

  const ScaledLine({
    required this.treatment,
    required this.label,
    required this.originalLabel,
    required this.isSpice,
  });
}

const Set<String> scalableYieldBases = <String>{'source_stated', 'assumed'};

final RegExp _fryingOil = RegExp(
  r'\b(for (deep[- ]?)?frying|deep[- ]?fry(ing)?|to fry)\b',
  caseSensitive: false,
);
final RegExp _aromaticName = RegExp(
  r'\b(curry lea(f|ves)|karapincha|pandan|rampe|cinnamon|cardamom|cloves?|lemon ?grass|sera|bay lea(f|ves)|star anise|goraka|kaffir|lime lea(f|ves)|mace|nutmeg)\b',
  caseSensitive: false,
);
final RegExp _aromaticUnit = RegExp(
  r'^(sprigs?|leaf|leaves|small leaf|medium leaf|large leaf|sticks?|quills?|pods?|stalks?|bunch(es)?)$',
  caseSensitive: false,
);
final RegExp _spice = RegExp(
  r'\b(chill?i(es)?|chili|pepper|curry powder|turmeric|cumin|coriander|fennel|mustard|fenugreek|garam masala|paprika|cayenne)\b',
  caseSensitive: false,
);
final RegExp _notHot = RegExp(
  r'\b(bell pepper|capsicum)\b',
  caseSensitive: false,
);

PortionScale? recipePortionScale({
  required String? baseServings,
  required String? yieldBasis,
  required double adultPortions,
}) {
  final base = baseServings == null ? null : double.tryParse(baseServings);
  if (base == null || base <= 0) return null;
  if (!scalableYieldBases.contains(yieldBasis ?? '')) return null;
  if (adultPortions <= 0) return null;
  return PortionScale(
    factor: adultPortions / base,
    adultPortions: adultPortions,
    baseServings: base,
    yieldEstimated: yieldBasis == 'assumed',
  );
}

String lineNames(RecipeIngredient line) =>
    '${line.name} ${line.ingredientName ?? ''}';

LineTreatment classifyLine(RecipeIngredient line) {
  final names = lineNames(line);
  final unit = (line.originalUnitText ?? '').trim();
  if (_fryingOil.hasMatch(names)) return LineTreatment.fryingOil;
  if (!RegExp(r'garlic', caseSensitive: false).hasMatch(names) &&
      (_aromaticName.hasMatch(names) || _aromaticUnit.hasMatch(unit))) {
    return LineTreatment.aromatic;
  }
  final kind = line.quantity?['kind']?.toString();
  if (kind != 'exact' || line.baseQuantityValue == null) {
    return LineTreatment.asWritten;
  }
  return LineTreatment.scaled;
}

String? originalQuantityLabel(RecipeIngredient line) {
  final parts = <String>[
    if ((line.originalQuantityText ?? '').trim().isNotEmpty)
      line.originalQuantityText!.trim(),
    if ((line.originalUnitText ?? '').trim().isNotEmpty)
      line.originalUnitText!.trim(),
  ];
  if (parts.isNotEmpty) return parts.join(' ');
  final value = line.baseQuantityValue;
  if (value == null) return null;
  return formatAmount(value, line.originalUnitText);
}

ScaledLine scaleIngredientLine(RecipeIngredient line, PortionScale? scale) {
  final names = lineNames(line);
  final isSpice = _spice.hasMatch(names) && !_notHot.hasMatch(names);
  final treatment = classifyLine(line);
  final originalLabel = originalQuantityLabel(line);
  final value = line.baseQuantityValue;
  if (scale == null || treatment != LineTreatment.scaled || value == null) {
    return ScaledLine(
      treatment: treatment,
      label: originalLabel,
      originalLabel: originalLabel,
      isSpice: isSpice,
    );
  }
  final unit = line.originalUnitText;
  final amount = formatAmount(value * scale.factor, unit);
  final words = (line.originalQuantityText ?? '')
      .replaceFirst(RegExp(r'^[\s\d.,/½¼¾⅛⅜⅝⅞⅓⅔–-]+'), '')
      .trim();
  final unitPart =
      unit != null &&
          unit.trim().isNotEmpty &&
          !words.toLowerCase().contains(unit.trim().toLowerCase())
      ? unit.trim()
      : null;
  final label = <String?>[
    amount,
    words.isEmpty ? null : words,
    unitPart,
  ].whereType<String>().join(' ');
  return ScaledLine(
    treatment: treatment,
    label: label.isEmpty ? originalLabel : label,
    originalLabel: originalLabel,
    isSpice: isSpice,
  );
}

String? _fractionGlyph(double rest) {
  return switch (rest) {
    0.125 => '⅛',
    0.25 => '¼',
    0.375 => '⅜',
    0.5 => '½',
    0.625 => '⅝',
    0.75 => '¾',
    0.875 => '⅞',
    _ => null,
  };
}

String formatAmount(double value, String? unit) {
  final u = (unit ?? '').toLowerCase().trim();
  if (u == 'g' || u == 'ml') {
    final step = value < 20
        ? 1.0
        : value < 100
        ? 5.0
        : 10.0;
    final rounded = (value / step).round() * step;
    return _trimDecimal(rounded < step ? step : rounded);
  }
  if (u == 'kg' || u == 'l') {
    final rounded = (value / 0.05).round() * 0.05;
    return _trimDecimal(rounded < 0.05 ? 0.05 : rounded);
  }
  if (u == 'tsp' ||
      u == 'pinch' ||
      u == 'pinches' ||
      u == 'drop' ||
      u == 'drops') {
    return _fraction(value, 0.125);
  }
  if (u == 'tbsp' || u == 'cup' || u == 'cups' || u == 'lb' || u == 'oz') {
    return _fraction(value, 0.25);
  }
  return _fraction(value, 0.5);
}

String _fraction(double value, double step) {
  var rounded = (value / step).round() * step;
  if (rounded < step) rounded = step;
  final whole = (rounded + 1e-9).floor();
  final rest = ((rounded - whole) * 1000).round() / 1000;
  final glyph = _fractionGlyph(rest);
  if (rest == 0) return '$whole';
  if (glyph == null) return _trimDecimal(rounded);
  return whole > 0 ? '$whole $glyph' : glyph;
}

String _trimDecimal(double value) {
  final rounded = (value * 100).round() / 100;
  if (rounded == rounded.truncateToDouble()) return '${rounded.toInt()}';
  return rounded.toString();
}

String formatAdultPortions(double value) {
  final rounded = (value * 100).round() / 100;
  if (rounded == rounded.truncateToDouble()) return '${rounded.toInt()}';
  return rounded
      .toStringAsFixed(2)
      .replaceAll(RegExp(r'0+$'), '')
      .replaceAll(RegExp(r'\.$'), '');
}
