import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/image_assets.dart';
import '../core/theme/app_theme.dart';
import '../services/auth_provider.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _fade;
  late final Animation<double> _scale;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..forward();
    _fade = CurvedAnimation(parent: _controller, curve: Curves.easeOut);
    _scale = Tween<double>(
      begin: 0.92,
      end: 1,
    ).animate(CurvedAnimation(parent: _controller, curve: Curves.easeOutBack));
    unawaited(_initialise());
  }

  Future<void> _initialise() async {
    final auth = ref.read(authProvider);
    final started = DateTime.now();
    try {
      await auth.restore();
    } catch (_) {}
    final elapsed = DateTime.now().difference(started);
    const minimum = Duration(milliseconds: 1500);
    if (elapsed < minimum) {
      await Future<void>.delayed(minimum - elapsed);
    }
    if (!mounted) return;
    final String destination;
    if (!auth.onboardingSeen) {
      destination = '/onboarding';
    } else if (auth.isLoggedIn) {
      destination = '/home';
    } else {
      destination = '/login';
    }
    context.go(destination);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.forestGreen,
      body: Stack(
        children: [
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            height: MediaQuery.sizeOf(context).height * 0.32,
            child: Container(color: AppTheme.forestDeep),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: MediaQuery.sizeOf(context).height * 0.16,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                _circleImage('assets/images/ingredients/red-lentils.jpg', 96),
                const SizedBox(width: 14),
                _circleImage('assets/images/recipes/dhal-curry.jpg', 150),
                const SizedBox(width: 14),
                _circleImage('assets/images/ingredients/coconut-milk.jpg', 96),
              ],
            ),
          ),
          SafeArea(
            child: Center(
              child: FadeTransition(
                opacity: _fade,
                child: ScaleTransition(
                  scale: _scale,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 128,
                        height: 128,
                        decoration: BoxDecoration(
                          color: AppTheme.warmCream.withValues(alpha: 0.12),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: AppTheme.warmCream.withValues(alpha: 0.25),
                          ),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(18),
                          child: Image.asset(kLogoAsset, fit: BoxFit.contain),
                        ),
                      ),
                      const SizedBox(height: 20),
                      Text(
                        'RasaLanka',
                        style: AppTheme.displayStyle(
                          40,
                          color: const Color(0xFFFFFAF2),
                        ),
                      ),
                      const SizedBox(height: 10),
                      const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.auto_awesome,
                            size: 16,
                            color: Color(0xFFF6C75A),
                          ),
                          SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              'Discover Sri Lankan Recipes From Your Ingredients.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: Color(0xFFFFFAF2),
                                fontSize: 14,
                                height: 1.4,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 28),
                      SizedBox(
                        width: 170,
                        child: TweenAnimationBuilder<double>(
                          tween: Tween<double>(begin: 0, end: 1),
                          duration: const Duration(milliseconds: 1300),
                          builder: (context, value, _) {
                            return ClipRRect(
                              borderRadius: BorderRadius.circular(999),
                              child: LinearProgressIndicator(
                                value: value,
                                minHeight: 6,
                                backgroundColor: AppTheme.warmCream.withValues(
                                  alpha: 0.22,
                                ),
                                valueColor: const AlwaysStoppedAnimation(
                                  AppTheme.terracotta,
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _circleImage(String asset, double size) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: const Color(0xFFFFFAF2), width: 3),
      ),
      child: ClipOval(
        child: Image.asset(
          asset,
          fit: BoxFit.cover,
          errorBuilder: (_, _, _) => Container(color: AppTheme.sage),
        ),
      ),
    );
  }
}
