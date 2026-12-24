import 'package:flutter/material.dart';

abstract class AppTheme {
  static const Color terracotta = Color(0xFFB9442B);
  static const Color terracottaDark = Color(0xFF8F3523);
  static const Color forestGreen = Color(0xFF315B48);
  static const Color forestDeep = Color(0xFF244537);
  static const Color warmCream = Color(0xFFFBF7EF);
  static const Color creamCard = Color(0xFFFFFDF9);
  static const Color ink = Color(0xFF30332D);
  static const Color muted = Color(0xFF6B6A61);
  static const Color chilliRed = Color(0xFFA83B2A);
  static const Color lightBorder = Color(0xFFEAE5DA);
  static const Color sage = Color(0xFFE5EBDD);
  static const Color sageDarkText = Color(0xFF315B48);
  static const Color logoBrown = Color(0xFF3B1F14);
  static const Color logoGold = Color(0xFFA86B00);

  static const double radiusCard = 14.0;
  static const double radiusControl = 10.0;
  static const double radiusSheet = 20.0;
  static const double radiusHero = 28.0;

  static const List<String> serifFallback = <String>[
    'Palatino Linotype',
    'Book Antiqua',
    'Georgia',
    'Times New Roman',
    'serif',
  ];

  static TextStyle displayStyle(double size, {Color color = ink}) {
    return TextStyle(
      fontFamily: 'Georgia',
      fontFamilyFallback: serifFallback,
      fontSize: size,
      fontWeight: FontWeight.w600,
      height: 1.15,
      letterSpacing: -0.4,
      color: color,
    );
  }

  static ThemeData light() {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: terracotta,
      onPrimary: Colors.white,
      primaryContainer: sage,
      onPrimaryContainer: forestGreen,
      secondary: forestGreen,
      onSecondary: Colors.white,
      secondaryContainer: sage,
      onSecondaryContainer: forestGreen,
      tertiary: terracottaDark,
      onTertiary: Colors.white,
      error: chilliRed,
      onError: Colors.white,
      surface: Colors.white,
      onSurface: ink,
      onSurfaceVariant: muted,
      outline: lightBorder,
      outlineVariant: lightBorder,
      surfaceContainerHighest: sage,
    );

    final inputBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(radiusControl),
      borderSide: const BorderSide(color: lightBorder),
    );
    final focusedBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(radiusControl),
      borderSide: const BorderSide(color: terracotta, width: 1.6),
    );
    final errorBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(radiusControl),
      borderSide: const BorderSide(color: chilliRed, width: 1.4),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: warmCream,
      // New screens slide in and fade over the old one on every platform.
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
          TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
          TargetPlatform.windows: FadeForwardsPageTransitionsBuilder(),
          TargetPlatform.linux: FadeForwardsPageTransitionsBuilder(),
          TargetPlatform.macOS: CupertinoPageTransitionsBuilder(),
        },
      ),
      fontFamily: 'Segoe UI',
      fontFamilyFallback: const <String>[
        'Helvetica Neue',
        'Arial',
        'sans-serif',
      ],
      appBarTheme: const AppBarTheme(
        backgroundColor: warmCream,
        foregroundColor: ink,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          fontFamily: 'Georgia',
          fontFamilyFallback: serifFallback,
          fontSize: 20,
          fontWeight: FontWeight.w600,
          color: ink,
        ),
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusCard),
          side: const BorderSide(color: lightBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        labelStyle: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: ink,
        ),
        hintStyle: const TextStyle(fontSize: 14, color: muted),
        errorStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w500,
          color: chilliRed,
        ),
        border: inputBorder,
        enabledBorder: inputBorder,
        focusedBorder: focusedBorder,
        errorBorder: errorBorder,
        focusedErrorBorder: errorBorder,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 14,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: terracotta,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(50),
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusControl),
          ),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: terracotta,
          foregroundColor: Colors.white,
          elevation: 0,
          minimumSize: const Size.fromHeight(50),
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusControl),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          backgroundColor: Colors.white,
          foregroundColor: ink,
          side: const BorderSide(color: lightBorder),
          minimumSize: const Size.fromHeight(50),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusControl),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: terracotta,
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: Colors.white,
        selectedColor: sage,
        side: const BorderSide(color: lightBorder),
        // Without a colour, chips fall back to white text on their white fill.
        labelStyle: const TextStyle(
          color: ink,
          fontSize: 13,
          fontWeight: FontWeight.w600,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: terracotta,
        linearTrackColor: sage,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: warmCream,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: ink,
        contentTextStyle: const TextStyle(color: Colors.white, fontSize: 14),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusControl),
        ),
      ),
      textTheme: TextTheme(
        displayLarge: displayStyle(34),
        headlineLarge: displayStyle(28),
        headlineMedium: displayStyle(24),
        titleLarge: displayStyle(20),
        titleMedium: const TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w600,
          color: ink,
        ),
        bodyLarge: const TextStyle(fontSize: 16, height: 1.45, color: ink),
        bodyMedium: const TextStyle(fontSize: 14, height: 1.45, color: ink),
        bodySmall: const TextStyle(fontSize: 12, height: 1.4, color: muted),
        labelLarge: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: ink,
        ),
        labelSmall: const TextStyle(fontSize: 11, color: muted),
      ),
      dividerColor: lightBorder,
      iconTheme: const IconThemeData(color: ink),
    );
  }

  static ThemeData dark() => light();
}
