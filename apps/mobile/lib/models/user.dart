class User {
  final int id;
  final String name;
  final String email;
  final String? role;
  final bool emailVerified;
  final String? createdAt;

  const User({
    required this.id,
    required this.name,
    required this.email,
    this.role,
    required this.emailVerified,
    this.createdAt,
  });

  factory User.fromJson(Map json) {
    return User(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString(),
      emailVerified: json['email_verified_at'] != null,
      createdAt: json['created_at']?.toString(),
    );
  }

  String get initials {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty);
    if (parts.isEmpty) {
      final local = email.split('@').first;
      return local.isEmpty ? 'R' : local[0].toUpperCase();
    }
    final buffer = StringBuffer();
    for (final part in parts.take(2)) {
      buffer.write(part[0].toUpperCase());
    }
    return buffer.toString();
  }

  String get firstName {
    final trimmed = name.trim();
    if (trimmed.isEmpty) return '';
    return trimmed.split(RegExp(r'\s+')).first;
  }
}
