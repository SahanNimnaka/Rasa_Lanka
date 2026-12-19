import 'package:dio/dio.dart';

class ApiException implements Exception {
  final String code;
  final int? statusCode;
  final String message;
  final dynamic details;

  const ApiException({
    required this.code,
    required this.message,
    this.statusCode,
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

  /// Builds an exception from a failed request, using the API's error envelope
  /// when there is one and a readable connection message otherwise.
  factory ApiException.fromDio(DioException error) {
    final data = error.response?.data;
    final statusCode = error.response?.statusCode;
    if (data is Map) {
      final parsed = ApiException.fromJson(data);
      return ApiException(
        code: parsed.code,
        message: parsed.message,
        statusCode: statusCode,
        details: parsed.details,
      );
    }
    return ApiException(
      code: statusCode == null ? 'network_error' : 'http_$statusCode',
      message: friendlyError(error),
      statusCode: statusCode,
    );
  }

  /// The message followed by one line per invalid field.
  String get displayMessage {
    final fields = details;
    if (fields is! Map) return message;
    return [
      message,
      for (final entry in fields.entries)
        if (firstDetail(entry.value) case final String text)
          '${entry.key}: $text',
    ].join('\n');
  }

  String? get firstDetailMessage {
    final value = firstDetail(details);
    return value;
  }

  static String? firstDetail(dynamic value) {
    if (value is String && value.trim().isNotEmpty) return value.trim();
    if (value is List) {
      for (final item in value) {
        final found = firstDetail(item);
        if (found != null) return found;
      }
      return null;
    }
    if (value is Map) {
      for (final item in value.values) {
        final found = firstDetail(item);
        if (found != null) return found;
      }
      return null;
    }
    return null;
  }

  @override
  String toString() => 'ApiException($code): $message';
}

String friendlyError(Object error) {
  if (error is ApiException) {
    if (error.statusCode == 401 || error.code == 'unauthenticated') {
      return error.firstDetailMessage ?? 'Invalid email or password.';
    }
    final detail = error.firstDetailMessage;
    if (detail != null && detail != error.message) return detail;
    return error.message;
  }
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map) {
      final parsed = ApiException.fromJson(data);
      return friendlyError(
        ApiException(
          code: parsed.code,
          message: parsed.message,
          statusCode: error.response?.statusCode,
          details: parsed.details,
        ),
      );
    }
    switch (error.type) {
      case DioExceptionType.connectionError:
        return 'Cannot reach the server. Start the RasaLanka API and try again.';
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return 'The server took too long to respond. Please try again.';
      case DioExceptionType.badCertificate:
        return 'Secure connection to the server failed.';
      case DioExceptionType.cancel:
        return 'Request cancelled.';
      default:
        break;
    }
    final status = error.response?.statusCode;
    if (status == 401) return 'Your session has expired. Please log in again.';
    if (status == 403) return 'You do not have permission for this action.';
    if (status == 404) return 'The requested item was not found.';
    if (status != null && status >= 500) {
      return 'The server ran into a problem. Please try again.';
    }
    return 'Something went wrong. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
