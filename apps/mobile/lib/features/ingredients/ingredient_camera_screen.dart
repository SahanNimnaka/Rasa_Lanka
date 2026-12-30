import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import '../../core/errors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets.dart';
import '../../models/recognition_result.dart';
import 'ingredient_flow_provider.dart';

class IngredientCameraScreen extends ConsumerStatefulWidget {
  final String? autopick;

  const IngredientCameraScreen({super.key, this.autopick});

  @override
  ConsumerState<IngredientCameraScreen> createState() =>
      _IngredientCameraScreenState();
}

class _IngredientCameraScreenState
    extends ConsumerState<IngredientCameraScreen> {
  final ImagePicker _picker = ImagePicker();
  XFile? _pickedFile;
  bool _isWorking = false;
  bool _autoPickDone = false;
  String? _statusText;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    if (widget.autopick == 'camera' || widget.autopick == 'gallery') {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || _autoPickDone) return;
        _autoPickDone = true;
        _pickImage(
          widget.autopick == 'camera'
              ? ImageSource.camera
              : ImageSource.gallery,
        );
      });
    }
  }

  Future<void> _pickImage(ImageSource source) async {
    if (_isWorking) return;
    setState(() => _errorMessage = null);
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
      );
      if (!mounted || picked == null) return;
      setState(() => _pickedFile = picked);
    } catch (_) {
      if (!mounted) return;
      setState(
        () => _errorMessage =
            'Could not access the ${source == ImageSource.camera ? 'camera' : 'gallery'}. Check permissions and try again.',
      );
    }
  }

  Future<void> _showSourcePicker() async {
    final source = await showModalBottomSheet<ImageSource>(
      context: context,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined),
              title: const Text('Take photo'),
              onTap: () => Navigator.pop(sheetContext, ImageSource.camera),
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Choose from gallery'),
              onTap: () => Navigator.pop(sheetContext, ImageSource.gallery),
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
    if (source != null && mounted) {
      await _pickImage(source);
    }
  }

  Future<void> _continue() async {
    final picked = _pickedFile;
    if (picked == null || _isWorking) {
      if (picked == null) {
        setState(
          () => _errorMessage = 'Please capture or select an image first.',
        );
      }
      return;
    }
    final notifier = ref.read(ingredientFlowProvider.notifier);
    final service = ref.read(ingredientServiceProvider);
    final file = File(picked.path);
    notifier.setLocalImagePath(picked.path);
    setState(() {
      _isWorking = true;
      _errorMessage = null;
      _statusText = 'Uploading photo…';
    });
    try {
      final image = await service.tryUploadImage(
        file,
        onProgress: (sent, total) {
          if (total > 0 && mounted) {
            setState(
              () => _statusText = 'Uploading photo… ${(sent * 100 ~/ total)}%',
            );
          }
        },
      );
      if (image != null) notifier.setImage(image, localPath: picked.path);
      setState(() => _statusText = 'Recognising ingredients…');
      RecognitionResult result;
      try {
        result = await service.recognizeImage(file);
      } catch (error) {
        result = RecognitionResult(
          status: 'unavailable',
          reason:
              'Automatic ingredient recognition could not be reached (${friendlyError(error)}). Your photo was kept for reference — choose the ingredients you have from the catalogue below.',
          suggestions: const [],
        );
      }
      notifier.setRecognitionResult(result);
      if (!mounted) return;
      context.push('/ingredients/recognition');
    } catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = friendlyError(error));
    } finally {
      if (mounted) {
        setState(() {
          _isWorking = false;
          _statusText = null;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final picked = _pickedFile;
    return Scaffold(
      appBar: const BackAppBar('Scan Ingredients'),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Identify your ingredients',
                style: AppTheme.displayStyle(26),
              ),
              const SizedBox(height: 8),
              const Text(
                'Take a photo of your raw ingredients or choose one from your gallery. We will suggest matches for you to confirm.',
                style: TextStyle(color: AppTheme.muted, height: 1.5),
              ),
              const SizedBox(height: 20),
              if (picked != null)
                ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: Image.file(
                    File(picked.path),
                    height: 280,
                    width: double.infinity,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => imagePlaceholder(height: 280),
                  ),
                )
              else
                Container(
                  height: 260,
                  decoration: BoxDecoration(
                    color: AppTheme.sage.withValues(alpha: 0.5),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppTheme.lightBorder),
                  ),
                  child: const Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.photo_camera_outlined,
                        size: 52,
                        color: AppTheme.forestGreen,
                      ),
                      SizedBox(height: 14),
                      Text(
                        'Raw ingredients in good light work best',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontWeight: FontWeight.w600),
                      ),
                      SizedBox(height: 6),
                      Text(
                        'Position ingredients inside the frame',
                        style: TextStyle(color: AppTheme.muted),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 12),
              const Text(
                'Supported formats: JPG, PNG, WebP. Your photo is uploaded privately.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppTheme.muted, fontSize: 12),
              ),
              if (_statusText != null) ...[
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2.2),
                    ),
                    const SizedBox(width: 10),
                    Flexible(
                      child: Text(
                        _statusText!,
                        style: const TextStyle(color: AppTheme.muted),
                      ),
                    ),
                  ],
                ),
              ],
              if (_errorMessage != null) ...[
                const SizedBox(height: 16),
                ErrorBanner(message: _errorMessage!),
              ],
              const SizedBox(height: 24),
              if (picked == null) ...[
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: _isWorking
                            ? null
                            : () => _pickImage(ImageSource.camera),
                        icon: const Icon(Icons.photo_camera_outlined),
                        label: const Text('Take photo'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _isWorking
                            ? null
                            : () => _pickImage(ImageSource.gallery),
                        icon: const Icon(Icons.photo_library_outlined),
                        label: const Text('Choose from gallery'),
                      ),
                    ),
                  ],
                ),
              ] else ...[
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _isWorking ? null : _showSourcePicker,
                        icon: const Icon(Icons.swap_horiz),
                        label: const Text('Replace'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppTheme.chilliRed,
                          side: const BorderSide(color: AppTheme.chilliRed),
                        ),
                        onPressed: _isWorking
                            ? null
                            : () => setState(() => _pickedFile = null),
                        icon: const Icon(Icons.delete_outline),
                        label: const Text('Remove'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                RLButton(
                  _isWorking
                      ? (_statusText ?? 'Working…')
                      : 'Continue with Image',
                  loading: _isWorking,
                  icon: Icons.arrow_forward,
                  onPressed: _continue,
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
