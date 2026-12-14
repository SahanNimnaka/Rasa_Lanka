import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:go_router/go_router.dart';
import '../../core/errors.dart';
import '../../core/theme/app_theme.dart';
import 'ingredient_flow_provider.dart';

/// Screen 1: capture or select an ingredient photo from camera or gallery.
class IngredientCameraScreen extends ConsumerStatefulWidget {
  const IngredientCameraScreen({super.key});

  @override
  ConsumerState<IngredientCameraScreen> createState() =>
      _IngredientCameraScreenState();
}

class _IngredientCameraScreenState
    extends ConsumerState<IngredientCameraScreen> {
  final ImagePicker _picker = ImagePicker();
  XFile? _pickedFile;
  bool _isUploading = false;
  String? _errorMessage;

  Future<void> _pickImage(ImageSource source) async {
    setState(() {
      _pickedFile = null;
      _errorMessage = null;
    });

    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 1280,
        maxHeight: 720,
        imageQuality: 85,
      );
      if (!mounted || picked == null) return;
      setState(() => _pickedFile = picked);
    } catch (e) {
      if (!mounted) return;
      setState(
        () => _errorMessage = 'Could not access $source. Try the other option.',
      );
    }
  }

  Future<void> _continue() async {
    if (_pickedFile == null) {
      setState(
        () => _errorMessage = 'Please capture or select an image first.',
      );
      return;
    }
    setState(() => _isUploading = true);
    try {
      final service = ref.read(ingredientServiceProvider);
      final image = await service.uploadImage(File(_pickedFile!.path));
      if (!mounted) return;
      ref.read(ingredientFlowProvider.notifier).setImage(image);
      context.push('/ingredients/recognition');
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isUploading = false;
        if (e is ApiException) {
          _errorMessage = e.message;
        } else {
          _errorMessage = e.toString();
        }
      });
    } finally {
      if (mounted) setState(() => _isUploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Scan Ingredients'),
        backgroundColor: AppTheme.forestGreen,
        foregroundColor: Colors.white,
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            const SizedBox(height: 24),
            Text(
              'Identify your ingredients',
              style: Theme.of(
                context,
              ).textTheme.headlineMedium?.copyWith(color: AppTheme.ink),
            ),
            const SizedBox(height: 8),
            Text(
              'Take a photo of your ingredients or choose one from your gallery.',
              style: Theme.of(
                context,
              ).textTheme.bodyMedium?.copyWith(color: AppTheme.muted),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 28),
            // Preview
            if (_pickedFile != null) ...[
              Container(
                width: double.infinity,
                height: 220,
                decoration: BoxDecoration(
                  color: AppTheme.warmCream,
                  borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                  border: Border.all(color: AppTheme.lightBorder),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                  child: Image.file(File(_pickedFile!.path), fit: BoxFit.cover),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => setState(() => _pickedFile = null),
                      icon: const Icon(Icons.cancel),
                      label: const Text('Remove'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppTheme.chilliRed,
                        side: const BorderSide(color: AppTheme.chilliRed),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: _isUploading ? null : _continue,
                      icon: const Icon(Icons.cloud_upload),
                      label: Text(_isUploading ? 'Uploading…' : 'Continue'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.terracotta,
                        foregroundColor: Colors.white,
                      ),
                    ),
                  ),
                ],
              ),
            ] else ...[
              // No image yet: capture / gallery buttons
              Expanded(
                child: Column(
                  children: [
                    const Spacer(),
                    Row(
                      children: [
                        Expanded(
                          child: _captureButton(
                            icon: Icons.camera_alt,
                            label: 'Take photo',
                            color: AppTheme.forestGreen,
                            onTap: () => _pickImage(ImageSource.camera),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _captureButton(
                            icon: Icons.photo_library,
                            label: 'Choose from gallery',
                            color: AppTheme.terracotta,
                            onTap: () => _pickImage(ImageSource.gallery),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'Your photo is uploaded privately and is never shared.',
                      style: TextStyle(fontSize: 12, color: AppTheme.muted),
                      textAlign: TextAlign.center,
                    ),
                    const Spacer(),
                  ],
                ),
              ),
            ],
            if (_errorMessage != null) ...[
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(12),
                color: AppTheme.chilliRed.withValues(alpha: 0.1),
                child: Row(
                  children: [
                    const Icon(
                      Icons.error_outline,
                      color: AppTheme.chilliRed,
                      size: 18,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _errorMessage!,
                        style: const TextStyle(
                          color: AppTheme.chilliRed,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _captureButton({
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
  }) {
    return OutlinedButton.icon(
      onPressed: _isUploading ? null : onTap,
      icon: Icon(icon, color: color),
      label: Text(
        label,
        style: TextStyle(color: color, fontWeight: FontWeight.w600),
      ),
      style: OutlinedButton.styleFrom(
        side: BorderSide(color: color),
        foregroundColor: color,
        padding: const EdgeInsets.symmetric(vertical: 16),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTheme.radiusControl),
        ),
      ),
    );
  }
}
