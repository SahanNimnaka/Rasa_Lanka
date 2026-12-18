import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'api_images.dart';

/// Opens an API-provided external link (e.g. a cooking video) in a browser.
///
/// Shows an inline message instead of failing silently when the link is
/// malformed or no browser is available.
Future<void> openExternalLink(BuildContext context, String value) async {
  Uri? uri = Uri.tryParse(value);
  if (uri == null || !uri.hasScheme) {
    final resolved = resolveApiImageUrl(value) ?? value;
    uri = Uri.tryParse(resolved);
  }
  if (uri == null || (uri.scheme != 'http' && uri.scheme != 'https')) {
    _show(context, 'This link cannot be opened.');
    return;
  }
  try {
    final launched = await launchUrl(
      uri,
      mode: LaunchMode.externalApplication,
    );
    if (!launched && context.mounted) {
      _show(context, 'Could not open this link.');
    }
  } catch (_) {
    if (context.mounted) _show(context, 'Could not open this link.');
  }
}

void _show(BuildContext context, String message) {
  ScaffoldMessenger.of(
    context,
  ).showSnackBar(SnackBar(content: Text(message)));
}
