import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import 'image_assets.dart';
import 'theme/app_theme.dart';

void popOrGoHome(BuildContext context) {
  if (context.canPop()) {
    context.pop();
  } else {
    context.go('/home');
  }
}

Future<void> openExternalUrl(BuildContext context, String? url) async {
  final trimmed = url?.trim();
  if (trimmed == null || trimmed.isEmpty) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('This link is not available.')),
    );
    return;
  }
  final uri = Uri.tryParse(trimmed);
  if (uri == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('This link is not available.')),
    );
    return;
  }
  final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
  if (!opened && context.mounted) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(const SnackBar(content: Text('Could not open this link.')));
  }
}

String? emailValidationError(String? value) {
  final text = (value ?? '').trim();
  if (text.isEmpty) return 'Email is required.';
  if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(text)) {
    return 'Enter a valid email address.';
  }
  return null;
}

String? passwordValidationError(String? value) {
  final text = value ?? '';
  if (text.isEmpty) return 'Password is required.';
  if (text.length < 8) return 'Password must be at least 8 characters.';
  if (!RegExp(r'[A-Za-z]').hasMatch(text) || !RegExp(r'\d').hasMatch(text)) {
    return 'Password must include letters and numbers.';
  }
  return null;
}

class BackAppBar extends StatelessWidget implements PreferredSizeWidget {
  final String title;
  final List<Widget>? actions;
  final bool showBack;

  const BackAppBar(this.title, {super.key, this.actions, this.showBack = true});

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      title: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
      automaticallyImplyLeading: false,
      leading: showBack
          ? IconButton(
              icon: const Icon(Icons.arrow_back),
              tooltip: 'Back',
              onPressed: () => popOrGoHome(context),
            )
          : null,
      actions: actions,
    );
  }
}

class BrandLogo extends StatelessWidget {
  final double size;
  final bool showWordmark;
  final Color? wordmarkColor;

  const BrandLogo({
    super.key,
    this.size = 44,
    this.showWordmark = true,
    this.wordmarkColor,
  });

  @override
  Widget build(BuildContext context) {
    final row = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Image.asset(
          kLogoAsset,
          width: size,
          height: size,
          fit: BoxFit.contain,
          errorBuilder: (_, _, _) => Container(
            width: size,
            height: size,
            decoration: const BoxDecoration(
              color: AppTheme.forestGreen,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.restaurant, color: Colors.white),
          ),
        ),
        if (showWordmark) ...[
          const SizedBox(width: 10),
          RichText(
            text: TextSpan(
              style: AppTheme.displayStyle(
                size * 0.52,
                color: wordmarkColor ?? AppTheme.logoBrown,
              ).copyWith(fontWeight: FontWeight.w700),
              children: [
                const TextSpan(text: 'Rasa'),
                TextSpan(
                  text: 'Lanka',
                  style: TextStyle(color: AppTheme.logoGold),
                ),
              ],
            ),
          ),
        ],
      ],
    );
    return row;
  }
}

class RLButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool loading;
  final IconData? icon;
  final bool filled;

  const RLButton(
    this.label, {
    super.key,
    required this.onPressed,
    this.loading = false,
    this.icon,
    this.filled = true,
  });

  @override
  Widget build(BuildContext context) {
    final child = loading
        ? const SizedBox(
            width: 22,
            height: 22,
            child: CircularProgressIndicator(strokeWidth: 2.4),
          )
        : Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 20),
                const SizedBox(width: 8),
              ],
              Flexible(child: Text(label, overflow: TextOverflow.ellipsis)),
            ],
          );
    if (filled) {
      return FilledButton(onPressed: loading ? null : onPressed, child: child);
    }
    return OutlinedButton(onPressed: loading ? null : onPressed, child: child);
  }
}

class ErrorBanner extends StatelessWidget {
  final String message;
  final VoidCallback? onRetry;

  const ErrorBanner({super.key, required this.message, this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.chilliRed.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(AppTheme.radiusControl),
        border: Border.all(color: AppTheme.chilliRed.withValues(alpha: 0.35)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.error_outline, color: AppTheme.chilliRed, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: AppTheme.chilliRed,
                fontSize: 13,
                height: 1.4,
              ),
            ),
          ),
          if (onRetry != null)
            TextButton(onPressed: onRetry, child: const Text('Retry')),
        ],
      ),
    );
  }
}

class FullErrorState extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const FullErrorState({
    super.key,
    required this.message,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.cloud_off_outlined,
              size: 56,
              color: AppTheme.chilliRed,
            ),
            const SizedBox(height: 16),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 15,
                color: AppTheme.ink,
                height: 1.45,
              ),
            ),
            const SizedBox(height: 16),
            FilledButton(onPressed: onRetry, child: const Text('Try again')),
          ],
        ),
      ),
    );
  }
}

class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: const BoxDecoration(
                color: AppTheme.sage,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 34, color: AppTheme.forestGreen),
            ),
            const SizedBox(height: 16),
            Text(
              title,
              textAlign: TextAlign.center,
              style: AppTheme.displayStyle(20),
            ),
            if (message != null) ...[
              const SizedBox(height: 8),
              Text(
                message!,
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppTheme.muted, height: 1.45),
              ),
            ],
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 16),
              FilledButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}

class LoadingView extends StatelessWidget {
  final String? message;

  const LoadingView({super.key, this.message});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const CircularProgressIndicator(),
          if (message != null) ...[
            const SizedBox(height: 14),
            Text(message!, style: const TextStyle(color: AppTheme.muted)),
          ],
        ],
      ),
    );
  }
}

class Eyebrow extends StatelessWidget {
  final String text;
  final Color color;

  const Eyebrow(this.text, {super.key, this.color = AppTheme.terracotta});

  @override
  Widget build(BuildContext context) {
    return Text(text.toUpperCase(), style: thatStyle(color));
  }

  TextStyle thatStyle(Color value) {
    return TextStyle(
      color: value,
      fontSize: 11,
      fontWeight: FontWeight.w700,
      letterSpacing: 1.6,
    );
  }
}

class SectionHeading extends StatelessWidget {
  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  const SectionHeading(
    this.title, {
    super.key,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Text(title, style: AppTheme.displayStyle(20))),
        if (actionLabel != null)
          TextButton(onPressed: onAction, child: Text(actionLabel!)),
      ],
    );
  }
}

Widget imagePlaceholder({
  double? width,
  double? height,
  IconData icon = Icons.restaurant,
}) {
  return Container(
    width: width,
    height: height,
    decoration: const BoxDecoration(
      gradient: LinearGradient(
        colors: [AppTheme.sage, Color(0xFFEEF0E4), Color(0xFFF4E6D4)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
    ),
    child: Center(
      child: Icon(
        icon,
        color: AppTheme.forestGreen.withValues(alpha: 0.55),
        size: 34,
      ),
    ),
  );
}

class RecipeImage extends StatelessWidget {
  final String? imageUrl;
  final String? name;
  final double? height;
  final double? width;
  final BorderRadius? borderRadius;

  const RecipeImage({
    super.key,
    this.imageUrl,
    this.name,
    this.height,
    this.width,
    this.borderRadius,
  });

  bool get isFallback {
    final url = imageUrl?.trim();
    return url == null || url.isEmpty;
  }

  @override
  Widget build(BuildContext context) {
    final radius = borderRadius ?? BorderRadius.zero;
    Widget clipped(Widget child) =>
        ClipRRect(borderRadius: radius, child: child);
    final url = imageUrl?.trim();
    if (url != null && url.isNotEmpty) {
      return clipped(
        CachedNetworkImage(
          imageUrl: url,
          width: width ?? double.infinity,
          height: height,
          fit: BoxFit.cover,
          placeholder: (_, _) => imagePlaceholder(width: width, height: height),
          errorWidget: (_, _, _) => _assetFallback(radius),
        ),
      );
    }
    return _assetFallback(radius);
  }

  Widget _assetFallback(BorderRadius radius) {
    final asset = recipeImageAssetForName(name);
    if (asset == null) {
      return ClipRRect(
        borderRadius: radius,
        child: imagePlaceholder(width: width, height: height),
      );
    }
    return ClipRRect(
      borderRadius: radius,
      child: Image.asset(
        asset,
        width: width ?? double.infinity,
        height: height,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) =>
            imagePlaceholder(width: width, height: height),
      ),
    );
  }
}

class IngredientThumb extends StatelessWidget {
  final String name;
  final String? imageUrl;
  final double size;

  const IngredientThumb({
    super.key,
    required this.name,
    this.imageUrl,
    this.size = 44,
  });

  @override
  Widget build(BuildContext context) {
    final url = imageUrl?.trim();
    final border = BorderRadius.circular(size * 0.28);
    if (url != null && url.isNotEmpty) {
      return ClipRRect(
        borderRadius: border,
        child: CachedNetworkImage(
          imageUrl: url,
          width: size,
          height: size,
          fit: BoxFit.cover,
          placeholder: (_, _) => imagePlaceholder(
            width: size,
            height: size,
            icon: Icons.eco_outlined,
          ),
          errorWidget: (_, _, _) => _asset(border),
        ),
      );
    }
    return _asset(border);
  }

  Widget _asset(BorderRadius border) {
    final asset = ingredientImageAsset(<String?>[name]);
    if (asset == null) {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(color: AppTheme.sage, borderRadius: border),
        child: const Icon(Icons.eco_outlined, color: AppTheme.forestGreen),
      );
    }
    return ClipRRect(
      borderRadius: border,
      child: Image.asset(
        asset,
        width: size,
        height: size,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => Container(
          width: size,
          height: size,
          decoration: BoxDecoration(color: AppTheme.sage, borderRadius: border),
          child: const Icon(Icons.eco_outlined, color: AppTheme.forestGreen),
        ),
      ),
    );
  }
}

class PasswordField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String hint;
  final bool obscured;
  final VoidCallback onToggle;
  final String? Function(String?)? validator;
  final TextInputAction? textInputAction;

  const PasswordField({
    super.key,
    required this.controller,
    required this.label,
    required this.hint,
    required this.obscured,
    required this.onToggle,
    this.validator,
    this.textInputAction,
  });

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: controller,
      obscureText: obscured,
      textInputAction: textInputAction,
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        prefixIcon: const Icon(Icons.lock_outline),
        suffixIcon: IconButton(
          icon: Icon(
            obscured
                ? Icons.visibility_outlined
                : Icons.visibility_off_outlined,
          ),
          tooltip: obscured ? 'Show password' : 'Hide password',
          onPressed: onToggle,
        ),
      ),
      validator: validator,
    );
  }
}

Future<bool> showConfirmDialog(
  BuildContext context, {
  required String title,
  required String message,
  required String confirmLabel,
  bool destructive = false,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (dialogContext) => AlertDialog(
      title: Text(title),
      content: Text(message),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(dialogContext, false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          style: destructive
              ? FilledButton.styleFrom(backgroundColor: AppTheme.chilliRed)
              : null,
          onPressed: () => Navigator.pop(dialogContext, true),
          child: Text(confirmLabel),
        ),
      ],
    ),
  );
  return result ?? false;
}
