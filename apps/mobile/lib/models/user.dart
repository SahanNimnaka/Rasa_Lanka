class User {
  final int id;
  final String name;
  final String email;
  final String? role;
  final bool emailVerified;

  const User({
    required this.id,
    required this.name,
    required this.email,
    this.role,
    required this.emailVerified,
  });

  factory User.fromJson(Map json) {
    return User(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString(),
      emailVerified: json['email_verified_at'] != null,
    );
  }
}
