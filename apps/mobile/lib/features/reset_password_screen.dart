import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../core/errors.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../services/auth_service.dart';

class ResetPasswordScreen extends StatefulWidget {
  final String? initialEmail;
  final String? initialToken;

  const ResetPasswordScreen({super.key, this.initialEmail, this.initialToken});

  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _tokenController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _isSubmitting = false;
  bool _passwordObscured = true;
  bool _confirmObscured = true;
  bool _done = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _emailController.text = widget.initialEmail ?? '';
    _tokenController.text = widget.initialToken ?? '';
  }

  @override
  void dispose() {
    _emailController.dispose();
    _tokenController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });
    try {
      await AuthService().resetPassword(
        email: _emailController.text.trim(),
        token: _tokenController.text.trim(),
        password: _passwordController.text,
        passwordConfirmation: _confirmController.text,
      );
      if (!mounted) return;
      setState(() => _done = true);
    } catch (error) {
      if (!mounted) return;
      final message = friendlyError(error);
      setState(
        () => _errorMessage =
            message.contains('invalid') ||
                message.contains('Invalid') ||
                message.contains('expired') ||
                message.contains('unauthenticated')
            ? 'This reset link is invalid or has expired. Request a new reset link and try again.'
            : message,
      );
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const BackAppBar('Reset Password'),
      body: SafeArea(
        child: SingleChildScrollView(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(child: BrandLogo(size: 64, showWordmark: false)),
                const SizedBox(height: 20),
                Text(
                  'Choose a New Password',
                  textAlign: TextAlign.center,
                  style: AppTheme.displayStyle(30),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Paste the reset code from your email (or open the reset link from your email), then choose a new password with at least 8 characters, including letters and numbers.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: AppTheme.muted,
                    fontSize: 15,
                    height: 1.5,
                  ),
                ),
                const SizedBox(height: 28),
                if (_done) ...[
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.sage.withValues(alpha: 0.65),
                      borderRadius: BorderRadius.circular(
                        AppTheme.radiusControl,
                      ),
                      border: Border.all(
                        color: AppTheme.forestGreen.withValues(alpha: 0.25),
                      ),
                    ),
                    child: const Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(
                          Icons.check_circle_outline,
                          color: AppTheme.forestGreen,
                        ),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Password reset successfully. Log in with your new password.',
                            style: TextStyle(height: 1.45),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  FilledButton(
                    onPressed: () => context.go('/login'),
                    child: const Text('Back to login'),
                  ),
                  const SizedBox(height: 20),
                ],
                if (_errorMessage != null) ...[
                  ErrorBanner(message: _errorMessage!),
                  const SizedBox(height: 16),
                ],
                TextFormField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  autofillHints: const [AutofillHints.email],
                  decoration: const InputDecoration(
                    labelText: 'Email',
                    hintText: 'Enter your email',
                    prefixIcon: Icon(Icons.mail_outline),
                  ),
                  validator: emailValidationError,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _tokenController,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(
                    labelText: 'Reset Code',
                    hintText: 'Paste the code from your reset email',
                    prefixIcon: Icon(Icons.key_outlined),
                  ),
                  validator: (value) => (value == null || value.trim().isEmpty)
                      ? 'Reset code is required.'
                      : null,
                ),
                const SizedBox(height: 16),
                PasswordField(
                  controller: _passwordController,
                  label: 'New Password',
                  hint: 'Create a new password',
                  obscured: _passwordObscured,
                  onToggle: () =>
                      setState(() => _passwordObscured = !_passwordObscured),
                  textInputAction: TextInputAction.next,
                  validator: passwordValidationError,
                ),
                const SizedBox(height: 16),
                PasswordField(
                  controller: _confirmController,
                  label: 'Confirm New Password',
                  hint: 'Re-enter your new password',
                  obscured: _confirmObscured,
                  onToggle: () =>
                      setState(() => _confirmObscured = !_confirmObscured),
                  textInputAction: TextInputAction.done,
                  validator: (value) => value != _passwordController.text
                      ? 'Passwords do not match.'
                      : null,
                ),
                const SizedBox(height: 24),
                RLButton(
                  _isSubmitting ? 'Saving…' : 'Reset password',
                  loading: _isSubmitting,
                  onPressed: _submit,
                ),
                const SizedBox(height: 12),
                TextButton(
                  onPressed: _isSubmitting
                      ? null
                      : () => context.push('/forgot-password'),
                  child: const Text('Request a new link'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
