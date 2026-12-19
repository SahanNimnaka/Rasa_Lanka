import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/errors.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../services/user_recipes_service.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _clearing = false;

  Future<void> _clearHistory() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Clear viewing history?'),
        content: const Text('This removes all recently viewed recipes.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Clear'),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true) return;
    setState(() => _clearing = true);
    try {
      await ref.read(userRecipesServiceProvider).clearHistory();
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Viewing history cleared.')));
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            error is ApiException
                ? error.displayMessage
                : 'Could not clear viewing history.',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _clearing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const BackAppBar('Settings'),
      body: ListView(
        children: [
          const ListTile(
            title: Text('Appearance'),
            subtitle: Text('Light theme'),
            leading: Icon(Icons.palette_outlined, color: AppTheme.forestGreen),
          ),
          const Divider(height: 1),
          ListTile(
            leading: const Icon(
              Icons.lock_outline,
              color: AppTheme.forestGreen,
            ),
            title: const Text('Reset password'),
            subtitle: const Text('Send a reset link to your email'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => context.push('/forgot-password'),
          ),
          const Divider(height: 1),
          ListTile(
            leading: _clearing
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(
                    Icons.delete_sweep_outlined,
                    color: AppTheme.chilliRed,
                  ),
            title: const Text('Clear viewing history'),
            onTap: _clearing ? null : _clearHistory,
          ),
          const Divider(height: 1),
          ListTile(
            leading: const Icon(
              Icons.info_outline,
              color: AppTheme.forestGreen,
            ),
            title: const Text('About RasaLanka'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => context.push('/about'),
          ),
          const Padding(
            padding: EdgeInsets.all(24),
            child: Center(
              child: Text(
                'RasaLanka mobile · v1.0',
                style: TextStyle(color: AppTheme.muted, fontSize: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
