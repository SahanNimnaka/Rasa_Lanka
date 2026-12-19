import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';

/// Local-only cooking preferences (mirrors the customer web preferences page).
class PreferencesScreen extends StatefulWidget {
  const PreferencesScreen({super.key});

  @override
  State<PreferencesScreen> createState() => _PreferencesScreenState();
}

class _PreferencesScreenState extends State<PreferencesScreen> {
  static const _key = 'rasa_lanka_mobile_preferences';
  static const _storage = FlutterSecureStorage();

  final Set<String> _dietary = <String>{};
  final Set<String> _cuisines = <String>{};
  String _spice = 'Medium';

  static const _dietaryOptions = [
    'Vegetarian',
    'Vegan',
    'Gluten-free',
    'Dairy-free',
  ];
  static const _cuisineOptions = ['Sri Lankan', 'Indian', 'Chinese', 'Western'];
  static const _spiceLevels = ['Mild', 'Medium', 'Hot'];

  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final raw = await _storage.read(key: _key);
      if (raw != null) {
        final decoded = jsonDecode(raw) as Map<String, dynamic>;
        final diets = decoded['dietary'];
        final cuisines = decoded['cuisines'];
        if (diets is List) {
          _dietary.addAll(diets.whereType<String>());
        }
        if (cuisines is List) {
          _cuisines.addAll(cuisines.whereType<String>());
        }
        final spice = decoded['spice']?.toString();
        if (spice != null && _spiceLevels.contains(spice)) _spice = spice;
      }
    } catch (_) {
      // Corrupt local preferences simply fall back to defaults.
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _save() async {
    await _storage.write(
      key: _key,
      value: jsonEncode({
        'dietary': _dietary.toList(),
        'cuisines': _cuisines.toList(),
        'spice': _spice,
      }),
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Preferences saved on this device.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const BackAppBar('Cooking Preferences'),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                const Text(
                  'Dietary needs',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppTheme.ink,
                  ),
                ),
                ..._dietaryOptions.map(
                  (option) => CheckboxListTile(
                    value: _dietary.contains(option),
                    onChanged: (checked) => setState(() {
                      if (checked == true) {
                        _dietary.add(option);
                      } else {
                        _dietary.remove(option);
                      }
                    }),
                    title: Text(option),
                    controlAffinity: ListTileControlAffinity.leading,
                  ),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Preferred spice level',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppTheme.ink,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: _spiceLevels
                      .map(
                        (level) => ChoiceChip(
                          label: Text(level),
                          selected: _spice == level,
                          onSelected: (_) => setState(() => _spice = level),
                          selectedColor: AppTheme.sage,
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 20),
                const Text(
                  'Favourite cuisines',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppTheme.ink,
                  ),
                ),
                ..._cuisineOptions.map(
                  (option) => CheckboxListTile(
                    value: _cuisines.contains(option),
                    onChanged: (checked) => setState(() {
                      if (checked == true) {
                        _cuisines.add(option);
                      } else {
                        _cuisines.remove(option);
                      }
                    }),
                    title: Text(option),
                    controlAffinity: ListTileControlAffinity.leading,
                  ),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: _save,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.terracotta,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(48),
                  ),
                  child: const Text('Save preferences'),
                ),
              ],
            ),
    );
  }
}
