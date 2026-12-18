import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import 'theme/app_theme.dart';
import 'widgets.dart';
import '../models/recipe.dart';

class RecipeMediaPanel extends StatelessWidget {
  final String recipeName;
  final List<RecipeMedia> media;
  final VoidCallback? onShowInstructions;

  const RecipeMediaPanel({
    super.key,
    required this.recipeName,
    required this.media,
    this.onShowInstructions,
  });

  @override
  Widget build(BuildContext context) {
    final videos = media.where((item) => item.isVideo).toList();
    final images = media.where((item) => !item.isVideo).toList();

    if (videos.isEmpty && images.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppTheme.radiusCard),
          border: Border.all(color: AppTheme.lightBorder),
        ),
        child: Column(
          children: [
            const Icon(
              Icons.videocam_off_outlined,
              size: 40,
              color: AppTheme.muted,
            ),
            const SizedBox(height: 12),
            Text('Video not available yet', style: AppTheme.displayStyle(18)),
            const SizedBox(height: 8),
            Text(
              'Cooking videos for $recipeName are not published to the app yet. Use the written instructions.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppTheme.muted, height: 1.45),
            ),
            if (onShowInstructions != null) ...[
              const SizedBox(height: 14),
              OutlinedButton(
                onPressed: onShowInstructions,
                child: const Text('Use written instructions'),
              ),
            ],
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final video in videos) ...[
          if (video.isDirectVideoFile)
            _InlineVideoPlayer(media: video)
          else
            _ExternalVideoCard(media: video),
          const SizedBox(height: 12),
        ],
        if (images.isNotEmpty) ...[
          Text('Step-by-step images', style: AppTheme.displayStyle(18)),
          const SizedBox(height: 10),
          SizedBox(
            height: 170,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: images.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (context, index) {
                final item = images[index];
                final url = item.playUrl ?? '';
                return GestureDetector(
                  onTap: () => _showImageDialog(context, url, item.title),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                    child: CachedNetworkImage(
                      imageUrl: url,
                      width: 230,
                      height: 170,
                      fit: BoxFit.cover,
                      placeholder: (_, _) =>
                          imagePlaceholder(width: 230, height: 170),
                      errorWidget: (_, _, _) =>
                          imagePlaceholder(width: 230, height: 170),
                    ),
                  ),
                );
              },
            ),
          ),
          if (videos.isEmpty) ...[
            const SizedBox(height: 10),
            const Text(
              'Video not available yet — follow the step images and written instructions.',
              style: TextStyle(color: AppTheme.muted),
            ),
          ],
        ],
      ],
    );
  }

  void _showImageDialog(BuildContext context, String url, String? title) {
    showDialog<void>(
      context: context,
      builder: (dialogContext) => Dialog(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CachedNetworkImage(
              imageUrl: url,
              width: double.infinity,
              fit: BoxFit.contain,
              errorWidget: (_, _, _) =>
                  imagePlaceholder(width: double.infinity, height: 240),
            ),
            if (title != null && title.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                child: Text(title, textAlign: TextAlign.center),
              ),
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }
}

class _ExternalVideoCard extends StatelessWidget {
  final RecipeMedia media;

  const _ExternalVideoCard({required this.media});

  @override
  Widget build(BuildContext context) {
    final title = media.title?.trim().isNotEmpty == true
        ? media.title!
        : 'Cooking video';
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => openExternalUrl(context, media.playUrl),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: const BoxDecoration(
                  color: AppTheme.terracotta,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.play_arrow,
                  color: Colors.white,
                  size: 30,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 15,
                      ),
                    ),
                    if (media.description != null &&
                        media.description!.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        media.description!,
                        style: const TextStyle(
                          color: AppTheme.muted,
                          fontSize: 13,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                    const SizedBox(height: 4),
                    const Text(
                      'Watch video',
                      style: TextStyle(
                        color: AppTheme.terracotta,
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.open_in_new, color: AppTheme.muted, size: 18),
            ],
          ),
        ),
      ),
    );
  }
}

class _InlineVideoPlayer extends StatefulWidget {
  final RecipeMedia media;

  const _InlineVideoPlayer({required this.media});

  @override
  State<_InlineVideoPlayer> createState() => _InlineVideoPlayerState();
}

class _InlineVideoPlayerState extends State<_InlineVideoPlayer> {
  VideoPlayerController? _controller;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    final url = widget.media.playUrl;
    if (url == null) {
      _failed = true;
      return;
    }
    final uri = Uri.tryParse(url);
    if (uri == null) {
      _failed = true;
      return;
    }
    _controller = VideoPlayerController.networkUrl(uri)
      ..initialize()
          .then((_) {
            if (mounted) setState(() {});
          })
          .catchError((_) {
            if (mounted) setState(() => _failed = true);
          });
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_failed) {
      return _ExternalVideoCard(media: widget.media);
    }
    final controller = _controller;
    final title = widget.media.title?.trim().isNotEmpty == true
        ? widget.media.title!
        : 'Cooking video';
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AspectRatio(
            aspectRatio: controller != null && controller.value.isInitialized
                ? controller.value.aspectRatio
                : 16 / 9,
            child: controller == null || !controller.value.isInitialized
                ? const Center(child: CircularProgressIndicator())
                : GestureDetector(
                    onTap: _toggle,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        VideoPlayer(controller),
                        if (!controller.value.isPlaying)
                          Container(
                            width: 58,
                            height: 58,
                            decoration: BoxDecoration(
                              color: AppTheme.terracotta.withValues(
                                alpha: 0.92,
                              ),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.play_arrow,
                              color: Colors.white,
                              size: 32,
                            ),
                          ),
                      ],
                    ),
                  ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: const TextStyle(fontWeight: FontWeight.w600),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                IconButton(
                  icon: Icon(
                    controller != null && controller.value.isPlaying
                        ? Icons.pause
                        : Icons.play_arrow,
                    color: AppTheme.terracotta,
                  ),
                  tooltip: controller != null && controller.value.isPlaying
                      ? 'Pause'
                      : 'Play',
                  onPressed: _toggle,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _toggle() {
    final controller = _controller;
    if (controller == null || !controller.value.isInitialized) return;
    if (controller.value.isPlaying) {
      controller.pause();
    } else {
      controller.play();
    }
    setState(() {});
  }
}
