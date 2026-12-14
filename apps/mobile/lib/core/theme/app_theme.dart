import 'package:flutter/material.dart';

abstract class AppTheme {
  static const Color terracotta = Color(0xFFB9442B);
  static const Color forestGreen = Color(0xFF315B48);
  static const Color warmCream = Color(0xFFFBF7EF);
  static const Color ink = Color(0xFF30332D);
  static const Color muted = Color(0xFF85847B);
  static const Color chilliRed = Color(0xFFA83B2A);
  static const Color lightBorder = Color(0xFFEAE5DA);
  static const Color sage = Color(0xFFE5EBDD);

  static const double radiusCard = 12.0;
  static const double radiusControl = 8.0;
  static const double radiusSheet = 20.0;

  static ThemeData light() {
    return ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: terracotta,
        brightness: Brightness.light,
      ),
      scaffoldBackgroundColor: warmCream,
      fontFamily: 'Segoe UI, Helvetica Neue, Arial, ui-sans-serif, system-ui',
      textTheme: const TextTheme(
        displayLarge: TextStyle(fontSize: 28, fontWeight: FontWeight.bold),
        headlineMedium: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
        titleLarge: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        bodyLarge: TextStyle(fontSize: 16),
        bodyMedium: TextStyle(fontSize: 14),
        labelLarge: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
      ),
    );
  }

  static ThemeData dark() {
    return ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: terracotta,
        brightness: Brightness.dark,
      ),
      scaffoldBackgroundColor: ink,
      fontFamily: 'Segoe UI, Helvetica Neue, Arial, ui-sans-serif, system-ui',
      textTheme: const TextTheme(
        displayLarge: TextStyle(fontSize: 28, fontWeight: FontWeight.bold),
        headlineMedium: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
        titleLarge: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
        bodyLarge: TextStyle(fontSize: 16),
        bodyMedium: TextStyle(fontSize: 14),
        labelLarge: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
      ),
    );
  }
}
