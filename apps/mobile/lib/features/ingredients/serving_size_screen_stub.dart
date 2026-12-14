import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';

/// Placeholder for the serving-size screen (implemented in Phase 4).
class ServingSizeScreenStub extends StatelessWidget {
  const ServingSizeScreenStub({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Serving Size'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
      ),
      body: const Center(
        child: Text('Serving size screen — coming in Phase 4.'),
      ),
    );
  }
}
