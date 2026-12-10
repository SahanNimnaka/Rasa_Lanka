# RasaLanka 2.0 — Backend Integration Fixes and Recipe Data Readiness

**Date:** 2026-12-11
**Branch / base:** `main` at `8d66c1ff380771ef38c5f697d534ba3a821546a1` (1 commit ahead of `origin/main`)
**State:** all changes are in the working tree only. Nothing is staged, committed or pushed. The work is waiting for owner review.

**Status key:** **Complete** · **Partially complete** · **Blocked** · **Deferred** · **Requires owner approval**

## Final pre-commit review (2026-12-11)

This is an independent review of the whole working tree before commit. Nothing was staged, committed, pushed, merged or switched.

### Git status

| Check | Result |
|---|---|
| Branch | `main` |
| HEAD | `8d66c1ff380771ef38c5f697d534ba3a821546a1`, as expected |
| Remote | `main...origin/main [ahead 1]`. The customer-frontend commit is still unpushed. |
| Staged | Nothing |
| Unstaged | 19 modified files |
| Untracked | 12 new files: 7 listed individually plus 5 in `data/recipes/reports/import-readiness/` |
| Deleted | None |
| `git diff --check` | Clean |
| Unrelated modifications | None. Every change belongs to this milestone. |
| Secrets scan | Nothing found in the diff or new files. No credentials, tokens or keys appear in the changes. |
| `.env`, database files, backups, build output | None in the change set. `api/.env` is ignored by `api/.gitignore`, and `apps/customer/dist/` by `.gitignore`. The database backup is outside the repository. |
| Line endings | Preserved: LF files stay LF, and CRLF files (`openapi.yaml`, the inventory CSV) stay CRLF. Git prints "LF will be replaced by CRLF" warnings because `core.autocrlf=true`; these are normal for this checkout. |

**Modified (19):**

- `api/.env.example`
- `api/app/Http/Controllers/Api/V1/AuthController.php`
- `api/app/Http/Controllers/Api/V1/Customer/RecipeHistoryController.php`
- `api/app/Http/Controllers/Api/V1/Customer/SavedRecipeController.php`
- `api/app/Http/Controllers/Api/V1/RecipeController.php`
- `api/app/Http/Resources/Customer/RecipeHistoryResource.php`
- `api/app/Http/Resources/Customer/SavedRecipeResource.php`
- `api/app/Models/User.php`
- `api/app/Policies/RecipePolicy.php` *(review fix)*
- `api/app/Providers/AppServiceProvider.php`
- `api/config/app.php`
- `api/phpunit.xml`
- `api/tests/Feature/CustomerAccountLifecycleTest.php`
- `apps/customer/src/App.passwordReset.test.tsx`
- `apps/customer/src/pages/auth/ResetPasswordScreen.tsx`
- `data/recipes/reports/APPROVAL_HISTORY.md` *(inventory correction)*
- `data/recipes/reports/APPROVED_RECIPE_INVENTORY.csv` *(inventory correction)*
- `data/recipes/reports/APPROVED_RECIPE_INVENTORY.md` *(inventory correction)*
- `docs/api/openapi.yaml`

**New (12):**

- `api/app/Support/FrontendUrl.php`
- `api/tests/Feature/CustomerAuthEmailLinksTest.php`
- `api/tests/Feature/CustomerRecipeCategoryRegressionTest.php`
- `api/tests/Feature/PublicRecipeCatalogueSearchTest.php`
- `data/recipes/reports/import-readiness/`:
  - `README.md`
  - `RECONCILIATION_ALL_RECORDS.csv`
  - `RECIPE_READINESS_SUMMARY.csv`
  - `IMPORT_CANDIDATE_AUTHORITATIVE_744.csv`
  - `READINESS_STATISTICS.json`
- `docs/BACKEND_INTEGRATION_AND_DATA_READINESS_REPORT.md`
- `research/scripts/build_import_readiness.cjs`
- `research/scripts/lib/xlsx_sheet_reader.cjs`

### Review findings

| ID | Severity | Finding | Outcome |
|---|---|---|---|
| R-1 | **Medium** | **Public recipe detail used a weaker rule than the list.** `RecipePolicy::view()` allowed any row with `publication_status = 'published'`, even if `archived_at` was set. The list, `published()` scope and customer stores exclude such rows. The app always sets both fields together when archiving (`RecipeController@archive`), so the state needs a direct database edit to happen. | **Fixed.** The policy now also requires `archived_at === null`, the same rule as `scopePublished()`. Admin access is unchanged. A new test covers detail for archived, published-but-archived, draft and unpublished recipes, for guests and signed-in customers. It fails on the old policy (200) and passes now (403). |
| R-2 | Low | **Timing side channel in reset-request and resend.** The response text is identical now, but the email is sent synchronously only for existing (or unverified) accounts, so response time can differ measurably. | **Requires owner approval.** The fix is to queue these emails, which goes with the production mail decision (O-1). Not implemented. |
| R-3 | Low | **A missing `FRONTEND_URL` breaks registration.** The user row is saved, and then the verification email throws a 500. Failing loudly is intended, but the account is left half-registered. | **Deferred.** Add `FRONTEND_URL` to the deployment checklist (O-1). It is set locally and in `.env.example`. |
| R-4 | Low | **Session revocation on reset depends on the session driver.** It deletes rows from the `sessions` table, so it works only with `SESSION_DRIVER=database`, the current setting in `.env` and `.env.example`. Under another driver it would do nothing, silently. Admin `changePassword` makes the same assumption. | **Deferred.** Keep the database driver, or revisit if the driver changes. |
| R-5 | Low | **Frontend edge case after reset.** If the session were *not* revoked (see R-4), the signed-in customer would be sent from `/login` to `/home`, and the "signed out" notice would not appear. With the current configuration this cannot happen, and the E2E run confirmed revocation (401 after reset). | **Accepted.** No change. |
| R-6 | Low | **Old verification links stop working.** Links emailed before this change carry an absolute-URL signature, which no longer validates. They would have expired within 60 minutes anyway; customers can use resend. | **Accepted.** |
| R-7 | Low (pre-existing) | **Rolling back `seed_permissions` would remove every permission.** Its `down()` deletes all `permissions` and `role_permissions` rows, not just the ones it inserted. | **Deferred.** Do not roll back this migration on a database holding real grants. Not run. |
| R-8 | Info | **Large generated file.** `RECONCILIATION_ALL_RECORDS.csv` is about 2.3 MB. It contains only workbook-derived text and source URLs that are already in the repository's exports; no personal data. | **Owner choice:** commit it as evidence, or keep it generated-only. |
| R-9 | Info | `FrontendUrl::base()` accepts any valid URL scheme. The value comes only from server configuration. | **Accepted.** |

Reviewed and **no problem found**:

- **Reset URL:** built only from configuration and RFC 3986-encoded. The token never appears in API responses, and only its hash is stored.
- **Signed links:** signed relative to the path, with Laravel's check kept. The hash is compared with `hash_equals` against the current email. An unknown user returns the same 401 as an invalid link.
- **Reset behaviour:** a token works only once, and an expired token returns 401.
- **Account privacy:** reset-request and resend return one generic message each.
- **Saved and history lists:**
  - The category is present, with exact keys.
  - Lists are scoped to the owner (`where user_id = auth()->id()`), and a delete affects only the caller's rows.
  - Pagination is unchanged: 15 per page, same envelope.
  - Query count is fixed regardless of item count (tested).
  - Unpublished and archived recipes are hidden.
  - Store accepts only published recipes.
- **Public catalogue:**
  - The list uses `published()`, and detail is guarded by the R-1 fix.
  - Categories and ingredients expose no recipe rows.
  - Search binds its parameters and escapes wildcards; the SQL ran on PostgreSQL.
- **Frontend:**
  - The signed-out reset flow, invalid-token handling and guest-only routes are unchanged (12 routing tests).
  - The only change is post-reset navigation for signed-in customers.
  - The login, register, verify and resend screens are untouched.

### Database safety (re-verified, read-only)

**Backup:** `C:\Users\User\Documents\RasaLanka_DB_Backups\rasalanka_pre_20261211_migrations.dump`

- Outside the repository.
- 86,666 bytes; SHA-256 `528a2b8d51a1522fef939d787bd8b01005d112d72d37d28d4ebf0b1475c5469d`.
- `pg_restore -l` reports `dbname: rasalanka`, server 18.7, created 2026-12-11 02:46:18.
- It contains **none** of the four tables the migrations created, which proves it was taken before migrating.

**Target database:** `127.0.0.1:5433` / `rasalanka`, PostgreSQL **18.7**, runtime role `rasalanka_app`. The PostgreSQL 19 service on 5432 was not touched.

**Migration status:** the five migrations show `[3] Ran`, and none is pending. All five are additive (section 7).

**Structures:** as in section 9. In summary:

- `saved_recipes`: primary key, `saved_recipes_user_recipe_unique`, `saved_recipes_user_id_index`, and FKs to `users` and `recipes` (CASCADE / RESTRICT).
- `recipe_histories`: primary key, `recipe_history_user_viewed_index`, same FKs.
- `settings`: `settings_key_unique`; FK `updated_by` with SET NULL.
- `admin_recovery_codes`: `(user_id, used_at)` index; FK CASCADE.
- `users`: has the three `mfa_*` columns.
- `rasalanka_app`: SELECT, INSERT and DELETE on all four new tables.
- Seed data: 23 permissions and 44 role→permission rows. This is the approved matrix from the committed Step 4 work (`25e5b69`, `STEP_4_ADMIN_AUTHENTICATION_RBAC_REPORT.md`); applying it was this migration's purpose.

No destructive operation was run, either during the milestone or during this review.

### Test fixtures vs real database records

- **Automated test fixtures:** every PHPUnit recipe, user, saved or history row exists only in the throwaway in-memory SQLite database (`DB_CONNECTION=sqlite`, `:memory:` in `phpunit.xml`), and is created through `InteractsWithCatalog` and factories. Fixture titles such as "Fixture parippu recipe" are placeholders, not recipe content. Vitest uses mocked HTTP adapters.
- **Real local PostgreSQL records:**
  - 6 seeded categories (pre-existing).
  - 23 permissions and 44 role-permission rows (from the migration).
  - **One** customer, `e2e.journey.20261211@example.test` (id 11), created through the real registration API during the E2E run.
  - **0** recipes, **0** saved recipes and **0** history rows.

### Recipe data inventory correction

The contradiction is resolved:

- `APPROVED_RECIPE_INVENTORY.csv` read `status = "approve"` on all 47 rows, with no approver or date, since its first commit (`1c27c27`).
- It now reads `Not approved` on all 47 rows. A byte comparison, with line endings normalised, proves **no other value changed**.
- The correction is recorded in `APPROVED_RECIPE_INVENTORY.md` (under the companion-file line) and in `APPROVAL_HISTORY.md` §8. The original value stays in Git history.
- The reconciliation outputs were regenerated: inventory status `Not approved` ×47, 0 with an approver, 0 ready to import.
- The authoritative workbook hash is unchanged (`8c563c75…d6ff4`). No source data, workbook or reconciliation evidence was removed, and nothing was imported.

**Taxonomy (final, not reopened):** Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos map to Jackfruit; Dhal maps to Parippu. Fish and Rice are **not** canonical categories, and their historical records stay `EXCLUDED_OUT_OF_TAXONOMY`.

### Test results (rerun during this review)

| Check | Result |
|---|---|
| PHPUnit (`php artisan test`) | **250 passed, 985 assertions, 0 failed.** This includes the new R-1 detail test. |
| Laravel Pint (`--test`) | **Pass** |
| `composer validate --no-check-publish` | **Valid** |
| Vitest (PowerShell) | **45 files, 294 tests passed** |
| ESLint (`npm run lint`) | **Pass** |
| TypeScript and production build (`tsc -b && vite build`) | **Pass.** `index-*.js` is 807.03 kB (249.48 kB gzip); the existing >500 kB chunk warning is unchanged. `dist/` is git-ignored. |
| E2E (earlier, section 17) | 32/32 against the real server and PostgreSQL |
| E2E smoke after the review fixes | **7/7.** Categories (exactly the six), list search on PostgreSQL, detail of a missing recipe returns 404, the existing test account logs in, saved and history lists return 200, logout. No records created. |

### Remaining blockers and owner decisions

| Item | Status |
|---|---|
| Recipe release approval and expert or nutrition validation (0 of 47 approved; all 744 quantities pending expert validation) | **Requires owner approval.** Blocks import and any recipe journey. |
| Production email provider, queued mail (R-2), and `FRONTEND_URL` for each environment (R-3) | **Requires owner approval** |
| Whether admin accounts need a separate password-recovery workflow; today an admin can reset through the customer endpoint, and MFA still applies at admin login | **Requires owner approval** |
| Whether the performance findings justify new API endpoints (ingredient filter on `/recipes`, saved-IDs endpoint, public GET rate limit) | **Requires owner approval.** None implemented. |
| Registration-email enumeration (SEC-5) | **Requires owner approval** |
| Recipe media for customers | **Deferred** |
| Keep or remove the E2E test account | **Owner choice** |
| Commit `RECONCILIATION_ALL_RECORDS.csv` (R-8) | **Owner choice** |

The sections below are the original milestone report. Figures superseded by this review: tests are 250 / 985; there are 19 modified and 12 new files (31 in total); the inventory CSV has been corrected; the taxonomy is final.

## Summary

| Area | Status |
|---|---|
| Password-reset email opens the customer frontend (C-1) | **Complete** |
| Verification email opens the customer frontend (H-3) | **Complete** |
| Category in saved-recipe and history responses (H-1) | **Complete** |
| Pending migrations reviewed, backed up and applied | **Complete** |
| Database verified after migration | **Complete** |
| Recipe workbook reconciliation and import candidate | **Complete** (assessment) |
| Recipe import | **Requires owner approval.** Nothing imported; 0 of 47 recipes approved |
| Other review findings (search, scope, enumeration, URL config, eager loads, `base_servings`, unpublished items) | **Complete** |
| Performance endpoints (M-1, M-2), media, production mail | **Requires owner approval** |
| PHPUnit, Pint, `composer validate`, frontend tests, lint and build | **Complete.** All pass |
| End-to-end check against the real local backend | **Complete** for authentication and empty lists. Recipe journeys are **Blocked** because the catalogue has no data |

---

## 1. Starting Git status — Complete

| Check | Result |
|---|---|
| Branch | `main` |
| HEAD | `8d66c1ff380771ef38c5f697d534ba3a821546a1`, matching the brief |
| Working tree | Clean |
| Remote | `main...origin/main [ahead 1]`. The customer-frontend commit is not pushed. |
| Unexpected changes | None |

## 2. Architecture inspected — Complete

- **Runtime:** PHP 8.5.13 and Laravel Framework 13.45.0, which match decision P3-03.
- **Authentication:**
  - Sanctum stateful session authentication. Customer routes are under `auth:sanctum`, `EnforceAbsoluteSessionLifetime` and `customer.suspension`.
  - Admin authentication is a separate session flow with MFA. It was not changed.
- **Mail:**
  - Verification uses `User::sendEmailVerificationNotification()`, which sends the link with `Mail::raw`.
  - Password reset uses Laravel's `ResetPassword` notification through `Password::broker()`.
  - Locally `MAIL_MAILER=log`, so emails are written to `storage/logs/laravel.log`.
- **Customer lists:**
  - Controllers are `SavedRecipeController` and `RecipeHistoryController`.
  - Resources are `SavedRecipeResource` and `RecipeHistoryResource`.
  - Responses use the `ApiResponse::paginated` envelope.
- **Public catalogue:** `RecipeController@index` returns `RecipeSummaryResource`. `CaseInsensitiveSearch` already existed for ingredient search.
- **Database:**
  - The runtime connection is `pgsql`, connecting as `rasalanka_app` to `127.0.0.1:5433`, database `rasalanka`, PostgreSQL 18.7. This was verified through Laravel config without printing credentials.
  - Migrations run through `pgsql_migrator` as `rasalanka_migrator`, as in earlier steps.
  - Port 5432 belongs to the separate PostgreSQL 19 service. It was not touched.
- **Frontend contracts used** (unchanged):
  - `/reset-password?token&email`
  - `/verify-email/:id/:hash?expires&signature`
  - `GET /api/v1/auth/verify-email/{id}/{hash}?expires&signature`
  - "Email already verified." on the verify screen
  - The saved and history item shape

## 3. Password reset — Complete

**Problem (C-1).** The reset email linked to `http://localhost:8000/api/v1/auth/password/reset?...`. That route accepts only POST, so opening the link returned 405.

**Fix:**

- `config/app.php` adds `frontend_url => env('FRONTEND_URL')`. There is **no default**, so no environment silently falls back to a development host.
- `api/.env.example` documents `FRONTEND_URL=http://localhost:5173`, and the local `.env` received the same key.
- `phpunit.xml` uses `https://customer.rasalanka.test`.
- New `app/Support/FrontendUrl.php` builds `{FRONTEND_URL}/reset-password?token=…&email=…` with RFC 3986 encoding. It throws if `FRONTEND_URL` is missing or invalid, rather than emailing a broken link.
- `AppServiceProvider` registers `ResetPassword::createUrlUsing(...)` with that builder. The existing broker, notification and endpoints are reused.
- A successful reset now also does two things:
  - rotates `remember_token`
  - deletes the account's rows in `sessions`

  This implements approved policy **P3-06** (revoke sessions on password change). Without it, anyone holding an old session stayed signed in after a reset.
- The reset-request response is now always the generic message. Previously "Password reset link sent." revealed that the account existed (S-4).

**Frontend follow-up (necessary, minimal).** Because a reset now ends the session, `ResetPasswordScreen` behaves as follows for a signed-in customer:

1. It refreshes auth state; `/auth/me` returns 401 and clears local state.
2. It sends the customer to `/login` with the notice "Your password has been reset and you have been signed out…".

The signed-out flow is unchanged. The regression test was updated to match.

**Tests** (`tests/Feature/CustomerAuthEmailLinksTest.php`, 11 reset tests):

- The URL points at the frontend reset screen.
- The origin comes from configuration.
- The email address is encoded.
- A missing `FRONTEND_URL` fails.
- The emailed token resets the password and ends sessions.
- A token cannot be reused.
- An invalid token returns 401 and leaves the password unchanged.
- An expired token returns 401.
- An invalid new password returns 422, and the token remains usable.
- No token appears in responses, and the response does not reveal whether the account exists.
- A throttled request still returns the generic message.

## 4. Email verification — Complete

**Problem (H-3).** The verification email linked straight to the API, so the customer saw raw JSON.

**Fix:**

- `User::sendEmailVerificationNotification()` signs `verification.verify` **relative to the path** (`URL::temporarySignedRoute(..., absolute: false)`), with a 60-minute expiry.
- It then emails `{FRONTEND_URL}/verify-email/{id}/{hash}?expires=…&signature=…` via `FrontendUrl::verifyEmail()`. The `expires` and `signature` values are taken unchanged from the signed URL.
- `AuthController@verifyEmail` validates with `hasValidSignature(false)`. Laravel's signed-URL check is kept. Path-relative signing means the link stays valid whichever host the customer app uses to reach the API (for example `localhost` or `127.0.0.1`).
- Defence in depth: after the signature check, the hash is compared with `sha1(current email)` using `hash_equals`.
  - A link issued before an email change returns 401.
  - An unknown user ID also returns 401, the same as an invalid link. It previously returned 404.
- The resend response is now one generic message for unknown, unverified and already-verified addresses (S-5). Only unverified accounts are emailed.
- The verify endpoint still returns "Email already verified." on a second use. This does not enumerate accounts, because it requires a valid signed link, and the frontend relies on it.
- No session is required for verification, and none is created.

**Tests** (10 verification tests in the same file):

- The email link format is checked.
- The emailed link verifies the account without a session.
- Verification works through any API host.
- A changed signature returns 401.
- A changed expiry returns 401.
- An expired link returns 401.
- A link issued before an email change returns 401.
- An already-verified account gets the already-verified message.
- Resend sends a fresh frontend link that verifies.
- Resend gives one answer and emails only unverified accounts.

Six existing tests in `CustomerAccountLifecycleTest` were updated to the new contract: path-relative signatures, the generic resend and reset-request messages, and 401 for an unknown user.

## 5. Saved-recipe fix — Complete

**Root cause (H-1).** `new CategoryResource($this->whenLoaded('recipe.category'))` always dropped `category`, because `whenLoaded()` does not resolve a nested path.

**Fix.** `category` is now read through the loaded recipe: `whenLoaded('recipe', fn () => … new CategoryResource($this->recipe->category))`.

The shape is `{id, slug, name, description, sort_order}`, as the frontend expects. Other behaviour:

- `with('recipe.category')` eager loading is kept.
- Pagination is unchanged (`paginate(15)`, same envelope).
- Ownership scoping is unchanged.

**Also fixed:**

- `base_servings` now uses `DecimalString::format`, so `"4.000"` becomes `"4"`, matching the catalogue (L-9).
- The index now applies `whereHas('recipe', published())`, so recipes unpublished or archived after saving are hidden (S-7). The rows are kept and reappear if the recipe is republished.

## 6. History fix — Complete

`RecipeHistoryResource` and `RecipeHistoryController` received the identical fixes.

**Regression tests** (`tests/Feature/CustomerRecipeCategoryRegressionTest.php`, 11 tests, each run for both lists):

- The category is present, with exact keys and the correct slug.
- `base_servings` is normalised.
- Filtering by `category.slug` works for all six categories, the same way the frontend filters.
- Store responses include the category.
- Unpublished and archived recipes are hidden, and their rows are kept.
- Pagination returns 15 + 2 items, and lists are scoped to the owner.
- The query count does not grow with the number of items (no N+1).

**Proof the test catches the bug:** run against the old `SavedRecipeResource`, the category test fails. It passes with the fix.

## 7. Migration review — Complete

All five pending migrations were read before running.

| Migration | What it does | Additive? |
|---|---|---|
| `2026_12_09_130000_add_mfa_to_users` | Adds nullable or defaulted `mfa_secret`, `mfa_enabled` and `mfa_confirmed_at` to `users`; creates `admin_recovery_codes` | Yes |
| `2026_12_09_130001_seed_permissions` | `insertOrIgnore` of 23 permission keys and the role→permission map for the existing `super_admin`, `content_admin` and `support_admin` roles (all present) | Yes (inserts only) |
| `2026_12_10_000000_create_saved_recipes_table` | New table with foreign keys and a unique `(user_id, recipe_id)` | Yes |
| `2026_12_10_000000_create_settings_table` | New table | Yes |
| `2026_12_10_000001_create_recipe_history_table` | New `recipe_histories` table with foreign keys and a `(user_id, viewed_at)` index | Yes |

**Preconditions met:**

- **Target is unambiguous:** `127.0.0.1:5433/rasalanka`, PostgreSQL 18.7.
- **All five migrations are additive.**
- **Privileges carry over:** the migrator's default privileges already grant `rasalanka_app` `arwd` on new tables and `rwU` on sequences.
- **Recovery path:** a backup was taken first (section 8).

The migrations add admin MFA, permission and settings schema, not just customer tables. That schema was already in the committed codebase and is used by existing admin code and tests. Applying it changed no admin behaviour.

## 8. Migration execution — Complete

1. **Backup.** Taken with `pg_dump` 18.7 in custom format, as `rasalanka_migrator`. The password was read from `.env` by a script and never printed.
   - File: `C:\Users\User\Documents\RasaLanka_DB_Backups\rasalanka_pre_20261211_migrations.dump` (86,666 bytes), outside the repository.
   - `pg_restore -l` lists 23 table-data entries, so the archive is readable.
2. **Run.** `php artisan migrate --database=pgsql_migrator --force`, not `fresh` and not a rollback. All five migrations ran as batch 3.
3. **Not run:** `migrate:fresh`, `db:wipe`, reset, rollback, drop or truncate.

**How to restore if ever needed:**

```
pg_restore --clean --if-exists -d rasalanka <file>
```

Run it as the migrator role, and only with owner approval.

## 9. Database verification — Complete

Read-only checks after migration:

| Object | Result |
|---|---|
| `saved_recipes` | Columns as designed. `saved_recipes_user_recipe_unique` and user index present. FKs to `users` and `recipes`: ON DELETE CASCADE, ON UPDATE RESTRICT. |
| `recipe_histories` | `recipe_history_user_viewed_index` present. Same two FKs: CASCADE / RESTRICT. |
| `settings` | `settings_key_unique`. FK `updated_by` → `users` ON DELETE SET NULL. |
| `admin_recovery_codes` | `(user_id, used_at)` index. FK to `users` ON DELETE CASCADE. |
| `users` | `mfa_secret`, `mfa_enabled` and `mfa_confirmed_at` present |
| App-role privileges | `rasalanka_app` has SELECT, INSERT and DELETE on all four new tables |
| Seeded data | 23 permissions; 44 role→permission rows |

**Row counts after migration:**

| Table | Rows |
|---|---:|
| `users` | 0 |
| `recipes` | 0 |
| `recipe_categories` | 6 |
| `saved_recipes` | 0 |
| `recipe_histories` | 0 |

The end-to-end check later added one user (section 17).

## 10. Workbook sources — Complete

| Set | Location | Recipes | Rows | Status |
|---|---|---:|---:|---|
| **Authoritative Phase 2 source** | `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`, sheet `All_Recipes_ML_Dataset` | 47 | 744 | SHA-256 `8C563C75…D6FF4`, re-verified unchanged. Read from an unzipped scratch copy. |
| Historical consolidated: All Ingredients | `Sri_Lankan_Recipes_All_Ingredients.xlsx` (via `research/datasets/workbook-exports`) | 59 | 889 | Superseded |
| Historical consolidated: master | normalized `Recipe_Ingredients` + `Recipes` + `Recipe_Sources` + `Issues_Log` exports | 59 | 889 | Superseded |
| Historical category workbooks | 8 × `*_Recipes_Final_Completed.xlsx` | 20 | 337 | Superseded |

The audit's starting figures were confirmed:

- The category workbooks hold 20 recipes and 337 rows.
- The consolidated workbooks hold 59 recipes and 889 rows.
- The two sets do not reconcile.

`RECIPE_WORKBOOK_AUDIT_REPORT.md` is itself marked as a historical snapshot. The controlled source is the 47/744 workbook. The original `.xlsx` files under `C:\Users\User\Documents\FYP\` were not needed and were not opened. The repository's JSON exports of them were used instead.

**DATA-11 / P3-10 (owner-approved) governs quantities:**

- Preserve the exact original quantity text, unit and source.
- Parse only where evidence supports it.
- Never invent, midpoint or silently convert.

## 11. Reconciliation — Complete

Outputs are in `data/recipes/reports/import-readiness/`, generated by `research/scripts/build_import_readiness.cjs` (read-only):

- `RECONCILIATION_ALL_RECORDS.csv`: **all 2,859 records**, with workbook, sheet, row, recipe ID, title, category, ingredient, original quantity and unit (verbatim), source, conflicts, validation status and import readiness.
- `RECIPE_READINESS_SUMMARY.csv`: one row per recipe per set.
- `READINESS_STATISTICS.json`

**Findings:**

- **Authoritative vs historical master (59).**
  - All 47 authoritative IDs are in the 59, with identical titles, ingredient-row counts and source URLs.
  - The 12 extra IDs are exactly the 12 listed on the workbook's `Removed_Recipes` sheet: `BRI-011`, `CHI-002`, `DHA-008`, `RIC-001`–`RIC-009`.
  - All Ingredients (59) and the master (59) have the same IDs.
- **Authoritative vs category workbooks.**
  - 13 of the 20 category IDs appear among the 47.
  - **10 of those 13 have different titles**: CHI-001, JAC-001, JAC-002, POT-001–POT-005, PUM-001 and PUM-002.
  - 10 have different source URLs and 8 have different ingredient-row counts.
  - They share an ID but are not shown to be the same recipe. Identity must not be inferred from the ID.
  - The other 7 category IDs are not in the 47: CHI-002 (removed), FIS-001–003, PAR-001, PAR-002 and POL-001.
- **Category mapping.**
  - All 47 authoritative recipes map to the six approved categories: Brinjal 10 · Chicken 7 · Jackfruit 8 · Parippu 7 (source label "Dhal") · Potato 8 · Pumpkin 7.
  - Historical Fish (3) and Rice (9) recipes fall outside the six and are excluded, never auto-mapped.
  - `POL-001` maps to Jackfruit by the approved rule, but it is not an authoritative record.
  - The `PumpkinXML__*` export is byte-for-byte identical to `Pumpkin__*` and is counted once.

## 12. Import readiness — Requires owner approval

| Record set | Readiness | Rows |
|---|---|---:|
| Authoritative (47 recipes) | `CANDIDATE_BLOCKED_PENDING_APPROVAL` | 744 |
| Historical All Ingredients | `EXCLUDED_NOT_AUTHORITATIVE_SOURCE` 779 · `EXCLUDED_OUT_OF_TAXONOMY` 110 | 889 |
| Historical master | `EXCLUDED_NOT_AUTHORITATIVE_SOURCE` 779 · `EXCLUDED_OUT_OF_TAXONOMY` 110 | 889 |
| Historical category workbooks | `EXCLUDED_NOT_AUTHORITATIVE_SOURCE` 290 · `EXCLUDED_OUT_OF_TAXONOMY` 47 | 337 |
| **Ready to import** | | **0** |

**Import candidate:** `IMPORT_CANDIDATE_AUTHORITATIVE_744.csv`.

- It maps the 744 authoritative rows to the existing Step 2 columns: `recipes.*`, `recipe_sources.*` and `recipe_ingredients.*`.
- Text is copied verbatim.
- `quantity_kind` is `unparsed` and the numeric fields are empty.
- Recipes are `draft` / `unreviewed`, and `rights_status` is `unreviewed`.

**No import was run, because there is no approval evidence:**

- `APPROVED_RECIPE_INVENTORY.md` records **0 approved for release**.
- DATA-02 is limited to preservation and structural validation.
- P3-12 forbids import until source mappings and the release scope are approved.

The customer-facing dataset is unchanged: 0 recipes.

## 13. Data issues remaining — Requires owner approval

**In the authoritative 47:**

- **Approved quantities.** All 744 rows hold the placeholder "Pending expert validation" (DATA-11). No expert-approved quantities exist.
- **Quantity text** (verbatim; classified only, not converted):

  | Pattern | Rows |
  |---|---:|
  | Numeric | 472 |
  | Fraction | 153 |
  | Range | 50 |
  | Number with words | 26 |
  | Qualitative ("to taste" and similar) | 30 |
  | No number | 13 |

- **Yields and times.** 5 recipes have an **estimated (assumed) yield** and 8 have **estimated times**, both recorded in `Data_Quality_Status`.
- **Sources.** 18 recipes have a source classified as **Conflicting**, and 30 have open recipe-specific content gates (P2-01, P2-07, P2-10, P2-11 and others). The global gates P2-13 (release) and P2-14 (change authorisation) apply to all 47.

**Governance inconsistency (resolved 2026-12-11; see the pre-commit review above).** `APPROVED_RECIPE_INVENTORY.csv` has `status = "approve"` on all 47 rows with a blank approver and date, while `APPROVED_RECIPE_INVENTORY.md` says the CSV is "all `status = Not approved`".

- The CSV value is **not** treated as approval evidence.
- **Resolved:** the CSV now reads `Not approved` on all 47 rows, and the correction is recorded in `APPROVAL_HISTORY.md` §8.

**In the historical sets:** the historical master's `Issues_Log` has 20 open issues, touching 31 of its recipes. These apply to historical records only.

## 14. Additional fixes — Complete

| Finding | Fix |
|---|---|
| M-3 Case-sensitive public search | `RecipeController@index` uses the existing `CaseInsensitiveSearch` over `coalesce(display_title,'') \|\| ' ' \|\| source_title`. It matches `lower(...) like ? escape '\'` and works the same on PostgreSQL and SQLite. Confirmed running on PostgreSQL end-to-end. |
| S-6 LIKE wildcards | `%` and `_` in the search term are escaped, so they are matched literally. |
| M-4 Public index without `published()` | Uses `->published()`, so archived recipes are excluded. The detail policy was aligned with the same rule during the pre-commit review (R-1). |
| L-10 Heavy eager loads | The index loads only `category`, which is all the summary resource reads. |
| — `per_page` | Now bounded to 1–100. Before, `per_page=0` or a negative value was passed through to the paginator. |
| M-5 `frontend_url` 3000 vs 5173 | `FRONTEND_URL` is required config with no default. Set locally to `http://localhost:5173`. |
| S-4 / S-5 Enumeration | Generic reset-request and resend responses (sections 3–4) |
| S-7 / L-9 | Sections 5–6 |
| M-6 Log mailer | Local `log` mailer kept on purpose. Local mail stays separate from production; see section 21. |
| OpenAPI | `docs/api/openapi.yaml` updated for verify (frontend link format, `expires` and `signature` parameters, 401 instead of 404), resend, reset-request and reset (session revocation). No YAML parser is installed, so it was checked structurally (no tabs, consistent indentation, CRLF preserved). |
| Search behaviour | The one documented behaviour change is that the public search now matches case-insensitively, as the OpenAPI already stated. No response contract changed except the messages and status codes above. |

## 15. Security findings

| ID | Finding | Status |
|---|---|---|
| SEC-1 | Reset and verification links no longer expose the API, and are built only from configured origins | **Complete** |
| SEC-2 | Reset-request and resend no longer reveal whether an account exists or its state | **Complete** |
| SEC-3 | A password reset now ends existing sessions and rotates `remember_token` (P3-06) | **Complete** |
| SEC-4 | Verification also checks the hash against the current email, so stale links fail | **Complete** |
| SEC-5 | **Registration still reveals existing emails** (422 "taken"), and login says "not verified" after a correct password. Both are standard UX trade-offs. Changing them would change the approved flow. | **Requires owner approval** |
| SEC-6 | **The public reset endpoint also serves admin accounts** (owner decision: a separate admin recovery workflow?). An admin who requests a reset gets a customer-frontend link and can reset there. Admin login still requires MFA, so this is not an MFA bypass. Restricting reset to `role = customer` is a business-rule change. | **Requires owner approval** |
| SEC-7 | The local `log` mailer writes reset tokens and verification signatures to `storage/logs/laravel.log`. This is acceptable locally only. Production must use a real mailer (section 21). | **Deferred** (production) |
| SEC-8 | The reset token stays in the browser URL/history (S-1, frontend, Low) | **Deferred** |
| SEC-9 | Public catalogue GETs have no rate limit (context for M-1) | **Requires owner approval** |

No credentials, tokens or `.env` contents were printed or written to any file in the repository. The backup holds data, so it is kept outside the repository.

## 16. Automated tests — Complete

| Suite | Result |
|---|---|
| PHPUnit (`php artisan test`) | **250 passed, 985 assertions, 0 failed** (after the review). The baseline was 210; 40 new tests: 21 email links, 11 saved/history regression, 8 catalogue search and detail. |
| Pint (`vendor/bin/pint --test`) | **Pass** |
| `composer validate --no-check-publish` | **Valid** |
| Frontend Vitest (PowerShell) | **45 files, 294 tests passed.** One reset test was rewritten for session revocation. |
| Frontend lint (`npm run lint`) | **Pass**, 0 problems |
| Frontend build (`tsc -b && vite build`) | **Pass.** PWA generated. The existing chunk-size warning is unchanged. |

**Limitations:**

- PHPUnit runs on in-memory SQLite. SQLite `LIKE` is already case-insensitive for ASCII, so the case-insensitivity tests do not discriminate there.
- Case-insensitive search on PostgreSQL was therefore confirmed by the end-to-end run, which executed the new search SQL against PostgreSQL. It could not be confirmed with result rows, because the catalogue is empty.

## 17. End-to-end results — Partially complete

These checks ran against `php artisan serve` (127.0.0.1:8000) and the real PostgreSQL database. Requests matched the customer app's: Origin `http://localhost:5173`, XSRF cookie and header, same paths and payloads. Links were read from the local mail log, and tokens and signatures were never printed.

**Result: 32 of 32 checks passed.** A first run stopped after 6 checks because of a bug in my log-parsing script: it decoded `=17…` as quoted-printable, but the log is not quoted-printable. That run had already registered the test account, so the corrected rerun reused the account rather than creating another. The final login first returned 429 because the login rate limiter had been triggered by repeated runs from one IP, which is correct throttling. It passed after the throttle window.

| Journey | Result |
|---|---|
| `GET /categories` | 6 categories |
| `GET /recipes?search=CURRY%_&per_page=0` | 200 on PostgreSQL (escaped, case-insensitive SQL); `per_page` bounded to 1; 0 recipes |
| Register → email | The link is `http://localhost:5173/verify-email/{id}/{hash}?expires&signature`, with no API link in the email |
| Login before verifying | 403 "not verified" |
| Tampered signature | 401 |
| Verify via `localhost:8000` (frontend host) | 200 "Email verified successfully."; a second use returns "Email already verified." |
| Resend (verified vs unknown address) | Identical generic responses; no email sent |
| Login, `/auth/me` | 200 |
| `GET /saved-recipes`, `GET /recipe-history` | 200, empty, paginated, against the newly migrated tables |
| `POST /saved-recipes` | 422: no recipe exists |
| Reset-request (known vs unknown) | Identical responses; the token does not appear in the response |
| Reset email | `http://localhost:5173/reset-password?token&email`, with the email address matching |
| Reset with an invalid token / a weak password | 401 / 422 |
| Reset with the emailed token | 200. The old session gets 401 (revoked). Reusing the token gives 401. The old password fails and the new one logs in. |

**Data created:** one real account, `e2e.journey.20261211@example.test` (user id 11). It is verified, its password was changed, and it is signed out. It was created through the normal registration flow; no records were inserted directly. It was not deleted, so as to avoid destructive operations. The owner may keep it as a test account or remove it.

**Blocked:** saving or viewing a recipe, and the category filter with real items, because the catalogue has 0 recipes and import is not approved.

**Not exercised:** clicking through the React screens in a browser. The frontend side is covered by its test suite against the same contracts.

## 18. Frontend compatibility — Complete

- Reset and verify links match the existing routes and query names. No route changes were needed.
- The verify screen's "Email already verified." branch still works.
- The resend screen has a branch for "Email already verified." that the backend no longer sends. It now always shows its existing generic sentence. This branch is harmless dead code (S-3) and was left in place to avoid unnecessary frontend changes.
- `category` is now present in saved and history items. The frontend fixtures always included it (L-5), and they now match the real API.
- The only frontend change is post-reset navigation for signed-in customers (section 3), required by session revocation.

## 19. Files

**Modified (15 at milestone; 19 after the review, which adds `api/app/Policies/RecipePolicy.php` and the three inventory files):**

- `api/.env.example`: adds `FRONTEND_URL`.
- `api/app/Http/Controllers/Api/V1/AuthController.php`: relative-signature verify with hash check; generic resend and reset-request responses; sessions revoked on reset.
- `api/app/Http/Controllers/Api/V1/Customer/RecipeHistoryController.php`: `published()` filter.
- `api/app/Http/Controllers/Api/V1/Customer/SavedRecipeController.php`: `published()` filter.
- `api/app/Http/Controllers/Api/V1/RecipeController.php`: `published()`, case-insensitive escaped search, slim eager load, bounded `per_page`.
- `api/app/Http/Resources/Customer/RecipeHistoryResource.php`: category and `base_servings`.
- `api/app/Http/Resources/Customer/SavedRecipeResource.php`: category and `base_servings`.
- `api/app/Models/User.php`: frontend verification link.
- `api/app/Providers/AppServiceProvider.php`: `ResetPassword::createUrlUsing`.
- `api/config/app.php`: `frontend_url`.
- `api/phpunit.xml`: test `FRONTEND_URL`.
- `api/tests/Feature/CustomerAccountLifecycleTest.php`: updated to the new contract.
- `apps/customer/src/pages/auth/ResetPasswordScreen.tsx`: post-reset sign-out navigation.
- `apps/customer/src/App.passwordReset.test.tsx`: test for the above.
- `docs/api/openapi.yaml`: lifecycle contract.

**New:**

- `api/app/Support/FrontendUrl.php`
- `api/tests/Feature/CustomerAuthEmailLinksTest.php`
- `api/tests/Feature/CustomerRecipeCategoryRegressionTest.php`
- `api/tests/Feature/PublicRecipeCatalogueSearchTest.php`
- `research/scripts/build_import_readiness.cjs`
- `research/scripts/lib/xlsx_sheet_reader.cjs`
- `data/recipes/reports/import-readiness/`: `README.md`, `RECONCILIATION_ALL_RECORDS.csv`, `RECIPE_READINESS_SUMMARY.csv`, `IMPORT_CANDIDATE_AUTHORITATIVE_744.csv`, `READINESS_STATISTICS.json`
- `docs/BACKEND_INTEGRATION_AND_DATA_READINESS_REPORT.md` (this report)

**Outside Git:**

- Local `api/.env`: added `FRONTEND_URL=http://localhost:5173`. The file is git-ignored.
- Database backup in `C:\Users\User\Documents\RasaLanka_DB_Backups\`.

## 20. Blockers

| Blocker | Effect | Status |
|---|---|---|
| No owner release approval for any recipe (0 of 47), plus open content gates and the quantity placeholder | No import, so no recipes in the catalogue | **Requires owner approval** |
| Empty catalogue | Saved, history, recipe detail and category filter can't be shown with real items end to end | **Blocked** (by the above) |
| Production mail provider not chosen | Emails are not delivered outside the local log | **Requires owner approval** |

## 21. Owner decisions

1. **Recipe release and import.** Approve the release scope and the import mapping in `IMPORT_CANDIDATE_AUTHORITATIVE_744.csv` (P2-13, P2-14, P3-12). The current candidate is draft, unreviewed and unparsed.
2. ~~**Inventory CSV.**~~ **Resolved 2026-12-11:** all 47 rows now read `Not approved`.
3. **Category-workbook identity.** Confirm that the 10 shared-ID, different-title category recipes are *not* the authoritative recipes, which is the current treatment. Decide whether PAR-001, PAR-002 and POL-001 should ever enter the source.
4. ~~**Taxonomy.**~~ **Final:** Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Fish and Rice are not canonical; the historical eight-category text is not reopened.
5. **Production mail.** Choose a provider and its `MAIL_*` settings, and set `FRONTEND_URL` per environment (P3-05). Local stays on the `log` mailer.
6. **SEC-5 / SEC-6.** Decide on registration-email enumeration, and on whether admin accounts may use the customer reset endpoint.
7. **Performance (M-1, M-2).** Approve new API surface: an ingredient filter on `/recipes` and a saved-IDs (or `is_saved`) endpoint, plus a rate limit for public GETs. No endpoints were invented.
8. **Media.** Customer recipe media (R2/Stream per P3-11) has no customer API yet. The app shows placeholders.
9. **E2E test account.** Keep or remove `e2e.journey.20261211@example.test`.

## 22. Next milestone

1. Owner review of this working tree, then approval to commit. Suggested message: `fix(api): frontend auth links, customer list categories and catalogue search`.
2. Owner decisions 1–4. Then a supervised, transactional import of the approved subset from the candidate file, as draft and unpublished, with publication as a separate step.
3. Once some recipes are published, run the remaining end-to-end journeys: save and unsave, history, category filter, search on real titles.
4. Choose a production mailer and set `FRONTEND_URL` for deployment.
5. Optional frontend follow-ups: S-1 (strip the token from the URL), S-2 (clear `sessionStorage` on logout), L-1, and removing the dead "already verified" resend branch.
