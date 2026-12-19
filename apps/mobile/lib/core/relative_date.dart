const _months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', //
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/// "today", "yesterday", "3 days ago" or "5 Dec 2026" for an ISO 8601 time,
/// by calendar day in the device's time zone. Null when it cannot be read.
String? relativeDay(String? iso, {DateTime? now}) {
  final date = iso == null ? null : DateTime.tryParse(iso)?.toLocal();
  if (date == null) return null;
  final today = now ?? DateTime.now();
  // UTC dates, so a daylight-saving change cannot shorten a day.
  final days = DateTime.utc(
    today.year,
    today.month,
    today.day,
  ).difference(DateTime.utc(date.year, date.month, date.day)).inDays;
  if (days <= 0) return 'today';
  if (days == 1) return 'yesterday';
  if (days < 7) return '$days days ago';
  return '${date.day} ${_months[date.month - 1]} ${date.year}';
}
