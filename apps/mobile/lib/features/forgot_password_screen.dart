import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../core/errors.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../services/auth_service.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  bool _isSubmitting = false;
  bool _sent = false;
  String? _errorMessage;

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });
    try {
      await AuthService().requestPasswordReset(_emailController.text.trim());
      if (!mounted) return;
      setState(() => _sent = true);
    } catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = friendlyError(error));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const BackAppBar('Forgot Password'),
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
                  'Forgot Password',
                  textAlign: TextAlign.center,
                  style: AppTheme.displayStyle(30),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Enter the email address for your RasaLanka account and we\'ll send you a link to choose a new password.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: AppTheme.muted,
                    fontSize: 15,
                    height: 1.5,
                  ),
                ),
                const SizedBox(height: 28),
                if (_errorMessage != null) ...[
                  ErrorBanner(message: _errorMessage!),
                  const SizedBox(height: 16),
                ],
                if (_sent) ...[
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
                          Icons.mark_email_read_outlined,
                          color: AppTheme.forestGreen,
                        ),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'If an account exists for that email address, a password reset link is on its way. Check your inbox and spam folder.',
                            style: TextStyle(height: 1.45),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  OutlinedButton(
                    onPressed: () {
                      final email = _emailController.text.trim();
                      context.push(
                        email.isEmpty
                            ? '/reset-password'
                            : '/reset-password?email=${Uri.encodeQueryComponent(email)}',
                      );
                    },
                    child: const Text(
                      'I have a reset code — choose a new password',
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                TextFormField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.done,
                  autofillHints: const [AutofillHints.email],
                  decoration: const InputDecoration(
                    labelText: 'Email',
                    hintText: 'Enter your email',
                    prefixIcon: Icon(Icons.mail_outline),
                  ),
                  validator: emailValidationError,
                ),
                const SizedBox(height: 20),
                RLButton(
                  _isSubmitting ? 'Sending link…' : 'Send reset link',
                  loading: _isSubmitting,
                  onPressed: _submit,
                ),
                const SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Text('Remembered it? '),
                    TextButton(
                      onPressed: () => popOrGoHome(context),
                      child: const Text('Back to login'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
