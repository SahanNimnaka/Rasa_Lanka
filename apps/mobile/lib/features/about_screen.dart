import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('About RasaLanka'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
      ),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Image.asset('assets/brand/rasalanka-logo.png', height: 96),
          const SizedBox(height: 20),
          const Text(
            'RasaLanka',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'Georgia',
              fontSize: 26,
              fontWeight: FontWeight.bold,
              color: AppTheme.ink,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'A taste of Sri Lanka, one recipe at a time.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontStyle: FontStyle.italic,
              color: AppTheme.terracotta,
            ),
          ),
          const SizedBox(height: 24),
          const Text(
            'RasaLanka helps you discover Sri Lankan recipes, match them to '
            'the ingredients you already have, and cook with confidence. '
            'Take a photo of an ingredient to get suggestions, adjust '
            'quantities to your household, and follow step-by-step '
            'instructions.',
            style: TextStyle(fontSize: 14, height: 1.6, color: AppTheme.ink),
          ),
          const SizedBox(height: 24),
          Card(
            color: AppTheme.warmCream,
            child: const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'Photography used in this app is representative. '
                'Credits are listed alongside the bundled recipe and '
                'ingredient images.',
                style: TextStyle(fontSize: 12, color: AppTheme.muted),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
