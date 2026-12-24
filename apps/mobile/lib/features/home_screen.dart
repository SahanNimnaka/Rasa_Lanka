import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/motion.dart';
import '../core/errors.dart';
import '../core/image_assets.dart';
import '../core/recipe_card.dart';
import '../core/skeletons.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../models/category.dart';
import '../models/recipe.dart';
import '../services/auth_provider.dart';
import '../services/catalog_service.dart';
import '../utils/recipe_picks.dart';
import 'ingredients/ingredient_flow_provider.dart';
import 'main_navigation.dart';
import 'recipes/save_recipe_button.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  List<Category> _categories = canonicalCategories;
  List<RecipeSummary> _recipes = const [];
  List<RecipeSummary> _quick = const [];

  /// Known only when the whole catalogue fitted in one page.
  int? _recipeCount;
  final String _greeting = timeOfDayGreeting(DateTime.now().hour);

  static const _homeCount = 6;
  static const _pool = 60;
  static const _quickMaxMinutes = 30;
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final catalog = ref.read(catalogServiceProvider);
      final results = await Future.wait<dynamic>([
        catalog.fetchCategories(),
        catalog.fetchRecipes(page: 1, perPage: _pool),
      ]);
      if (!mounted) return;
      final categories = results[0] as List<Category>;
      final pool = results[1] as List<RecipeSummary>;
      final recipes = pickVariedRecipes(pool, _homeCount);
      setState(() {
        if (categories.isNotEmpty) _categories = categories;
        _recipes = recipes;
        _quick = pickVariedRecipes(
          quickRecipes(pool, _quickMaxMinutes, exclude: recipes),
          8,
        );
        _recipeCount = pool.length < _pool ? pool.length : null;
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = friendlyError(error);
        _isLoading = false;
      });
    }
  }

  Future<void> _requireLoginOr(String path) async {
    final loggedIn = ref.read(authProvider).isLoggedIn;
    if (!loggedIn) {
      final proceed = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Log in to continue'),
          content: const Text(
            'You need a RasaLanka account to use pantry, profile and ingredient scanning features.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Browse as guest'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('Log in'),
            ),
          ],
        ),
      );
      if (proceed == true && mounted) {
        context.push('/login');
      }
      return;
    }
    context.push(path);
  }

  void _startScan(String source) {
    ref.read(ingredientFlowProvider.notifier).clearFlow();
    context.push('/ingredients/camera?autopick=$source');
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final firstName = auth.user?.firstName ?? '';
    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _load,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 36),
            children: cascadeIn([
              Row(
                children: [
                  const Expanded(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: BrandLogo(size: 38),
                    ),
                  ),
                  const SizedBox(width: 12),
                  if (auth.isLoggedIn)
                    IconButton(
                      tooltip: 'Profile',
                      onPressed: () => context.push('/profile'),
                      icon: CircleAvatar(
                        radius: 19,
                        backgroundColor: AppTheme.forestGreen,
                        child: Text(
                          auth.user?.initials ?? 'R',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 13,
                          ),
                        ),
                      ),
                    )
                  else
                    FilledButton(
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(88, 40),
                        padding: const EdgeInsets.symmetric(horizontal: 18),
                      ),
                      onPressed: () => context.push('/login'),
                      child: const Text('Log in'),
                    ),
                ],
              ),
              const SizedBox(height: 18),
              _hero(firstName),
              const SizedBox(height: 14),
              _searchField(),
              const SizedBox(height: 14),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _actionCard(
                        color: AppTheme.terracotta,
                        icon: Icons.photo_camera_outlined,
                        title: 'Scan Ingredients',
                        subtitle:
                            'Photograph your ingredients, then confirm them',
                        onTap: () => auth.isLoggedIn
                            ? _startScan('camera')
                            : _requireLoginOr('/ingredients/camera'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _actionCard(
                        color: AppTheme.forestGreen,
                        icon: Icons.image_outlined,
                        title: 'Upload Image',
                        subtitle: 'Choose an image from your gallery',
                        onTap: () => auth.isLoggedIn
                            ? _startScan('gallery')
                            : _requireLoginOr('/ingredients/camera'),
                        tinted: true,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (final (index, (icon, label, path)) in const [
                      (Icons.kitchen_outlined, 'My Pantry', '/pantry'),
                      (
                        Icons.restaurant_menu,
                        'Cook from Pantry',
                        '/recipes/recommendations?source=pantry',
                      ),
                      (Icons.history, 'Recently Viewed', '/history'),
                    ].indexed) ...[
                      if (index > 0) const SizedBox(width: 10),
                      Expanded(
                        child: _shortcutTile(
                          icon: icon,
                          label: label,
                          onTap: () => _requireLoginOr(path),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 24),
              const SectionHeading('Browse by Category'),
              const SizedBox(height: 12),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 3,
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 0.92,
                ),
                itemCount: _categories.length,
                itemBuilder: (context, index) {
                  final category = _categories[index];
                  return _categoryTile(category);
                },
              ),
              if (_quick.length >= 2) ...[
                const SizedBox(height: 24),
                const SectionHeading('Ready in $_quickMaxMinutes minutes'),
                const SizedBox(height: 2),
                const Text(
                  'Quick dishes for a busy day',
                  style: TextStyle(color: AppTheme.muted, fontSize: 12),
                ),
                const SizedBox(height: 12),
                _quickRow(),
              ],
              const SizedBox(height: 24),
              SectionHeading(
                'Sri Lankan Recipes',
                actionLabel: 'See all',
                onAction: () => context.push('/recipes/browse'),
              ),
              const SizedBox(height: 12),
              if (_errorMessage != null && _recipes.isEmpty) ...[
                ErrorBanner(message: _errorMessage!, onRetry: _load),
                const SizedBox(height: 12),
                const EmptyState(
                  icon: Icons.restaurant,
                  title: 'Recipes could not be loaded.',
                ),
              ] else if (_recipes.isEmpty && !_isLoading)
                const EmptyState(
                  icon: Icons.restaurant,
                  title: 'No recipes yet',
                  message: 'Published recipes will appear here.',
                )
              else
                LayoutBuilder(
                  builder: (context, constraints) {
                    const columns = 2;
                    const spacing = 12.0;
                    final tileWidth =
                        (constraints.maxWidth - spacing * (columns - 1)) /
                        columns;
                    return GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: columns,
                        crossAxisSpacing: spacing,
                        mainAxisSpacing: spacing,
                        // Tile height comes from the card's real content
                        // (scaled image + fixed text lines at the current
                        // font scale) rather than a fixed aspect ratio.
                        mainAxisExtent: RecipeCard.gridItemExtent(
                          context,
                          tileWidth,
                        ),
                      ),
                      itemCount: _recipes.isEmpty ? 4 : _recipes.length,
                      itemBuilder: (context, index) {
                        if (_recipes.isEmpty) {
                          return const RecipeCardSkeleton();
                        }
                        final recipe = _recipes[index];
                        return RecipeCard(
                          recipe: recipe,
                          compact: true,
                          imageAction: SaveRecipeButton(
                            recipeId: recipe.id,
                            recipeName: recipe.name,
                            onImage: true,
                          ),
                          onTap: () => context.push('/recipes/${recipe.id}'),
                        );
                      },
                    );
                  },
                ),
              if (_errorMessage != null && _recipes.isNotEmpty) ...[
                const SizedBox(height: 12),
                ErrorBanner(message: _errorMessage!, onRetry: _load),
              ],
              const SizedBox(height: 8),
            ]),
          ),
        ),
      ),
      bottomNavigationBar: const MainNavigation(currentIndex: 0),
    );
  }

  /// Looks like a field, but opens the search screen with the keyboard ready.
  Widget _searchField() {
    return Semantics(
      button: true,
      label: 'Search recipes',
      excludeSemantics: true,
      child: Material(
        color: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTheme.radiusCard),
          side: const BorderSide(color: AppTheme.lightBorder),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => context.push('/recipes/browse?focus=search'),
          child: const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(
              children: [
                Icon(Icons.search, color: AppTheme.terracotta, size: 22),
                SizedBox(width: 12),
                Expanded(
                  child: Text(
                    'What would you like to cook?',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: AppTheme.muted, fontSize: 15),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _hero(String firstName) {
    final chips = [
      if (_recipeCount != null && _recipeCount! > 0) '$_recipeCount recipes',
      if (_categories.isNotEmpty) '${_categories.length} categories',
    ];
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppTheme.radiusHero),
      child: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color(0xFF3A6B54),
              AppTheme.forestGreen,
              Color(0xFF1F3B2F),
            ],
          ),
        ),
        child: Stack(
          children: [
            Positioned(
              right: -50,
              bottom: -50,
              child: Container(
                width: 190,
                height: 190,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFFF6C75A).withValues(alpha: 0.15),
                ),
              ),
            ),
            Positioned(
              right: -34,
              top: 0,
              bottom: 0,
              child: Center(
                child: Container(
                  width: 150,
                  height: 150,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.2),
                      width: 4,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.25),
                        blurRadius: 20,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  // The plate rolls in from the right edge and settles.
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(begin: 1, end: 0),
                    duration: const Duration(milliseconds: 900),
                    curve: Curves.easeOutBack,
                    builder: (context, t, child) => Transform.translate(
                      offset: Offset(40 * t, 0),
                      child: Transform.rotate(angle: 1.2 * t, child: child),
                    ),
                    child: ClipOval(
                      child: Image.asset(
                        'assets/images/recipes/pumpkin.jpg',
                        fit: BoxFit.cover,
                        errorBuilder: (_, _, _) =>
                            const ColoredBox(color: AppTheme.forestDeep),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            Padding(
              // Leaves room on the right for the plate photo.
              padding: const EdgeInsets.fromLTRB(22, 22, 120, 22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Eyebrow(
                    'Ayubowan · $_greeting',
                    color: const Color(0xFFF6C75A),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    firstName.isEmpty ? 'Welcome' : 'Welcome, $firstName',
                    style: AppTheme.displayStyle(28, color: Colors.white),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Discover Sri Lankan recipes from the ingredients you have.',
                    style: TextStyle(color: Colors.white, height: 1.45),
                  ),
                  if (chips.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final chip in chips)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(99),
                            ),
                            child: Text(
                              chip,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: AppTheme.forestGreen,
                      minimumSize: const Size(0, 40),
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      shape: const StadiumBorder(),
                    ),
                    onPressed: () => context.push('/recipes/browse'),
                    icon: const Icon(Icons.restaurant_menu, size: 18),
                    label: const Text('Browse recipes'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Quick dishes as photo tiles that scroll sideways.
  Widget _quickRow() {
    final scale = MediaQuery.textScalerOf(context).scale(1);
    return SizedBox(
      height: 180 * scale.clamp(1.0, 1.4),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: _quick.length,
        separatorBuilder: (_, _) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          final recipe = _quick[index];
          final asset = recipeImageAssetForName(recipe.name);
          final hasUrl = recipe.imageUrl != null && recipe.imageUrl!.isNotEmpty;
          return SizedBox(
            width: 150,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: Material(
                color: AppTheme.sage,
                child: InkWell(
                  onTap: () => context.push('/recipes/${recipe.id}'),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      if (hasUrl)
                        RecipeImage(
                          imageUrl: recipe.imageUrl,
                          name: recipe.name,
                          width: double.infinity,
                          height: double.infinity,
                        )
                      else if (asset != null)
                        Image.asset(asset, fit: BoxFit.cover),
                      const DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [Color(0x1A000000), Color(0xCC000000)],
                          ),
                        ),
                      ),
                      Positioned(
                        top: 8,
                        left: 8,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.9),
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.schedule, size: 12),
                              const SizedBox(width: 3),
                              Text(
                                '${recipeMinutes(recipe)} min',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      Positioned(
                        left: 10,
                        right: 10,
                        bottom: 10,
                        child: Text(
                          recipe.name,
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.displayStyle(
                            14,
                            color: Colors.white,
                          ).copyWith(height: 1.25),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _actionCard({
    required Color color,
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
    bool tinted = false,
  }) {
    return Card(
      color: tinted ? AppTheme.sage.withValues(alpha: 0.55) : Colors.white,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: tinted ? 0.16 : 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(icon, color: color, size: 24),
              ),
              const SizedBox(height: 12),
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                subtitle,
                style: const TextStyle(
                  color: AppTheme.muted,
                  fontSize: 12,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _shortcutTile({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: AppTheme.forestGreen, size: 22),
              const SizedBox(height: 6),
              Text(
                label,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 12,
                ),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _categoryTile(Category category) {
    final asset = categoryImageAsset(category.slug);
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: () => context.push('/recipes/browse?category=${category.slug}'),
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (category.imageUrl != null && category.imageUrl!.isNotEmpty)
              RecipeImage(
                imageUrl: category.imageUrl,
                name: category.name,
                width: double.infinity,
                height: double.infinity,
              )
            else if (asset != null)
              Image.asset(asset, fit: BoxFit.cover)
            else
              Container(color: AppTheme.sage),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Colors.transparent, Color(0xBF1F2A22)],
                ),
              ),
            ),
            Positioned(
              left: 10,
              right: 10,
              bottom: 9,
              child: Text(
                category.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                  fontSize: 13,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
