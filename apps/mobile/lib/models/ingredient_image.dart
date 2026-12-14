class IngredientImage {
  final int id;
  final String storageKey;
  final String? originalName;
  final String? mimeType;
  final int? fileSize;
  final String? expiresAt;
  final String? url;

  const IngredientImage({
    required this.id,
    required this.storageKey,
    this.originalName,
    this.mimeType,
    this.fileSize,
    this.expiresAt,
    this.url,
  });

  factory IngredientImage.fromJson(Map json) {
    return IngredientImage(
      id: (json['id'] as num?)?.toInt() ?? 0,
      storageKey: json['storage_key']?.toString() ?? '',
      originalName: json['original_name']?.toString(),
      mimeType: json['mime_type']?.toString(),
      fileSize: (json['file_size'] as num?)?.toInt(),
      expiresAt: json['expires_at']?.toString(),
      url: json['url']?.toString(),
    );
  }
}
