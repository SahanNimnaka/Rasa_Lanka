import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';
import 'api_images.dart';

/// Displays a recipe/remote image with loading + error placeholder.
/// Accepts either a network URL (http/https or /api/...) or an asset path.
class RecipeImage extends StatelessWidget {
  const RecipeImage({
    super.key,
    required this.source,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.borderRadius,
    this.placeholderIcon = Icons.restaurant,
  });

  final String? source;
  final double? width;
  final double? height;
  final BoxFit fit;
  final BorderRadius? borderRadius;
  final IconData placeholderIcon;

  @override
  Widget build(BuildContext context) {
    final resolved = resolveApiImageUrl(source);
    Widget image;
    if (resolved == null) {
      image = _placeholder();
    } else if (isNetworkImage(resolved)) {
      image = CachedNetworkImage(
        imageUrl: resolved,
        width: width,
        height: height,
        fit: fit,
        placeholder: (_, _) => _loading(),
        errorWidget: (_, _, _) => _placeholder(),
      );
    } else {
      image = Image.asset(
        resolved,
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (_, _, _) => _placeholder(),
      );
    }

    if (borderRadius != null) {
      return ClipRRect(borderRadius: borderRadius!, child: image);
    }
    return image;
  }

  Widget _loading() {
    return Container(
      width: width,
      height: height,
      color: AppTheme.sage.withValues(alpha: 0.5),
      alignment: Alignment.center,
      child: const SizedBox(
        width: 20,
        height: 20,
        child: CircularProgressIndicator(
          strokeWidth: 2,
          color: AppTheme.forestGreen,
        ),
      ),
    );
  }

  Widget _placeholder() {
    return Container(
      width: width,
      height: height,
      color: AppTheme.sage,
      alignment: Alignment.center,
      child: Icon(placeholderIcon, size: 28, color: AppTheme.muted),
    );
  }
}
