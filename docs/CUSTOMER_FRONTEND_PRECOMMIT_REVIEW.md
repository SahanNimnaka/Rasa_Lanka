# RasaLanka 2.0 — Customer Frontend Pre-Commit Review

Review type: read-only. No source changes, staging, commits, pushes, merges, migrations or database writes were made.
Subject: the uncommitted customer-frontend work described in `docs/CUSTOMER_FRONTEND_IMPLEMENTATION_REPORT.md`.

Severity scale: **Critical** (blocks a core journey or release) · **High** (a feature is broken or wrong in real use) · **Medium** (a real defect with a workaround or limited impact) · **Low** (polish, performance or hygiene).

---

## 1. Git branch and commit information

| Item | Value |
|---|---|
| Current branch | `main` |
| HEAD | `90c5a3c` fix(api): add published() scope to Recipe model and update rollback step counts |
| `origin/main` | `90c5a3c` (local `main` is in sync with the remote) |
| Staged changes | None |
| Worktrees | `D:/Rasa_Lanka` → `main`; `D:/Rasa_Lanka/.kilo/worktrees/sunrise-attempt` → `feature/step-3-recipe-ingredient-api` |

Recent history on `main`, newest first:

```
90c5a3c fix(api): add published() scope to Recipe model and update rollback step counts
aa5bee9 feat(api): add customer saved-recipes and recipe-history endpoints
556c46f merge: complete recipe API integration and hardening
  ├─ d31c7a7 docs: add customer frontend completion audit report   (feature/recipe-api-hardening)
  └─ f4ba630 feat(api): complete recipe API integration and hardening
395ca78 feat(api): add media.delete permission, rate limit recipe CRUD, sync OpenAPI docs
cbabb2b feat(auth): secure customer email verification and password reset
…
```

Branch relationships, verified from the commit graph rather than from earlier reports:

- **`feature/recipe-api-hardening`** (`d31c7a7`) is fully merged into `main` through `556c46f`.
- **Local `feature/step-3-recipe-ingredient-api`** points at `90c5a3c`, the same commit as `main`. It is checked out in the `.kilo/worktrees/sunrise-attempt` worktree.
- **`origin/feature/step-3-recipe-ingredient-api`** (`d9c5c06`) is a separate, older line that diverged from `main`:
  - Merge base: `bef449b`.
  - It holds 3 commits that are not on `main`: `53da3e3`, `a2ee911` and `d9c5c06`.
  - `d9c5c06` has the same message as `aa5bee9` ("add customer saved-recipes and recipe-history endpoints"), but the content differs: 144 files differ between them.
  - The local branch reports "ahead 23, behind 3" against it.
  - **The remote branch is stale and has not been merged. It should not be used as a base.**
- **The backend the frontend needs is on `main`.** The saved-recipes and history endpoints (`aa5bee9`) and the `published()` scope (`90c5a3c`) are on `main` and `origin/main`. The customer frontend changes in the working tree are therefore based on the expected backend commits.

## 2. Files changed

`git status` shows only these changes; there is nothing outside `apps/customer` except the two reports.

| Status | Count | Scope |
|---|---|---|
| Modified | 103 | `apps/customer/src/**` |
| Deleted | 6 | demo/placeholder modules in `apps/customer/src` |
| Untracked | 22 | 20 new files in `apps/customer/src` (including `App.passwordReset.test.tsx`, added by the H-2 fix), `docs/CUSTOMER_FRONTEND_IMPLEMENTATION_REPORT.md`, and this review |

- **Diff statistics** (tracked files in `apps/customer`): 109 files changed, +4,838 / −8,521 lines.
- **Deleted files:**
  - `components/recipes/RecipeDataQualityPanel.tsx`
  - `components/recipes/RecipeIngredientList.tsx`
  - `components/recipes/VideoUnavailable.tsx`
  - `pages/placeholders/FeaturePlaceholderScreen.tsx`
  - `services/mockRecipeService.ts`
  - `services/searchService.ts`
- **Not touched:** `package.json` and `package-lock.json` (no dependency changes), anything in `api/`, `apps/admin` or the database. `dist/` is git-ignored.
- **No unrelated changes are included.**
- **Line endings:** git warns that many edited files will be converted from LF to CRLF on the next checkout or commit. This is cosmetic and caused by the editing tools.

## 3. Review of the complete diff

Overall the diff is coherent and does what the implementation report says:
- The data layer matches the real Laravel contract.
- Demo and invented content is removed.
- The auth flows match the backend.
- Saved recipes and history are now server-side.
- The tests were rewritten against real response shapes.

Area-by-area assessment:

| Area | Assessment |
|---|---|
| API client (`services/api.ts`) | Correct: `withCredentials`, XSRF, a 401 handler that ignores login/register/me/verify/reset, and normalised network and cancelled errors. |
| Pagination (`services/api/pagination.ts`) | Correctly handles both Laravel response shapes (resource collection and `ApiResponse::paginated`). |
| Recipe list and detail | Parameters match the controller (`page`, `per_page` ≤ 100, `search`, `category` slug). 404 and 403 are both treated as "not available". Original quantities are never scaled. |
| Auth / session | Register doesn't log the customer in. Login handles the 403 for unverified email, 401, 429 and network errors. A 401 on a customer endpoint sets the "session expired" notice. Customer caches are cleared when the account changes. |
| Email verification screen | Forwards `id`, `hash`, `expires` and `signature` unchanged to the API. Runs once (query, no retry). Handles invalid, expired and incomplete links. |
| Password reset screen | Correct payload (`email`, `token`, `password`, `password_confirmation`). A 401 shows "invalid or expired". The route was guest-only (finding H-2); **fixed**, see the addendum. |
| Saved recipes | POST `{recipe_id}` and DELETE `/saved-recipes/{recipeId}` are correct. Optimistic update with rollback; duplicate clicks are ignored; guests are sent to login. |
| History | Views are recorded only after a successful load for a signed-in customer, at most once per customer and recipe every 5 minutes. Clearing history uses `DELETE /recipe-history`. |
| Cooking flow | Step order follows the API. Progress, resume, clamping of an out-of-range step and a per-tab checklist all work. Old keys in stored data are dropped. |
| Ingredient selection | Uses real catalogue IDs only. Recognition is clearly marked as not available; the provider boundary is clean. |
| Image / video | No media API exists. Three bundled photos are matched by name, with a placeholder otherwise; the video tab says "not available yet". No fake media. |
| Loading / error / empty states | Present and consistent on every data screen, with retry where useful. |
| TypeScript | `tsc -b` passes. DTOs follow the PHP resources, and `any` is not used in the new code. |
| Accessibility | Tabs, `aria-pressed` toggles, labelled `alertdialog`s, a live progress bar and live toast region, labelled form errors. The save button is a sibling of the card button, not nested inside it. The existing `<h3>` inside the card `<button>` predates this work (Low, L-8). |
| Responsive | Uses the existing `MobileScreen` and grid system; no regressions were found in the markup. |

## 4. Code quality findings

| ID | Severity | Finding | Location |
|---|---|---|---|
| H-2 | **High — Fixed** | **The password-reset page was guest-only, but Profile sends a reset link while the customer is signed in.** Once the email link is fixed (C-1), a signed-in customer who opens the link is redirected to `/home` by `GuestRoute` and cannot set a new password. Fix: make `/reset-password` reachable while signed in, or sign the customer out first. | `App.tsx` (`guest(<ResetPasswordScreen />)`), `pages/profile/ProfileScreen.tsx` |
| M-1 | Medium | **The recommendations screen fetches up to 100 recipe details at once** when ingredients are selected, because no backend filter exists. Public GET routes have no rate limit, so it works, but it is heavy for the API and for mobile data. | `pages/recipes/RecipeRecommendationsScreen.tsx`, `hooks/queries/useRecipes.ts` (`useRecipeDetails`) |
| M-2 | Medium | **Each save or unsave reloads every page of saved IDs** (up to 20 requests of 15 items) because there is no saved-IDs or `is_saved` API. | `hooks/queries/useSavedRecipes.ts` (`fetchAllSavedRecipeIds`), `useToggleSavedRecipe.ts` |
| L-1 | Low | **The search box isn't updated from the URL on browser back/forward** (`draftQuery` is set only on first load). The results follow the URL but the input text can be out of date. | `pages/recipes/SearchScreen.tsx` |
| L-2 | Low | **Every mutation, including each recorded recipe view, first calls `/sanctum/csrf-cookie`,** an extra round trip each time. | `services/api/savedRecipeApiService.ts`, `recipeHistoryApiService.ts` |
| L-3 | Low | **`useSessionIdSet` builds a new set on renders after its key changes,** so the storage write effect runs more often than needed. It is harmless: no state update, no loop. | `hooks/useSessionIdSet.ts` |
| L-4 | Low | **If loading saved IDs fails, the hearts show as not saved** and a heart can only save, never unsave. This fails safely: the backend uses `firstOrCreate`. | `hooks/queries/useToggleSavedRecipe.ts` |
| L-5 | Low | **Tests mask the missing-category backend bug** (H-1): the fixtures include `category` on saved and history items, which the real API does not return. | `test/queryFixtures.ts` |
| L-6 | Low | **The implementation report rates the saved-recipe category filter "Complete";** in practice it is broken by H-1. The report should be corrected. | `docs/CUSTOMER_FRONTEND_IMPLEMENTATION_REPORT.md` §3 |
| L-7 | Low | **In Git Bash on Windows, Vitest fails every file** with "failed to find the runner" because of `D:` vs `d:` drive-letter casing. It works from PowerShell or a correctly cased path. This is tooling, not code, but worth recording for CI and contributors. | environment |
| L-8 | Low | **The `<h3>` inside the recipe-card `<button>` is invalid HTML** (a heading inside a button). It predates this work. | `components/recipes/RecipeCard.tsx` |

No duplicated business logic of concern was found. Recipe-ID parsing, quantity labels and the error mapping are shared helpers.

## 5. Security findings

**Frontend**

| ID | Severity | Finding |
|---|---|---|
| S-1 | Low | **The reset token stays in the URL query string** (`/reset-password?token=…`) and so in browser history. The page has no external links, so it won't leak through the Referer header. Consider removing it from the URL after reading it (`history.replaceState`). |
| S-2 | Low | **Logout doesn't clear `sessionStorage`** (cooking-flow ingredients, the checklist, recent images). On a shared device, the next person in the same tab could see the previous customer's ingredient selection. No account data is stored there. |
| S-3 | Low | **The resend-verification screen shows "already verified" separately,** following the backend's distinct response (see S-5). The forgot-password screen correctly always shows the generic message. |
| — | OK | **No secrets, tokens or credentials are in the code, storage or logs.** No `console.*` calls in app code. The PWA service worker precaches static assets only (no API runtime caching). Auth uses HttpOnly session cookies. External source links use `rel="noopener noreferrer"` and only allow `http(s)` URLs. |

**Backend (observed, not changed)**

| ID | Severity | Finding |
|---|---|---|
| S-4 | Medium | **Password reset-request reveals whether an account exists:** "Password reset link sent." vs "If the email address exists…" (`AuthController@sendPasswordResetLink`). |
| S-5 | Medium | **Resend-verification reveals account state** with three different messages: generic, "Verification email sent." and "Email already verified." |
| S-6 | Low | **The public recipe search pastes the raw term into a `LIKE`;** `%` and `_` are not escaped. This is not injection (the query uses bindings), but wildcards behave unexpectedly. |
| S-7 | Low | **Saved and history lists keep showing recipes that were later unpublished or archived** (title and summary), because neither index applies `published()`. |

## 6. API compatibility findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| H-1 | **High** | **Saved-recipe and history responses never include `category`.** Both resources use `new CategoryResource($this->whenLoaded('recipe.category'))`. `whenLoaded` calls `relationLoaded('recipe.category')`, which in this Laravel version only checks direct relations (`array_key_exists($key, $this->relations)`), so it always returns `MissingValue` and the key is removed. **Effect in the app:** the category filter chips on Saved Recipes show "No saved recipes in this category" for every category, and history rows show no category. The backend feature tests don't assert on `category`. Fix in the backend: `whenLoaded('recipe', fn () => new CategoryResource($this->recipe->category))`. | `api/app/Http/Resources/Customer/SavedRecipeResource.php:27`, `RecipeHistoryResource.php:27`, `vendor/…/HasRelationships.php:1113` |
| M-3 | Medium | **Recipe search is case-sensitive on PostgreSQL:** the public `/recipes` search uses `like` on the titles, while ingredients use `CaseInsensitiveSearch`. Searching "parippu" won't find "Parippu Curry". | `api/app/Http/Controllers/Api/V1/RecipeController.php:30-35` |
| M-4 | Medium | **The public `/recipes` list filters only on `publication_status = published` and doesn't use the new `published()` scope** (which also requires `archived_at IS NULL`). This contradicts the code comment "only published, non-archived". Archived-but-published rows, if they can exist, would be listed. | `RecipeController.php:24`, `Recipe.php:85` |
| L-9 | Low | **Saved and history return `base_servings` as the raw `decimal:3` string ("4.000")**, while the catalogue trims it with `DecimalString::format` ("4"). The saved and history screens don't display it, so there's no visible effect. | `SavedRecipeResource.php`, `RecipeHistoryResource.php` |
| L-10 | Low | **The list endpoint eager-loads sources, ingredients, instructions, media and validation reviews** just to return summaries. This is a performance cost only. | `RecipeController.php:20` |
| — | OK | **Everything else matches the frontend**, checked against the controllers and against the local server earlier in this work: <br>• Auth: register 201 without a session; login 403 "Email address not verified…"; verify `GET /auth/verify-email/{id}/{hash}` with signature check, returning "Email verified successfully." / "Email already verified."; resend, reset-request and reset payloads; reset failure as a 401. <br>• Saved recipes: `GET` (15 per page, item `id` = recipe ID), `POST {recipe_id}` (published only, `firstOrCreate`), `DELETE /saved-recipes/{recipe}`. <br>• History: `GET`, `POST {recipe_id}` (`updateOrCreate`), `DELETE` (clear all). <br>• Catalogue: `/categories`, and `/recipes` with `page`/`per_page`/`search`/`category` slug. <br>• No public recipe media exists in the API, and the frontend correctly doesn't request it. | |

## 7. Database blockers

Checked read-only (`migrate:status`, row counts, `Schema::hasTable`); nothing was changed.

| Check | Result |
|---|---|
| `create_saved_recipes_table` migration | **Pending**, and the `saved_recipes` table does not exist |
| `create_recipe_history_table` migration | **Pending**, and the `recipe_history` table does not exist |
| Other pending migrations | `add_mfa_to_users`, `seed_permissions`, `create_settings_table` (5 pending in total) |
| Published recipes | **0** (0 recipes in total) |
| Ingredients | **0** |
| Categories | 6: brinjal, chicken, jackfruit, parippu, potato, pumpkin |
| Customer accounts | 0 |

Impact:
- **Saved recipes and history are blocked locally (Critical).** In this local environment every saved-recipe and history request would fail with a server error for a signed-in customer. The frontend degrades: hearts can't be read, and the Saved and History screens show their error state with retry. The features cannot be verified end-to-end until the migrations are run by the owner.
- **Empty datasets are handled.** Home, Search and Recommendations show "No recipes are available yet" / "No published recipes yet", and ingredient selection shows "The ingredient catalogue is empty." This is covered by tests, and the live endpoints return empty pages in the expected shape.

## 8. Email-link blockers

Verified from the backend code and the configuration values (`config('mail.default')`, `config('app.url')`, `config('app.frontend_url')`, and the URL `route()` generates). No secrets were read or printed.

| ID | Severity | Finding |
|---|---|---|
| C-1 | **Critical** (release) | **The password-reset email link is broken.** `ResetPassword::createUrlUsing` isn't configured, so the default notification links to `route('password.reset')`. It generates `http://localhost:8000/api/v1/auth/password/reset?token=…&email=…`, a **POST-only** API route, so opening it in a browser gives 405. Customers cannot recover a password. The frontend `/reset-password?token=&email=` screen is ready for this link format. |
| H-3 | High | **The verification email links straight to the API.** `User::sendEmailVerificationNotification()` sends `Mail::raw` with a signed `verification.verify` URL on the API host. Opening it **does verify the account** (GET, signature checked), but the customer sees raw JSON instead of the app. If the link is rewritten to the frontend (`/verify-email/{id}/{hash}?expires&signature`), the signature must still be generated for the API route. The frontend forwards the parameters unchanged to that route, so this works as long as the API host matches `APP_URL`. |
| M-5 | Medium | **`config('app.frontend_url')` is `http://localhost:3000`, but the customer app runs on `http://localhost:5173`.** Any link built from `frontend_url` would point at the wrong app. |
| M-6 | Medium (local) | **The mail driver is `log`,** so verification and reset emails are written to the Laravel log and not delivered. This is expected for local development, but it means neither email flow can be tested end-to-end locally without reading the log. |

## 9. Test results

All commands were run in `apps/customer` during this review, using the existing scripts. Nothing was installed.

| Command | Result |
|---|---|
| `npm run build` | **Pass.** Bundle `index-*.js` 806.87 kB (249.42 kB gzip). Same chunk-size warning (> 500 kB) as the pre-existing baseline (807.81 kB). PWA service worker generated. |
| `npm run lint` | **Pass**: 0 errors, 0 warnings. |
| `npm test` | **Pass: 44 test files, 282 tests, 0 failures** (16.7 s). After the H-2 fix: **45 files, 294 tests, 0 failures** (see the addendum). |

These match the implementation report. Limitations of the test evidence:
- The tests use mocked HTTP adapters built from the documented resource shapes, so they cannot catch backend deviations such as H-1.
- No live end-to-end run of saved recipes, history, verification or reset was possible locally (§7, §8).

## 10. Critical issues

1. **C-1 — the password-reset email link opens a POST-only API route (405).** This is a backend fix that blocks password recovery for release. It does not block committing the frontend.
2. **Saved-recipe and history migrations are pending locally** (§7). This is an environment blocker for verifying and using these features. Owner action is required; not run in this review.

Neither is caused by the frontend changes.

## 11. Recommended corrections

**Frontend (small; can be done before or right after the commit, at the owner's discretion)**
1. ~~**H-2:** allow `/reset-password` while signed in.~~ **Done** (see the addendum).
2. **L-1:** update the search input from `?q=` when the URL changes.
3. **S-2:** on logout, clear the cooking-flow, checklist and recent-image `sessionStorage` keys.
4. **S-1:** remove the token from the URL after reading it on `/reset-password`.
5. **L-5 / L-6:** after H-1 is fixed, add a fixture variant without `category`, and correct the implementation report's status for the saved-recipe category filter.

**Backend (needs owner approval; not done here)**
1. **C-1:** `ResetPassword::createUrlUsing(fn ($user, $token) => "{frontend}/reset-password?token={$token}&email=".urlencode($user->email))`.
2. **H-3:** build the verification link for the frontend (`{frontend}/verify-email/{id}/{hash}?expires=…&signature=…`), still signed for the API route.
3. **M-5:** set `FRONTEND_URL` to the customer app origin.
4. **H-1:** replace `whenLoaded('recipe.category')` with `whenLoaded('recipe', fn () => new CategoryResource($this->recipe->category))` in both customer resources, and add a test assertion.
5. **M-3 / S-6:** make recipe search case-insensitive (reuse `CaseInsensitiveSearch`) and escape `LIKE` wildcards.
6. **M-4 / S-7:** use `Recipe::published()` in the public list and in the saved/history indexes, or filter unavailable recipes out of those lists.
7. **S-4 / S-5:** return one generic message from reset-request and resend-verification.
8. **L-9 / L-10:** format `base_servings` with `DecimalString` in the customer resources; trim the list endpoint's eager loads.
9. **M-1 / M-2:** add an ingredient-match or recommendation endpoint, and a saved-IDs / `is_saved` field.

**Environment (owner)**
- Run the pending migrations in an appropriate environment.
- Publish a catalogue.
- Repeat the saved-recipe, history, verification and reset journeys live.

## 12. Whether the changes are safe to commit

**Yes. The customer frontend changes are safe to commit as a milestone,** with these conditions and caveats:

- **Scope is clean.** Only `apps/customer` and the two reports in `docs/` changed. There are no backend, admin, dependency, database or secret changes, and nothing is staged that belongs to someone else.
- **Base is correct.** The work sits on `main` at `90c5a3c` (= `origin/main`), which contains the backend it integrates with.
- **Quality checks pass:** build, lint and 294 tests (after the H-2 fix).
- **No Critical issue is introduced by the frontend.** The Critical items are a backend email configuration (C-1) and pending local migrations.
- **The one High frontend defect (H-2) has been fixed** and is covered by regression tests.
- **Not release-ready:** C-1, H-1 and H-3 (backend) and the pending migrations must be resolved before customers can rely on password recovery, saved-recipe category filtering and verification UX.

Suggested commit scope: stage `apps/customer/` and the two `docs/` reports only. Do not use the stale `origin/feature/step-3-recipe-ingredient-api` branch as a base.

This review made no changes. It is awaiting owner approval before any fix, staging, commit or push.

---

## Addendum: H-2 correction

H-2 was fixed after this review, at the owner's request.

- **Root cause.** `/reset-password` was wrapped in `guest()` (`GuestRoute`), which redirects authenticated customers. The success path also navigated to `/login`, which is guest-only too.
- **Fix:**
  - `apps/customer/src/App.tsx`: the guard is removed from `/reset-password` only.
  - `apps/customer/src/pages/auth/ResetPasswordScreen.tsx`: a signed-in customer returns to Profile with a success toast after resetting. Signed-out behaviour and token handling are unchanged.
  - Other guest-only and protected routes are untouched.
- **Tests.** `apps/customer/src/App.passwordReset.test.tsx` adds 12 routing tests: signed-out and signed-in valid links, missing token in both states, invalid token without session expiry, successful reset in both states, and the unchanged guest/protected redirects.
- **Results:**
  - Build passes (807.05 kB main chunk, same pre-existing warning).
  - Lint passes with 0 problems.
  - Tests pass: 45 files, 294 tests, 0 failures.
- **Still open:** C-1, H-1 and H-3 are backend issues; the saved-recipe and history migrations are pending locally. The remaining Medium and Low items are unchanged.
