import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/errors.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../features/ingredients/ingredient_flow_provider.dart';
import '../features/main_navigation.dart';
import '../models/user.dart';
import '../services/auth_provider.dart';
import '../services/auth_service.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  User? _user;
  bool _isLoading = true;
  bool _isBusy = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _user = ref.read(authProvider).user;
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final user = await ref.read(authServiceProvider).getProfile();
      if (!mounted) return;
      ref.read(authProvider).updateUser(user);
      setState(() {
        _user = user;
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

  Future<void> _sendResetLink() async {
    final email = _user?.email;
    if (email == null || email.isEmpty) return;
    setState(() => _isBusy = true);
    try {
      await AuthService().requestPasswordReset(email);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Password reset link sent. Check your inbox.'),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(friendlyError(error))));
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  Future<void> _logout() async {
    final confirmed = await showConfirmDialog(
      context,
      title: 'Sign out',
      message: 'Sign out of RasaLanka on this device?',
      confirmLabel: 'Sign out',
      destructive: true,
    );
    if (!confirmed || !mounted) return;
    setState(() => _isBusy = true);
    try {
      await ref.read(authProvider).logout();
      ref.read(ingredientFlowProvider.notifier).clearFlow();
      if (!mounted) return;
      context.go('/login');
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  String? get _memberSince {
    final created = _user?.createdAt;
    if (created == null) return null;
    final parsed = DateTime.tryParse(created);
    if (parsed == null) return null;
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    return '${months[parsed.month - 1]} ${parsed.year}';
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user ?? _user;
    return Scaffold(
      appBar: const BackAppBar('Profile'),
      body: SafeArea(
        child: _isLoading && user == null
            ? const LoadingView(message: 'Loading profile…')
            : _errorMessage != null && user == null
            ? FullErrorState(message: _errorMessage!, onRetry: _load)
            : RefreshIndicator(
                onRefresh: _load,
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
                  children: [
                    if (_errorMessage != null) ...[
                      ErrorBanner(message: _errorMessage!, onRetry: _load),
                      const SizedBox(height: 16),
                    ],
                    Container(
                      padding: const EdgeInsets.all(22),
                      decoration: BoxDecoration(
                        color: AppTheme.forestGreen,
                        borderRadius: BorderRadius.circular(24),
                      ),
                      child: Column(
                        children: [
                          CircleAvatar(
                            radius: 36,
                            backgroundColor: AppTheme.sage,
                            child: Text(
                              user?.initials ?? 'R',
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                                color: AppTheme.forestGreen,
                              ),
                            ),
                          ),
                          const SizedBox(height: 14),
                          Text(
                            user?.name ?? 'RasaLanka customer',
                            textAlign: TextAlign.center,
                            style: AppTheme.displayStyle(
                              24,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            user?.email ?? '',
                            style: const TextStyle(color: Color(0xFFDCE8DA)),
                          ),
                          if (_memberSince != null) ...[
                            const SizedBox(height: 6),
                            Text(
                              'Member since $_memberSince',
                              style: const TextStyle(
                                color: Color(0xFFDCE8DA),
                                fontSize: 13,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text('Account details', style: AppTheme.displayStyle(20)),
                    const SizedBox(height: 12),
                    Card(
                      child: Column(
                        children: [
                          _detailRow('Name', user?.name ?? '—'),
                          const Divider(height: 1, indent: 18, endIndent: 18),
                          _detailRow('Email', user?.email ?? '—'),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    FilledButton.icon(
                      onPressed: _isBusy
                          ? null
                          : () async {
                              await context.push('/profile/edit');
                              if (mounted) _load();
                            },
                      icon: const Icon(Icons.edit_outlined),
                      label: const Text('Edit profile'),
                    ),
                    const SizedBox(height: 24),
                    Text('My kitchen', style: AppTheme.displayStyle(20)),
                    const SizedBox(height: 12),
                    _linkCard(const [
                      (
                        Icons.kitchen_outlined,
                        'My pantry',
                        'Ingredients you usually have at home',
                        '/pantry',
                      ),
                      (
                        Icons.history,
                        'Recently viewed',
                        'Recipes you opened',
                        '/history',
                      ),
                      (
                        Icons.tune,
                        'Cooking preferences',
                        'Diet and spice level',
                        '/preferences',
                      ),
                    ]),
                    const SizedBox(height: 24),
                    Text('App', style: AppTheme.displayStyle(20)),
                    const SizedBox(height: 12),
                    _linkCard(const [
                      (
                        Icons.settings_outlined,
                        'Settings',
                        'Password and history',
                        '/settings',
                      ),
                      (
                        Icons.info_outline,
                        'About',
                        'RasaLanka and photo credits',
                        '/about',
                      ),
                    ]),
                    const SizedBox(height: 24),
                    Text('Security', style: AppTheme.displayStyle(20)),
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Forgot your password? We can email you a reset link.',
                              style: TextStyle(height: 1.45),
                            ),
                            const SizedBox(height: 12),
                            OutlinedButton.icon(
                              onPressed: _isBusy ? null : _sendResetLink,
                              icon: const Icon(Icons.email_outlined),
                              label: Text(
                                _isBusy
                                    ? 'Sending…'
                                    : 'Email me a password reset link',
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 28),
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppTheme.chilliRed,
                        side: const BorderSide(color: AppTheme.chilliRed),
                      ),
                      onPressed: _isBusy ? null : _logout,
                      icon: const Icon(Icons.logout),
                      label: const Text('Sign out'),
                    ),
                  ],
                ),
              ),
      ),
      bottomNavigationBar: const MainNavigation(currentIndex: 3),
    );
  }

  Widget _linkCard(List<(IconData, String, String, String)> links) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          for (final (icon, title, subtitle, path) in links)
            ListTile(
              leading: Icon(icon, color: AppTheme.forestGreen),
              title: Text(title),
              subtitle: Text(subtitle),
              trailing: const Icon(Icons.chevron_right, color: AppTheme.muted),
              onTap: _isBusy ? null : () => context.push(path),
            ),
        ],
      ),
    );
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 90,
            child: Text(
              label.toUpperCase(),
              style: const TextStyle(
                color: AppTheme.muted,
                fontSize: 11,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.8,
              ),
            ),
          ),
          Expanded(child: Text(value, style: const TextStyle(fontSize: 15))),
        ],
      ),
    );
  }
}
