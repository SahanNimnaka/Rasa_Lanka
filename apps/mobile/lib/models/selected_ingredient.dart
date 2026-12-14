/// An ingredient selected by the customer during the identification flow.
///
/// `source` is 'catalogue' when the customer picked from the catalogue or
/// 'recognition' when a suggestion was accepted. The backend normalises the
/// source on persist; we only use it for UI distinction.
class SelectedIngredient {
  final int ingredientId;
  final String ingredientName;
  final String quantity; // kept as string to preserve source wording
  final String unit;
  final String source;

  const SelectedIngredient({
    required this.ingredientId,
    required this.ingredientName,
    required this.quantity,
    required this.unit,
    required this.source,
  });

  SelectedIngredient copyWith({
    int? ingredientId,
    String? ingredientName,
    String? quantity,
    String? unit,
    String? source,
  }) {
    return SelectedIngredient(
      ingredientId: ingredientId ?? this.ingredientId,
      ingredientName: ingredientName ?? this.ingredientName,
      quantity: quantity ?? this.quantity,
      unit: unit ?? this.unit,
      source: source ?? this.source,
    );
  }
}

/// Approved measurement units for ingredient quantities (client-only system).
/// Units are free-text but this list is offered as suggestions. The backend
/// stores whatever unit string the customer enters.
const List<String> kMeasurementUnits = [
  'g',
  'kg',
  'ml',
  'l',
  'cup',
  'tsp',
  'tbsp',
  'piece',
  'sprig',
  'pinch',
];

const String kDefaultQuantity = '1';
const String kDefaultUnit = 'piece';

SelectedIngredient defaultSelectedIngredient({
  required int ingredientId,
  required String ingredientName,
}) {
  return SelectedIngredient(
    ingredientId: ingredientId,
    ingredientName: ingredientName,
    quantity: kDefaultQuantity,
    unit: kDefaultUnit,
    source: 'catalogue',
  );
}

/// Validates a user-entered quantity string. Returns null when valid or an
/// error message when invalid.
String? validateQuantity(String? value) {
  if (value == null || value.trim().isEmpty) {
    return 'Enter a quantity.';
  }
  if (value.trim().startsWith('-')) {
    return 'Quantity cannot be negative.';
  }
  final parsed = num.tryParse(value.trim());
  if (parsed == null) {
    return 'Enter a valid number.';
  }
  if (parsed <= 0) {
    return 'Quantity must be greater than zero.';
  }
  return null;
}
