# RasaLanka 2.0 — Flutter Customer Mobile App — Release Documentation

## Overview

Customer-facing Flutter mobile application for the RasaLanka 2.0 Sri Lankan recipe recommendation platform. Integrates with the shared Laravel 13 API via mobile Bearer-token authentication (Sanctum personal access tokens).

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Flutter SDK | 3.41.1 | Stable channel |
| Dart SDK | 3.11.0 | Bundled with Flutter |
| Android SDK | API 37 | Required for Android builds |
| Java (JDK) | 17 | Required for Gradle |
| Xcode / macOS | — | Required for iOS builds (not available in this Windows environment) |

## Dependency Installation

```bash
cd apps/mobile
flutter pub get
```

## Environment Configuration

The API base URL is configured at build time via `--dart-define`:

```bash
# Development (Android emulator)
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8000

# Release production
flutter build apk --release --dart-define=API_BASE_URL=https://api.rasamlanka.com
```

**Default:** `http://10.0.2.2:8000` (Android emulator localhost) — never hardcoded in source.

No secrets or credentials are stored in source control. Authentication tokens are stored in `flutter_secure_storage` (Android Keystore / iOS Keychain).

## Android Release Configuration

### Configuration
- **Application ID:** `com.rasamlanka.rasa_lanka`
- **App name:** Rasa Lanka
- **App icon:** `android/app/src/main/res/mipmap-*/ic_launcher.png`
- **Splash screen:** `android/app/src/main/res/drawable-*/launch_background.xml`
- **Permissions:** CAMERA, READ_EXTERNAL_STORAGE, WRITE_EXTERNAL_STORAGE
- **Network security:** `res/xml/network_security_config.xml` — cleartext allowed only for `10.0.2.2` and `localhost` (development); HTTPS required for production domains

### Build Commands

```bash
# Debug APK
flutter build apk --debug --dart-define=API_BASE_URL=http://10.0.2.2:8000

# Release APK
flutter build apk --release --dart-define=API_BASE_URL=https://api.rasamlanka.com

# Release App Bundle (Play Store)
flutter build appbundle --release --dart-define=API_BASE_URL=https://api.rasamlanka.com
```

### Signing

Configure a release signing config in `android/app/build.gradle.kts` before producing a Play Store release:

```kotlin
signingConfigs {
    create("release") {
        storeFile = file("release-keystore.jks")
        storePassword = System.getenv("KEYSTORE_PASSWORD")
        keyAlias = System.getenv("KEY_ALIAS")
        keyPassword = System.getenv("KEY_PASSWORD")
    }
}
buildTypes {
    release {
        signingConfig = signingConfigs.getByName("release")
    }
}
```

**Do not commit keystore files or passwords to source control.** Use environment variables or CI secrets.

## iOS Release Configuration

### Configuration
- **Bundle Identifier:** `$(PRODUCT_BUNDLE_IDENTIFIER)` (set in Xcode project)
- **App display name:** Rasa Lanka
- **Launch screen:** `LaunchScreen.storyboard`
- **App icon:** `ios/Runner/Assets.xcassets/AppIcon.appiconset/`
- **Camera usage:** `NSCameraUsageDescription` — configured in Info.plist
- **Photo library usage:** `NSPhotoLibraryUsageDescription` — configured in Info.plist
- **Secure storage:** `flutter_secure_storage` uses iOS Keychain by default

### Build Requirements

iOS builds require macOS with Xcode installed. This development environment is Windows; iOS builds cannot be validated here.

```bash
# On macOS with Xcode:
flutter build ipa --release --dart-define=API_BASE_URL=https://api.rasamlanka.com
```

## Test Results

| Check | Result |
|-------|--------|
| `flutter analyze` | No issues found |
| `flutter test` | 31/31 passed |
| `dart format` | All files formatted |
| Laravel backend tests | 5/5 passed |

Test files:
- `test/serving_test.dart` — P4-01 age-group adult-equivalent calculations
- `test/ingredient_validation_test.dart` — quantity validation, defaults, units
- `test/ingredient_flow_test.dart` — ingredient flow state management (mock service)
- `test/widget_test.dart` — app builds

## Known Limitations

1. **Android build:** Cannot be validated in this environment. Gradle cmdline-tools component is missing and Android SDK license status is unknown. Code compiles cleanly (`flutter analyze` passes) but `flutter build apk` fails due to Gradle toolchain issues.

2. **iOS build:** Cannot be validated. This is a Windows environment without macOS/Xcode. iOS configuration (Info.plist, app icon, launch screen) is in place but untested.

3. **AI recognition:** Deferred. Recognition returns `unavailable` status from the server; customers manually select ingredients from the catalogue. No AI model integration.

4. **Recipe features:** Recipe discovery, details, cooking instructions, recommendations, and favourites are stubs or not yet implemented (Phases 5–7 not yet started).

5. **Widget/integration tests:** Unit tests pass; widget and integration tests for screens have not been added yet.

## Remaining Blockers

- Android toolchain not configured (missing cmdline-tools, unknown license status) — prevents Android APK/AAB build validation
- iOS toolchain not available (Windows environment) — prevents iOS build validation
- No backend running in this environment — API integration tests cannot be executed against a live server

## Files Changed (Phase 8–9)

| File | Change |
|------|--------|
| `apps/mobile/pubspec.yaml` | Updated description |
| `apps/mobile/android/app/src/main/AndroidManifest.xml` | App label "Rasa Lanka", network security config reference |
| `apps/mobile/android/app/src/main/res/xml/network_security_config.xml` | New file — network security config |
| `apps/mobile/lib/app.dart` | Formatting |
| `apps/mobile/lib/core/errors.dart` | Formatting |
| `apps/mobile/lib/core/serving.dart` | Formatting |
| `apps/mobile/lib/core/theme/app_theme.dart` | Formatting |
| `apps/mobile/lib/features/home_screen.dart` | Formatting |
| `apps/mobile/lib/features/ingredients/ingredient_camera_screen.dart` | Formatting |
| `apps/mobile/lib/features/ingredients/ingredient_flow_provider.dart` | Formatting |
| `apps/mobile/lib/features/ingredients/ingredient_quantities_screen.dart` | Formatting |
| `apps/mobile/lib/features/ingredients/ingredient_recognition_screen.dart` | Formatting |
| `apps/mobile/lib/features/login_screen.dart` | Formatting |
| `apps/mobile/lib/features/register_screen.dart` | Formatting |
| `apps/mobile/lib/features/splash_screen.dart` | Formatting |
| `apps/mobile/lib/models/recipe.dart` | Formatting |
| `apps/mobile/lib/services/auth_service.dart` | Formatting |
| `apps/mobile/lib/services/catalog_service.dart` | Formatting |
| `apps/mobile/lib/services/ingredient_service.dart` | Formatting |
| `apps/mobile/test/ingredient_flow_test.dart` | Formatting |
| `apps/mobile/test/ingredient_validation_test.dart` | Formatting |
| `apps/mobile/test/serving_test.dart` | Formatting |

## Final Recommendation

**READY WITH LIMITATIONS**

The Flutter mobile application foundation (Phases 0–3) is complete, well-tested (31/31 unit tests passing, clean static analysis), and integrated with the Laravel API. Android and iOS release configurations are in place but cannot be build-validated in this environment due to missing toolchains. Recipe features, favourites, and widget/integration tests remain for Phases 4–9.
