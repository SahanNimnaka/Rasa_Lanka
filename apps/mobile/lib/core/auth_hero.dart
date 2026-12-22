import 'package:flutter/material.dart';
import 'theme/app_theme.dart';
import 'widgets.dart';

/// A strip of dish photos with the logo overlapping it, for the sign-in and
/// sign-up screens: it shows what the app is for before asking for details.
class AuthHero extends StatelessWidget {
  const AuthHero({super.key, this.height = 150});

  final double height;

  static const _big = 'assets/images/recipes/chicken.jpg';
  static const _small = [
    'assets/images/recipes/pol-sambol.jpg',
    'assets/images/recipes/dhal-curry.jpg',
  ];

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Padding(
        padding: const EdgeInsets.only(bottom: 34),
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(AppTheme.radiusHero),
              child: SizedBox(
                height: height,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(flex: 2, child: _photo(_big)),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Expanded(child: _photo(_small[0])),
                          const SizedBox(height: 6),
                          Expanded(child: _photo(_small[1])),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: -30,
              child: Center(
                child: Container(
                  padding: const EdgeInsets.all(5),
                  decoration: BoxDecoration(
                    color: AppTheme.warmCream,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.12),
                        blurRadius: 18,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: const BrandLogo(size: 60, showWordmark: false),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _photo(String asset) => Image.asset(
    asset,
    fit: BoxFit.cover,
    errorBuilder: (_, _, _) => const ColoredBox(color: AppTheme.sage),
  );
}
