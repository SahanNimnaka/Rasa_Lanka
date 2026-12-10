# RasaLanka 2.0 — Customer Frontend Implementation Report

Scope: `apps/customer` (React 19 + TypeScript + Vite), integrated against the Laravel API in `api/` (`/api/v1`).
Branch: `main` (no branch switches, merges, resets or commits were made). All changes are uncommitted and awaiting owner review.

Status key used throughout: **Complete** · **Partially complete** · **Blocked by backend** · **Deferred intentionally** · **Not implemented**.

---

## 1. Initial status

At the start of this work:

- `npm run build`, `npm run lint` and `npm test` all passed (40 test files, 218 tests). The build carried a pre-existing chunk-size warning (~808 kB).
- The frontend had been built against an **API contract that does not match the real backend**:
  - It called endpoints that do not exist: `/recipe-categories` and `/ingredient-categories`.
  - It sent parameters the API ignores: `recipe_category_id`, `ingredient_id` and `sort`.
  - It expected different field names and a different pagination shape. The tests passed only because their fixtures mirrored the wrong contract.
- Demo or invented content was presented as real:
  - demo ingredient detections with confidence scores, presented as recognition
  - a hard-coded "Welcome, Sahan" greeting, a demo profile and demo history
  - ingredient-specific default quantities
  - a rating sort and "Popular" claims
  - notification and Google/Apple sign-in buttons that did nothing
- Saved recipes were stored only in the browser (`favoriteRecipeIds`), not on the server.
- Registration assumed it created a logged-in session. The backend does not do that: it requires email verification first.
- There was no email verification, resend-verification or reset-password screen. "Forgot password" was a placeholder.

## 2. Preserved functionality

- **Onboarding.** The splash screen, the 3-step onboarding, and the Skip / Get Started flow are unchanged.
- **Ingredient photos.** Taking a photo or uploading one (Camera and Upload screens) works as before.
- **Quantities and servings.** Entering quantities with free-text units, the serving-size screen, and the session-persisted cooking flow all work as before. Browser back and forward keep their state.
- **Routing.** Protected routes still redirect guests to login and return them to the page they wanted afterwards.
- **Settings.** Dark mode, the theme persistence it uses, and the Cooking Preferences screen are unchanged.
- **App shell.** Bottom navigation, the responsive layout, the PWA setup and the existing design system are unchanged.
- **Existing auth.** Login, logout, session restore via `/auth/me`, and clearing the session on a 401 all still work. The behaviour around them has been extended.

## 3. Features implemented

| Area | Feature | Status |
|---|---|---|
| Foundation | Toast notifications (live region, auto-dismiss, max 3) | Complete |
| Foundation | Labelled confirmation dialogs (`alertdialog`) for destructive actions | Complete |
| Foundation | Consistent loading / empty / error + retry states on every data screen | Complete |
| Foundation | Network/cancel error normalisation (`NETWORK_ERROR`, `REQUEST_CANCELLED`) | Complete |
| Auth | Register → "Verify your email" screen (no fake login) | Complete |
| Auth | Login with unverified-email handling + resend link, 401/429 messages | Complete |
| Auth | Resend verification email | Complete |
| Auth | Email verification link screen (`/verify-email/:id/:hash`) | Complete in frontend; **Blocked by backend** for real emails (see §14) |
| Auth | Forgot password (request link) | Complete |
| Auth | Reset password (`/reset-password?token&email`), usable signed in or signed out | Complete in frontend; **Blocked by backend** for real emails (see §14). The route-guard defect found in the pre-commit review was fixed (see §19). |
| Auth | Guest-only routes (logged-in users are redirected away from login/register) | Complete |
| Auth | Session-expired notice after a 401 on an authenticated request | Complete |
| Auth | Logout (clears saved/history caches) | Complete |
| Home | Greeting by first name (or neutral for guests), category chips, latest recipes, guest "Log in" | Complete |
| Home | Notifications bell | Removed — **Blocked by backend** (no notifications API) |
| Ingredients | Catalogue search + pagination + selection with real numeric IDs | Complete |
| Ingredients | Automatic ingredient recognition from photos | **Deferred intentionally** (boundary in place, §15) |
| Recommendations | Local ranking by matched ingredient lines, sort, filters, honest disclaimer | Partially complete (no backend recommendation endpoint; limited to the first 100 recipes) |
| Recipe details | Real fields, original quantities, time basis labels, sources, "You have X of Y" | Complete |
| Recipe details | Recipe photos / videos | **Blocked by backend** (no public media); 3 bundled photos used by name, otherwise a placeholder |
| Cooking | Step-by-step mode with progress bar, resume, completion, session checklist | Complete |
| Cooking | Serving scaling of quantities | **Deferred intentionally** (owner decision required, §16) |
| Saved recipes | Server-backed save/unsave everywhere, optimistic with rollback, list with category filter + load more | Save/unsave/list: complete in frontend, not verifiable end-to-end locally (§9, §14). **Category filter: Blocked by backend**: the saved-recipe and history resources never return `category` (pre-commit review H-1), so filtering finds nothing. |
| History | Automatic view recording (deduplicated), list, load more, clear all | Complete in frontend; not verifiable end-to-end locally |
| Search | API search + category, URL-synced filters, pagination, time filter on the loaded page | Complete (time filter is client-side and labelled as such) |
| Search | Filter by ingredient | **Blocked by backend** (no ingredient filter on `/recipes`) |
| Account | Profile from `/auth/me`, verified badge, member since, password reset by email | Complete |
| Account | Edit name/email, change password in-app | **Blocked by backend** (no endpoints) |
| Settings | Dark mode, server-side "Clear history" | Complete |
| Settings | Notifications toggle, Sinhala/Tamil | Shown disabled "not available yet" — **Blocked by backend** / **Not implemented** (no i18n) |

## 4. Features connected to real APIs

- **Public catalogue:** recipe categories, recipe list (search, category, pagination), recipe detail, and the ingredient catalogue (search, pagination).
- **Auth:** CSRF bootstrap, register, login, logout, current user, verify email, resend verification, password reset request, and password reset.
- **Customer data:** saved recipes (list, save, remove) and recipe history (list, record a view, clear).

## 5. Endpoints used

| Method | Endpoint | Used for |
|---|---|---|
| GET | `/sanctum/csrf-cookie` | CSRF bootstrap before state-changing requests |
| POST | `/api/v1/auth/register` | Registration (201, no session) |
| POST | `/api/v1/auth/login` | Login (403 = email not verified) |
| POST | `/api/v1/auth/logout` | Logout |
| GET | `/api/v1/auth/me` | Session restore / profile |
| GET | `/api/v1/auth/verify-email/{id}/{hash}?expires&signature` | Verification link |
| POST | `/api/v1/auth/verify-email/resend` | Resend verification |
| POST | `/api/v1/auth/password/reset-request` | Forgot password |
| POST | `/api/v1/auth/password/reset` | Reset password |
| GET | `/api/v1/categories` | The six canonical categories |
| GET | `/api/v1/recipes` (`page`, `per_page`≤100, `search`, `category`=slug) | Home, search, recommendations |
| GET | `/api/v1/recipes/{id}` | Recipe details, cooking, guidance |
| GET | `/api/v1/ingredients` (`page`, `per_page`, `search`) | Ingredient selection |
| GET / POST | `/api/v1/saved-recipes` (`{recipe_id}`) | Saved list / save |
| DELETE | `/api/v1/saved-recipes/{recipe}` | Remove (by recipe ID) |
| GET / POST / DELETE | `/api/v1/recipe-history` (`{recipe_id}`) | History list / record view / clear all |

No endpoints were invented. `GET /ingredients/{id}` has a service function but is not used by any screen.

## 6. Files created

All paths are under `apps/customer/src/`.

- **Components:**
  - `components/auth/AuthFormStatus.tsx`
  - `components/auth/GuestRoute.tsx`
  - `components/recipes/RecipeMediaPanel.tsx`
  - `components/recipes/SaveRecipeButton.tsx`
- **Context:**
  - `context/ToastProvider.tsx`
  - `context/toastStore.ts`
- **Hooks:**
  - `hooks/useRecipeViewRecorder.ts`
  - `hooks/useSessionIdSet.ts`
- **Pages:**
  - `pages/auth/ForgotPasswordScreen.tsx`
  - `pages/auth/ResetPasswordScreen.tsx`
  - `pages/auth/VerifyEmailNoticeScreen.tsx`
  - `pages/auth/VerifyEmailLinkScreen.tsx`
- **Services:** `services/api/pagination.ts`
- **Test utilities:**
  - `test/pageTestUtils.tsx`
  - `test/LocationProbe.tsx`
- **New tests:**
  - `context/ToastProvider.test.tsx`
  - `hooks/useRecipeViewRecorder.test.tsx`
  - `pages/auth/authRecoveryScreens.test.tsx`
  - `App.passwordReset.test.tsx` (added with the route-guard fix, §19)
  - `services/api/pagination.test.ts`
- **This report:** `docs/CUSTOMER_FRONTEND_IMPLEMENTATION_REPORT.md`

Files deleted, because they held demo or unused code:
- `components/recipes/RecipeDataQualityPanel.tsx`
- `components/recipes/RecipeIngredientList.tsx`
- `components/recipes/VideoUnavailable.tsx`, replaced by `RecipeMediaPanel`
- `pages/placeholders/FeaturePlaceholderScreen.tsx`
- `services/mockRecipeService.ts`
- `services/searchService.ts`

## 7. Files modified

103 files in `apps/customer/src`. In total, 109 files changed, with 4,838 lines inserted and 8,521 deleted. By area:

- **Types** (`types/*`) were rewritten to match the real Laravel resources: recipes, ingredients, saved recipes and history, auth, and pagination.
- **API layer:**
  - `services/api.ts` – error normalisation and the list of auth paths whose 401 is not treated as session expiry.
  - `services/api/*` – the services for each resource.
  - `services/authService.ts` – verification and password-reset calls.
  - `services/validation.ts` – email and reset-password schemas.
- **Mappers and query keys:** `services/mappers/*` and `services/queries/queryKeys.ts`.
- **Domain services:**
  - `services/recognitionService.ts` – the recognition integration boundary.
  - `services/recommendationService.ts` and `services/apiRecommendationAdapter.ts` – local ranking.
  - `services/quantityService.ts` – one neutral default quantity.
  - `services/appStateService.ts` – demo data removed.
- **Hooks:** all files in `hooks/queries/*`, including the server-backed `useToggleSavedRecipe`.
- **Context:**
  - `AuthProvider` and `authStore` – registration without a session, session-expired flag, cache clearing.
  - `cookingFlowStore` and `CookingFlowContext` – local favourites removed, resume support, only known fields kept from stored data.
  - `appStateStore` and `AppStateContext`.
- **Pages:**
  - Home, Login, Register and Ingredient Recognition
  - Recommendations, Recipe Details and Search
  - Saved, History, Profile and Settings
  - Cooking Instructions and Cooking Guidance
  - About (copy) and onboarding data (copy)
- **Routing:** `App.tsx` adds the toast provider, guest routes and the new auth routes, and removes the placeholder routes.
- **Components:** `RecipeCard`, `RecipeFilters`, `RecipeSourceList`, `ApiRecipeIngredientList`, `IngredientRow`, `CookingStepCard`, `ToggleSwitch` and `AuthPlaceholderPanel`.
- **Tests:** every test that targeted the old contract was rewritten against the real response shapes.

No files outside `apps/customer` were modified, apart from adding this report. The admin app and the backend were not touched.

## 8. Dependencies installed

None. `package.json` and `package-lock.json` are unchanged.

## 9. Tests executed

All commands were run in `apps/customer`.

- `npx tsc -b` – full type check, including the tests.
- `npm test` (Vitest + jsdom) – 45 test files, 294 tests (after the §19 fix; 44 files / 282 tests before it). Coverage includes:
  - **API services and mappers:** both pagination shapes, cleaning of the parameters sent, and conversion of errors to `ApiError`.
  - **Hooks:**
    - categories, ingredients, recipes, history and saved recipes
    - optimistic save/unsave, including duplicate-click prevention, rollback, delete by recipe ID, and redirecting guests to login
    - de-duplication of recorded recipe views
  - **Auth:**
    - register leads to the verify-email screen
    - login handles unverified email, 401, 429, network errors, session expiry and the success notice
    - forgot password, reset password (including missing, invalid and expired tokens), resend verification, and the verification link (valid, already verified, invalid, incomplete)
    - guest-only and protected redirects, and the logout paths
  - **Screens:**
    - Recognition: the "not analysed" notice, Continue disabled until something is selected, search and pagination, the provider hook
    - Recommendations: ranking, sorting, filters, the empty catalogue
    - Recipe details: real fields, no scaling, resume, saving
    - Cooking: step order, persistence, resume, clamping an out-of-range step, the checklist
    - Search: URL state, the category slug, pagination
    - Saved, History, Profile, Settings and Home
  - **Toast provider.**
  - **The full cooking flow:** catalogue → quantities → servings → recommendations → details → cooking, including browser history.
- `npm run lint` and `npm run build`.
- **Live API checks** against a local `php artisan serve` on port 8000. Only read-only and non-mutating requests were sent: no accounts were created and no migrations were run.

## 10. Actual results

| Check | Result |
|---|---|
| `npx tsc -b` | Pass (0 errors) |
| `npm test` | **Pass — 45 files, 294 tests, 0 failures** (baseline was 40 files / 218 tests) |
| `npm run lint` | Pass (0 errors, 0 warnings) |
| `npm run build` | Pass (see §11) |

Live API checks:

| Request | Status | Body |
|---|---|---|
| `GET /api/v1/categories` | 200 | The six canonical categories, in order |
| `GET /api/v1/recipes` (incl. `category=parippu&search=curry`) | 200 | Laravel paginated shape, `data: []` |
| `GET /api/v1/ingredients` | 200 | Paginated shape, `data: []` |
| `GET /api/v1/recipes/1` | 404 | `not_found` |
| `GET /auth/me`, `/saved-recipes`, `/recipe-history` (no session) | 401 | `unauthenticated` |
| `GET /sanctum/csrf-cookie` | 204 | – |
| CORS preflight from `http://localhost:5173` | 204 | Allows that origin with credentials |
| Invalid verification link | 401 | – |
| `POST /auth/password/reset-request` (unknown address, with CSRF) | 200 | Generic "If the email address exists…" message |
| `POST /auth/login` with bad credentials | 401 | "The provided credentials are incorrect." |

All of these match the shapes and handling used by the frontend. The local database has **0 published recipes and 0 ingredients**, so the populated screens were verified with tests only, not with live data.

## 11. Build result

`npm run build` passes and generates the PWA service worker. The main bundle is 806.87 kB (249.42 kB gzipped). The chunk-size warning is the same one present at baseline (807.81 kB). Code splitting by route is suggested as a follow-up (§18).

## 12. Lint result

`npm run lint` passes with 0 errors and 0 warnings.

## 13. Remaining issues

- **Recommendations scale.** The ranking compares at most the first 100 published recipes and fetches each recipe's details to read its ingredients. This is fine for the current catalogue, but it will be slow for a large one. A backend recommendation or ingredient-filter endpoint is the proper fix (§14).
- **Search time filter.** It filters only the page already loaded, and the screen says so. A backend time filter would remove this limitation.
- **Saved recipe IDs.** To mark hearts correctly, the app loads up to 20 pages (300 IDs) of saved recipes. An `is_saved` field or an IDs endpoint would be cheaper.
- **Recipe images.** Only the three bundled, credited photos are matched, by recipe name. All other recipes show a placeholder.
- **Unverifiable locally:**
  - Saved recipes and history could not be tested end-to-end locally. Their migrations (`create_saved_recipes_table`, `create_recipe_history_table`) are still **Pending** in the local database, and they were deliberately not run.
  - Populated recipe screens could not be checked against live data because the catalogue is empty.
- **About screen.** It contains an invisible, `aria-hidden` line "AI-powered recipe recommendation…" from the earlier approved design. It is not shown or announced, but the owner may want it removed while recognition is deferred.
- **Line endings.** Some edited files now have LF endings where the originals had CRLF. Git will normalise them on commit (it warns about this); the content is unaffected.

## 14. Backend blockers

| # | Missing capability | Impact on customer app |
|---|---|---|
| 1 | `VerifyEmail::createUrlUsing` is not configured: the verification email links straight to the API | The customer sees raw JSON instead of the app's `/verify-email/:id/:hash` screen. Fix: point the URL at `{frontend}/verify-email/{id}/{hash}?expires…&signature…`. |
| 2 | `ResetPassword::createUrlUsing` is not configured: the default link targets the POST-only API route | **The reset email link is broken (GET → 405).** Fix: point it at `{frontend}/reset-password?token=…&email=…`. |
| 3 | No public recipe media (images/videos) in the recipe resources | Placeholders are shown and the video tab reads "not available yet". |
| 4 | No customer profile-update or password-change endpoints | Name and email are read-only; password changes go through the email reset flow. |
| 5 | No recommendation endpoint and no ingredient filter on `/recipes` | Ranking is done on the device for at most 100 recipes; search can't filter by ingredient. |
| 6 | No `is_saved` flag or saved-IDs endpoint | The app pages through the saved list to know which recipes are saved. |
| 7 | No notifications backend | The notifications toggle is disabled. |
| 8 | No translations (i18n) | Sinhala and Tamil are disabled. |
| 9 | No total-time filter on `/recipes` | The time filter only applies to the loaded page. |
| 10 | Local DB: saved-recipes and history migrations pending; catalogue empty | Owner action is needed to run the migrations and publish recipes in a suitable environment. |

Minor backend notes (no frontend impact):
- The 404 message for `/recipes/{id}` includes the model class name (`No query results for model [App\Models\Recipe] …`). The frontend shows its own message instead.
- The pagination `links` on `/recipes` leave out the `search` and `category` query string (`withQueryString()` is not used). The frontend paginates by page number, so this is not visible.

No backend code was changed.

## 15. Deferred AI functionality

- No recognition model is called and none is simulated. Photos are kept only for the customer's reference. The app says so on screen: "Photo kept for your reference only — not analysed". It also shows the notice: "Automatic ingredient recognition is not available yet…"
- `services/recognitionService.ts` defines the integration boundary:
  - It includes `IngredientRecognitionProvider` (`id`, `isAvailable`, `recognize(image, signal)`), returning `RecognitionResult` as either `unavailable` or `completed` with suggestions (label, confidence or null, catalogue ingredient ID or null).
  - The default provider is `unavailableRecognitionProvider`.
  - `setRecognitionProvider()` registers a real provider later.
- When a provider is available, its suggestions are shown for the customer to confirm. Nothing is pre-selected. Labels that are not in the catalogue offer "Find match". This path is covered by tests that use a stub provider.
- Recommendations are clearly labelled "This is not an AI recommendation". Onboarding and About no longer claim that AI identifies ingredients.

## 16. Owner decisions

1. **Serving scaling.** Should recipe quantities be scaled to the chosen servings? The age-based adult-equivalent strategy is not approved. Until then, quantities are shown exactly as written in the original recipe, with a note saying they are not adjusted.
2. **Frontend URLs in emails.** Approve the backend change for blockers 1 and 2, and confirm the production frontend base URL.
3. **Pending migrations.** Run the pending migrations (MFA, permissions, saved recipes, settings, recipe history) in the appropriate environment. This was not done here, by design.
4. **Recommendations.** Decide whether to build a backend recommendation or ingredient-filter endpoint, or accept on-device ranking of at most 100 recipes for now.
5. **Recipe media.** Decide how recipe images and videos will be published.
6. **Account editing.** Decide whether customers may edit their name or email, and change their password while signed in. This needs new endpoints.
7. **About screen.** Decide whether to keep or remove the hidden "AI-powered" tagline while recognition is deferred.
8. **Languages.** Decide whether to hide or keep the disabled Sinhala and Tamil options until translations exist.

## 17. Final journey verification

These journeys were verified with automated tests against the real response shapes, and with live API checks where the local data allowed.

| Journey | Result |
|---|---|
| Onboarding → login / guest browse | Verified (tests) |
| Register → verify-email notice → resend | Verified (tests); live verification email blocked by §14-1 |
| Login (success, wrong password, unverified, rate-limited, network error) → intended page | Verified (tests; live 401 confirmed) |
| Forgot password → reset (valid / invalid / missing token) → login notice | Verified (tests; live reset-request confirmed); email link blocked by §14-2 |
| Signed-in customer → Profile "Email me a password reset link" → opens link → resets → back to Profile | Verified (routing tests through `AppRoutes`, §19); email link blocked by §14-2 |
| Session expiry (401) → login with "session ended" notice | Verified (tests) |
| Home → category → search (URL state, pagination) → recipe | Verified (tests; live endpoints return correct empty shapes) |
| Photo → ingredient catalogue selection → quantities → servings → recommendations → details → cooking (resume, checklist, complete) → browser back/forward | Verified (end-to-end test through `AppRoutes`) |
| Save / unsave (optimistic, rollback, guest redirect) → Saved list → remove | Verified (tests); live blocked by pending migration |
| Recipe view → History (dedupe) → clear (History and Settings) | Verified (tests); live blocked by pending migration |
| Profile → password reset email, sign out | Verified (tests) |

## 18. Next milestone

1. Backend: configure the frontend URLs used in the verification and reset emails (§14, blockers 1–2). This is the only blocker that breaks a customer journey outright.
2. Run the pending migrations in a staging environment and publish a seed catalogue. Then repeat the saved-recipes, history and populated-screen journeys against live data.
3. Backend: add a recommendation or ingredient-filter endpoint and an `is_saved` field. Then simplify the frontend's local ranking and saved-ID paging.
4. Decide on serving scaling (§16-1), then implement it behind that decision.
5. Add the recipe media API and show real images and videos.
6. Split the bundle by route to clear the chunk-size warning.
7. Integrate the recognition provider through `setRecognitionProvider()` when the model service is ready.

## 19. Post-review correction: password-reset route guard

Found in `docs/CUSTOMER_FRONTEND_PRECOMMIT_REVIEW.md` (finding H-2) and fixed before commit.

- **Root cause.** `App.tsx` wrapped `/reset-password` in `guest()`, which renders `GuestRoute`. `GuestRoute` redirects any authenticated customer to their post-login page. Profile offers "Email me a password reset link" to signed-in customers, so opening that link while still signed in redirected to `/home` and the reset form could never be reached. A second, related defect: after a successful reset the screen always navigated to `/login`, which is also guest-only, so a signed-in customer would have been bounced to `/home` and the success message lost.
- **Fix.**
  - `App.tsx`: `/reset-password` is no longer wrapped in `guest()`. No other route changed: `/login`, `/register` and `/forgot-password` stay guest-only, and protected routes are still protected.
  - `pages/auth/ResetPasswordScreen.tsx`: when the customer is signed in, a successful reset shows a success toast and returns to `/profile`, and Back goes to Profile. Signed-out behaviour is unchanged (login with a success notice).
  - Token handling is unchanged: it is read from the URL, held in memory, sent once to `POST /auth/password/reset` and never rendered. The backend validates it.
- **Regression tests** (`src/App.passwordReset.test.tsx`, 12 tests, run through the real `AppRoutes` and guards):
  - A signed-out customer can open a valid link; the email is prefilled and the token is not rendered.
  - A signed-in customer can open a valid link and is not redirected.
  - A missing token shows "Reset link incomplete", signed out and signed in, with no API call.
  - An invalid or expired token (401) shows the error without being treated as a session expiry.
  - A successful reset when signed out sends the correct payload and shows the login notice.
  - A successful reset when signed in returns to Profile with a toast.
  - `/login`, `/register` and `/forgot-password` still redirect signed-in customers home; login still shows for guests; `/profile` still redirects signed-out visitors to login.
- **Results after the fix:**
  - `npm run build` passes (807.05 kB main chunk, same size warning as before).
  - `npm run lint` passes with 0 problems.
  - `npm test` passes: 45 files, 294 tests.
