/// P4-01 age-group adult equivalents.
///
/// - Small kids (1-4 years): 0.46
/// - Kids (5-12 years): 0.77
/// - Adults (13-59 years): 1.00
/// - Elderly (60+ years): 0.80
///
/// Babies under one year are excluded (not part of the approved groups).
class AgeGroup {
  const AgeGroup._();

  static const double smallKidsFactor = 0.46;
  static const double kidsFactor = 0.77;
  static const double adultFactor = 1.00;
  static const double elderlyFactor = 0.80;

  static double adultEquivalents({
    required int smallKids,
    required int kids,
    required int adults,
    required int elderly,
  }) {
    return smallKids * smallKidsFactor +
        kids * kidsFactor +
        adults * adultFactor +
        elderly * elderlyFactor;
  }

  /// Average factor for the selected groups: total adult equivalents divided
  /// by the total number of participants.
  static double averageFactor({
    required int smallKids,
    required int kids,
    required int adults,
    required int elderly,
  }) {
    final total = smallKids + kids + adults + elderly;
    if (total <= 0) {
      throw ArgumentError('At least one participant is required.');
    }
    return adultEquivalents(
          smallKids: smallKids,
          kids: kids,
          adults: adults,
          elderly: elderly,
        ) /
        total;
  }
}

/// Validates that no group contains a negative count and that the total is
/// greater than zero.
void validateAgeGroupCounts({
  required int smallKids,
  required int kids,
  required int adults,
  required int elderly,
}) {
  if (smallKids < 0 || kids < 0 || adults < 0 || elderly < 0) {
    throw ArgumentError('Age group counts cannot be negative.');
  }
  if (smallKids + kids + adults + elderly <= 0) {
    throw ArgumentError('At least one participant is required.');
  }
}
