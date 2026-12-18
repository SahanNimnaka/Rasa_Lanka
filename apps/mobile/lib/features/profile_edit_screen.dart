import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/errors.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../services/auth_provider.dart';

class ProfileEditScreen extends ConsumerStatefulWidget {
  const ProfileEditScreen({super.key});

  @override
  ConsumerState<ProfileEditScreen> createState() => _ProfileEditScreenState();
}

class _ProfileEditScreenState extends ConsumerState<ProfileEditScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  bool _isSaving = false;
  bool _isLoading = true;
  bool _dirty = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _populateFromAuth();
    _loadProfile();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    super.dispose();
  }

  void _populateFromAuth() {
    final user = ref.read(authProvider).user;
    if (user != null) {
      _nameController.text = user.name;
      _emailController.text = user.email;
    }
  }

  Future<void> _loadProfile() async {
    try {
      final user = await ref.read(authServiceProvider).getProfile();
      if (!mounted) return;
      if (!_dirty) {
        _nameController.text = user.name;
        _emailController.text = user.email;
      }
      ref.read(authProvider).updateUser(user);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _markDirty() {
    if (!_dirty && mounted) setState(() => _dirty = true);
  }

  Future<bool> _confirmDiscard() async {
    if (!_dirty) return true;
    final discard = await showConfirmDialog(
      context,
      title: 'Discard changes?',
      message: 'You have unsaved changes. Leave without saving?',
      confirmLabel: 'Discard',
      destructive: true,
    );
    return discard;
  }

  Future<void> _popAfterRebuild() async {
    await WidgetsBinding.instance.endOfFrame;
    if (!mounted) return;
    if (context.canPop()) context.pop();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final messenger = ScaffoldMessenger.of(context);
    setState(() {
      _isSaving = true;
      _errorMessage = null;
    });
    try {
      final updated = await ref
          .read(authServiceProvider)
          .updateProfile(
            name: _nameController.text.trim(),
            email: _emailController.text.trim(),
          );
      ref.read(authProvider).updateUser(updated);
      messenger.showSnackBar(const SnackBar(content: Text('Profile updated.')));
      if (!mounted) return;
      setState(() => _dirty = false);
      await _popAfterRebuild();
    } catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = friendlyError(error));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !_dirty,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        final discard = await showConfirmDialog(
          context,
          title: 'Discard changes?',
          message: 'You have unsaved changes. Leave without saving?',
          confirmLabel: 'Discard',
          destructive: true,
        );
        if (!discard || !mounted) return;
        setState(() => _dirty = false);
        await _popAfterRebuild();
      },
      child: Scaffold(
        appBar: BackAppBar(
          'Edit Profile',
          actions: [
            if (_dirty)
              TextButton(
                onPressed: _isSaving
                    ? null
                    : () async {
                        final discard = await _confirmDiscard();
                        if (!discard || !mounted) return;
                        setState(() => _dirty = false);
                        await _popAfterRebuild();
                      },
                child: const Text('Cancel'),
              ),
          ],
        ),
        body: SafeArea(
          child: _isLoading
              ? const LoadingView(message: 'Loading profile…')
              : SingleChildScrollView(
                  keyboardDismissBehavior:
                      ScrollViewKeyboardDismissBehavior.onDrag,
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
                  child: Form(
                    key: _formKey,
                    onChanged: _markDirty,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text('Edit Profile', style: AppTheme.displayStyle(26)),
                        const SizedBox(height: 8),
                        const Text(
                          'Update the name and email address on your RasaLanka account.',
                          style: TextStyle(color: AppTheme.muted, height: 1.5),
                        ),
                        const SizedBox(height: 24),
                        if (_errorMessage != null) ...[
                          ErrorBanner(message: _errorMessage!),
                          const SizedBox(height: 16),
                        ],
                        TextFormField(
                          controller: _nameController,
                          textInputAction: TextInputAction.next,
                          decoration: const InputDecoration(
                            labelText: 'Name',
                            hintText: 'Enter your name',
                            prefixIcon: Icon(Icons.person_outline),
                          ),
                          validator: (value) =>
                              (value == null || value.trim().length < 2)
                              ? 'Name must be at least 2 characters.'
                              : null,
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          textInputAction: TextInputAction.done,
                          decoration: const InputDecoration(
                            labelText: 'Email',
                            hintText: 'Enter your email',
                            prefixIcon: Icon(Icons.mail_outline),
                          ),
                          validator: emailValidationError,
                        ),
                        const SizedBox(height: 24),
                        RLButton(
                          _isSaving ? 'Saving…' : 'Save changes',
                          loading: _isSaving,
                          onPressed: _save,
                        ),
                      ],
                    ),
                  ),
                ),
        ),
      ),
    );
  }
}
