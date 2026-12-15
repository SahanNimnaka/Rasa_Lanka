class Ingredient {
  final int id;
  final String canonicalName;
  final String normalizedName;
  final String? description;
  final String status;
  final String? imageUrl;

  const Ingredient({
    required this.id,
    required this.canonicalName,
    required this.normalizedName,
    this.description,
    required this.status,
    this.imageUrl,
  });

  factory Ingredient.fromJson(Map json) {
    return Ingredient(
      id: (json['id'] as num?)?.toInt() ?? 0,
      canonicalName:
          json['canonical_name']?.toString() ?? json['name']?.toString() ?? '',
      normalizedName: json['normalized_name']?.toString() ?? '',
      description: json['description']?.toString(),
      status: json['status']?.toString() ?? 'active',
      imageUrl: json['image_url']?.toString(),
    );
  }
}
