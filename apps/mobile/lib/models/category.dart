class Category {
  final int id;
  final String name;
  final String slug;
  final String? description;
  final int sortOrder;
  final String? imageUrl;

  const Category({
    required this.id,
    required this.name,
    required this.slug,
    this.description,
    required this.sortOrder,
    this.imageUrl,
  });

  factory Category.fromJson(Map json) {
    return Category(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      slug: json['slug']?.toString() ?? '',
      description: json['description']?.toString(),
      sortOrder: (json['sort_order'] as num?)?.toInt() ?? 0,
      imageUrl: json['image_url']?.toString(),
    );
  }
}

const List<Category> canonicalCategories = <Category>[
  Category(id: 1, name: 'Brinjal', slug: 'brinjal', sortOrder: 1),
  Category(id: 2, name: 'Chicken', slug: 'chicken', sortOrder: 2),
  Category(id: 3, name: 'Jackfruit', slug: 'jackfruit', sortOrder: 3),
  Category(id: 4, name: 'Parippu', slug: 'parippu', sortOrder: 4),
  Category(id: 5, name: 'Potato', slug: 'potato', sortOrder: 5),
  Category(id: 6, name: 'Pumpkin', slug: 'pumpkin', sortOrder: 6),
];
