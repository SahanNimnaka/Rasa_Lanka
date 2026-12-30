# RasaLanka Customer Mobile App

Flutter customer app for RasaLanka. It mirrors the React customer web app
(`apps/customer`) in branding and behaviour: warm cream background, forest
green and terracotta brand colours, serif display headings, the RasaLanka
logo, and the same food/ingredient photography and recipe content from the
Laravel API.

## Run locally (Android emulator)

Prerequisites: Flutter SDK, an Android emulator, and the local backend
running (Laravel API on port 8000 and, for AI recognition, the FastAPI
service on port 8077 — see the repo README).

```powershell
cd apps/mobile
flutter pub get
flutter run
```

The default API base URL is `http://10.0.2.2:8000` (the Android emulator's
alias for your PC). Override it when needed:

```powershell
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8000
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:8000   # physical device on same LAN
```

Build a debug APK:

```powershell
flutter build apk --debug
```

## Flows

- Splash → onboarding (first launch only) → login / guest browse → home.
- Register (name, email, password, confirm password) signs you in directly;
  email verification is not used.
- Login, forgot password (email link), and reset password (paste the code
  from the email, or open the emailed link) are supported.
- Home: Scan Ingredients (camera), Upload Image (gallery), Find Recipes,
  My Pantry, Profile, category tiles and the latest recipes.
- Ingredient flow: camera/gallery → YOLO11s recognition via Laravel → FastAPI
  → optional private photo archive → confirm suggestions in the catalogue → quantities
  → serving size (adult-equivalent factors) → recommended recipes ranked by
  pantry match.
- Recipes: search + category filtering, details with scaled quantities,
  instructions, photos and videos (when published), and guided cooking with
  an ingredients checklist.
- Pantry: add/edit/remove ingredients and quantities.
- Profile: view details, edit name/email, request a password reset link,
  and sign out.

Navigation is a simple stack: every secondary screen has a back button that
returns to the actual previous screen. There is no bottom navigation bar.

## Tests

```powershell
flutter analyze
flutter test
```

## Assets

The logo (`assets/images/rasalanka-logo.png`), recipe photos and ingredient
photos under `assets/images/` are copied from the web app's
`apps/customer/public` assets so the mobile app matches the website while
offline/fallback imagery is needed.
