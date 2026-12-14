class ApiException implements Exception {
  final String code;
  final String message;
  final Map<String, dynamic>? details;

  const ApiException({
    required this.code,
    required this.message,
    this.details,
  });

  factory ApiException.fromJson(Map<dynamic, dynamic> json) {
    final error = json['error'];
    if (error is Map) {
      return ApiException(
        code: error['code']?.toString() ?? 'unknown',
        message: error['message']?.toString() ?? 'Unknown error',
        details: error['details'],
      );
    }
    return ApiException(
      code: 'unknown',
      message: json['message']?.toString() ?? 'Unknown error',
    );
  }

  @override
  String toString() => 'ApiException($code): $message';
}
