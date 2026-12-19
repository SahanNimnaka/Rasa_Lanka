import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'theme/app_theme.dart';
import 'widgets.dart';
import '../models/recipe.dart';

/// A recipe summary card.
///
/// Used in two contexts:
/// * full-width lists (default) — the card sizes itself to its content;
/// * fixed-height grids ([compact] = true) — the image scales with the tile
///   width and text is limited to a fixed number of lines so that every card
///   in the grid has the same height. Size grid tiles with [gridItemExtent]
///   so the tile is always tall enough for the card's content.
class RecipeCard extends StatelessWidget {
  final RecipeSummary recipe;
  final VoidCallback onTap;
  final String? bannerText;
  final Color? bannerColor;
  final String? footerText;
  final bool compact;

  /// Overlaid on the photo's top-right corner, e.g. a save button.
  final Widget? imageAction;

  const RecipeCard({
    super.key,
    required this.recipe,
    required this.onTap,
    this.bannerText,
    this.bannerColor,
    this.footerText,
    this.compact = false,
    this.imageAction,
  });

  static const double _listImageHeight = 150;

  /// Width / height of the image in [compact] (grid) mode.
  static const double _gridImageAspectRatio = 1.05;

  static const EdgeInsets _contentPadding = EdgeInsets.all(14);
  static const EdgeInsets _bannerPadding = EdgeInsets.symmetric(
    horizontal: 12,
    vertical: 7,
  );
  static const double _bannerIconSize = 16;
  static const double _metaIconSize = 14;
  static const double _summaryGap = 6;
  static const double _metaGap = 8;
  static const double _footerGap = 6;
  static const int _titleMaxLines = 2;
  static const int _summaryMaxLines = 2;
  static const int _footerMaxLines = 2;

  static TextStyle get _titleStyle => AppTheme.displayStyle(17);
  static const TextStyle _summaryStyle = TextStyle(
    color: AppTheme.muted,
    fontSize: 13,
    height: 1.4,
  );
  static const TextStyle _metaStyle = TextStyle(
    fontSize: 12,
    color: AppTheme.muted,
  );
  static const TextStyle _footerStyle = TextStyle(
    fontSize: 12,
    color: AppTheme.chilliRed,
  );
  static const TextStyle _bannerBaseStyle = TextStyle(
    fontSize: 12,
    fontWeight: FontWeight.w700,
  );

  /// Height a [compact] card needs in a grid tile of [tileWidth].
  ///
  /// Text heights are measured with the ambient text style and the device's
  /// text scale factor, so the result stays correct for different screen
  /// widths and accessibility font sizes. Space is reserved for the maximum
  /// number of lines so all cards in a grid share one height.
  static double gridItemExtent(
    BuildContext context,
    double tileWidth, {
    bool hasBanner = false,
    bool hasFooter = false,
  }) {
    final base = DefaultTextStyle.of(context).style;
    final scaler = MediaQuery.textScalerOf(context);
    final direction = Directionality.of(context);

    double linesHeight(TextStyle style, int lines) {
      final painter = TextPainter(
        text: TextSpan(
          text: List.filled(lines, 'Ag').join('\n'),
          style: base.merge(style),
        ),
        textDirection: direction,
        textScaler: scaler,
        maxLines: lines,
      )..layout();
      final height = painter.height;
      painter.dispose();
      return height;
    }

    var height = tileWidth / _gridImageAspectRatio;
    if (hasBanner) {
      height +=
          _bannerPadding.vertical +
          math.max(_bannerIconSize, linesHeight(_bannerBaseStyle, 1));
    }
    height +=
        _contentPadding.vertical +
        linesHeight(_titleStyle, _titleMaxLines) +
        _summaryGap +
        linesHeight(_summaryStyle, _summaryMaxLines) +
        _metaGap +
        math.max(_metaIconSize, linesHeight(_metaStyle, 1));
    if (hasFooter) {
      height += _footerGap + linesHeight(_footerStyle, _footerMaxLines);
    }
    // Guard against sub-pixel rounding differences between measurement and
    // layout.
    return height.ceilToDouble() + 2;
  }

  @override
  Widget build(BuildContext context) {
    final metaParts = <String>[
      if (recipe.metaLabel != null) recipe.metaLabel!,
      if (recipe.timeLabel != null) recipe.timeLabel!,
    ];
    final accent = bannerColor ?? AppTheme.forestGreen;

    final photo = RecipeImage(
      imageUrl: recipe.imageUrl,
      name: recipe.name,
      height: compact ? double.infinity : _listImageHeight,
      width: double.infinity,
    );

    final image = imageAction == null
        ? photo
        : Stack(
            fit: compact ? StackFit.expand : StackFit.loose,
            children: [
              photo,
              Positioned(top: 2, right: 2, child: imageAction!),
            ],
          );

    final banner = bannerText == null
        ? null
        : Container(
            width: double.infinity,
            padding: _bannerPadding,
            color: accent.withValues(alpha: 0.12),
            child: Row(
              children: [
                Icon(
                  Icons.check_circle_outline,
                  size: _bannerIconSize,
                  color: accent,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    bannerText!,
                    style: _bannerBaseStyle.copyWith(color: accent),
                    maxLines: compact ? 1 : null,
                    overflow: compact ? TextOverflow.ellipsis : null,
                  ),
                ),
              ],
            ),
          );

    final meta = metaParts.isEmpty
        ? null
        : Row(
            children: [
              const Icon(
                Icons.access_time,
                size: _metaIconSize,
                color: AppTheme.muted,
              ),
              const SizedBox(width: 5),
              Expanded(
                child: Text(
                  metaParts.join(' · '),
                  style: _metaStyle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          );

    final details = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          recipe.name,
          style: _titleStyle,
          maxLines: _titleMaxLines,
          overflow: TextOverflow.ellipsis,
        ),
        if (recipe.summary.isNotEmpty) ...[
          const SizedBox(height: _summaryGap),
          Text(
            recipe.summary,
            style: _summaryStyle,
            maxLines: _summaryMaxLines,
            overflow: TextOverflow.ellipsis,
          ),
        ],
        // In a grid, push the meta row to the bottom so it lines up across
        // cards whose titles/summaries use fewer lines.
        if (compact) const Spacer(),
        if (meta != null) ...[const SizedBox(height: _metaGap), meta],
        if (footerText != null) ...[
          const SizedBox(height: _footerGap),
          Text(
            footerText!,
            style: _footerStyle,
            maxLines: _footerMaxLines,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ],
    );

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (compact)
              AspectRatio(aspectRatio: _gridImageAspectRatio, child: image)
            else
              image,
            ?banner,
            if (compact)
              Expanded(
                child: Padding(padding: _contentPadding, child: details),
              )
            else
              Padding(padding: _contentPadding, child: details),
          ],
        ),
      ),
    );
  }
}
