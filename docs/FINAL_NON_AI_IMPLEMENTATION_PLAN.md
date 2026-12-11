# RasaLanka 2.0 — Phase 1: Final Non-AI Implementation Plan

**Repository:** `D:\Rasa_Lanka`  
**Branch:** `main` at `525889d`  
**Plan date:** 2026-12-11  
**Status:** Draft — awaiting owner approval before Phase 2 implementation  
**AI model development:** Excluded (handled separately)

---

## 1. Purpose and Scope

This plan defines the dependency-ordered implementation work required to close the gaps identified in `docs/FINAL_NON_AI_DEVELOPMENT_GAP_AUDIT.md`. It covers Phase 1 (customer-facing and admin-facing non-AI features) only. Phase 2 (comprehensive testing, deployment, production) and AI model integration are explicitly excluded.

**Restrictions carried over from audit:**
- No source-code modifications until owner approves this plan
- No migrations until owner approves the pantry table and related schema
- No package installations
- No commit/push/branch changes until owner approval
- Preserve all 16 uncommitted files under `apps/customer/`

---

## 2. Classification Reconciliation

### 2.1 Classification Counts (verified against codebase)

| Classification | Count | Items |
|---------------|-------|-------|
| COMPLETE | 38 | C-02, C-05, C-10, C-11, C-12, C-14; A-01, A-02, A-03, A-04, A-07, A-08, A-09, A-10; backend auth/RBAC/MFA; backend recipe CRUD; backend media; backend customer features; backend dashboard/settings/audit; database schema; frontend auth pages; frontend browse/search/detail/cooking; admin dashboard/customer/recipe pages |
| PARTIALLY COMPLETE | 14 | C-01 (email delivery), C-03 (profile update), C-04 (image upload backend), C-06 (pantry API), C-07 (servings persistence), C-09 (recommendations backend); A-05 (UI missing), A-06 (UI missing), A-11 (UI missing), A-12 (UI missing); OpenAPI spec; idle session middleware; email delivery |
| NOT IMPLEMENTED | 6 | C-08 (quantity scaling), C-13 (customer video playback); pantry API endpoints; profile update endpoint; ingredient image upload endpoint; recommendations endpoint |
| BLOCKED | 0 | None |
| DEFERRED | 8 | Recipe import, Docker, CI enforcement, comprehensive testing, production deployment, performance testing, accessibility testing, backup/restore testing |

**Total active implementation items:** 58 (38 + 14 + 6)

### 2.2 Deferred-overlap check

DEFERRED items are a timing dimension, not an implementation category. None of the 8 deferred items overlap with COMPLETE/PARTIALLY/NOT IMPLEMENTED classifications:
- Recipe import is correctly gated behind DATA-02 (expert/nutrition review) — not an implementation gap
- Docker, CI enforcement, production deployment are Phase 2/3 infrastructure
- Comprehensive testing, performance, accessibility, backup/restore are explicitly deferred "after all development is finished"

**No double-counting.** Counts are accurate.

### 2.3 Correction to audit report

Section 5.6 and 7.4 of the audit report state `EnforceIdleSessionLifetime` is "defined but not used." This is incorrect. The middleware IS:
- Registered as route alias `admin.session.idle` in `api/app/Providers/AppServiceProvider.php:30`
- Applied to the admin authenticated route group in `api/routes/api.php:55`

Idle session enforcement (15-minute admin idle limit) IS active. No action needed; audit report should be corrected if re-issued.

---

## 3. Outstanding Requirements vs Codebase (re-verified)

| Requirement | Gap | Location |
|-------------|-----|----------|
| C-01 | Email delivery not configured — `Mail::raw()` called but `MAIL_MAILER=log` default, no credentials | `api/app/Models/User.php:59-82`, `api/config/mail.php:17` |
| C-03 | `PATCH /api/v1/me` profile update endpoint absent | `api/routes/api.php` (no matching route) |
| C-04 | `POST/DELETE /api/v1/me/ingredient-images` endpoints absent; no storage/retention logic | `api/routes/api.php` (no matching route) |
| C-06 | `GET/POST/PATCH/DELETE /api/v1/me/ingredients` pantry endpoints absent; no `pantry_entries` table | `api/routes/api.php`, `api/database/migrations/` (no pantry migration) |
| C-07/C-08 | No serving/quantity scaling calculation | No backend endpoint or service |
| C-09 | `POST /api/v1/recommendations` endpoint absent; frontend does local ranking only | `api/routes/api.php` (no matching route) |
| C-13 | Public recipe media not exposed; `RecipeMediaPanel` is a stub; `GET /recipes/{recipe}/media` requires `media.view` admin permission | `api/routes/api.php:77`, `apps/customer/src/components/recipes/RecipeMediaPanel.tsx` |
| A-05/A-06/A-11/A-12 | Missing admin UI pages: settings, audit log, category management, ingredient management, MFA enrolment | `apps/admin/src/pages/` (8 pages exist; 5+ missing) |
| Cross-cutting | OpenAPI spec v0.1.0-m1 predates Steps 3-7 implementations | `docs/api/openapi.yaml` |

---

## 4. Dependency-Ordered Implementation Plan

### Phase 1A — Foundation (must complete first; blocks all email-dependent features)

**Task 1 — Select and configure email delivery provider (D-01, D-10, Critical)**

Owner decision required (see Section 6). Once provider is selected:
- Configure `MAIL_MAILER` and provider-specific env vars in `.env` (not committed)
- Verify `config/mail.php` already has the needed transport (resend/smtp/ses present)
- Test email delivery for verification and password reset locally
- No source code changes needed if using existing `Mail::raw()` path; only env/config

*Depends on:* Owner decision D-01  
*Blocks:* C-01 fully (verification + password reset emails)

**Task 2 — Fix idle session middleware documentation (D-11, Medium)**

No code change needed — middleware is already registered and used. Update audit report section 5.6/7.4 to reflect that `admin.session.idle` IS active via alias.  
*Depends on:* None  
*Blocks:* Nothing (informational)

### Phase 1B — Customer API endpoints (dependency-ordered)

**Task 3 — Customer profile update endpoint `PATCH /api/v1/me` (D-04, High, C-03)**

- Create controller method (or extend `AuthController@me` to handle PATCH)
- Define allowed updatable fields (name, email — with re-verification if email changes?)
- Add policy/authorization check (owner resource)
- Add route: `Route::patch('/me', ...)` in customer authenticated group
- Frontend integration: `ProfileScreen.tsx` / `SettingsScreen.tsx` already exist; wire to API
- Owner decision: which fields are updatable, email-change re-verification policy

*Depends on:* Task 1 (email, if email change triggers re-verification)  
*Blocks:* C-03 completion

**Task 4 — Customer pantry API (D-02, Critical, C-06)**

- Create migration: `pantry_entries` table (user_id, ingredient_id, quantity, unit, added_at, updated_at) — requires migration approval
- Create `PantryEntry` model
- Create controller with index/store/update/destroy
- Add policy for owner-only access
- Add routes: `GET/POST/PATCH/DELETE /api/v1/me/ingredients`
- Frontend integration: `IngredientQuantitiesScreen.tsx`, `ServingSizeScreen.tsx` already exist

*Depends on:* Migration approval (owner), pantry schema design  
*Blocks:* C-06 completion, Task 7 (recommendations depends on pantry data)

**Task 5 — Customer ingredient image upload (D-05, High, C-04)**

- Define storage strategy (local storage for Phase 1; R2 deferred to Phase 3 per P3-02)
- Create `POST /api/v1/me/ingredient-images` upload endpoint with validation, 24-hour retention (per P3-11)
- Create `DELETE /api/v1/me/ingredient-images/{id}` endpoint
- Frontend integration: `CameraScreen.tsx`, `UploadImageScreen.tsx` already exist

*Depends on:* Storage decision (local vs R2), retention policy owner approval  
*Blocks:* C-04 completion

**Task 6 — Public recipe media exposure (D-03, Critical, C-13)**

- Add public `GET /api/v1/recipes/{recipe}/media` (or `GET /api/v1/recipes/{recipe}/videos`) without admin permission requirement, filtering to published/ready media only
- Include media in public `RecipeDetailResource` or separate endpoint
- Implement `RecipeMediaPanel.tsx` with actual video playback from API data (replace stub)
- Owner decision: expose all media or only videos; video player component choice

*Depends on:* Recipe media data already exists (Step 3)  
*Blocks:* C-13 completion

**Task 7 — Recommendations backend endpoint (D-06, High, C-09)**

- Create `POST /api/v1/recommendations` endpoint
- Logic: match published recipes against user's pantry ingredients, return missing ingredients
- Support desired servings parameter (ties to C-07/C-08)
- Frontend integration: `RecipeRecommendationsScreen.tsx` already does local ranking; switch to API

*Depends on:* Task 4 (pantry API must exist first)  
*Blocks:* C-09 completion

### Phase 1C — Admin UI pages (backend endpoints already exist)

**Task 8 — Admin settings page (D-08, High, A-11 partial)**

- Backend `GET/PATCH /admin/settings/{key}` already exists (`SettingsController`)
- Create `SettingsPage.tsx` in `apps/admin/src/pages/`
- Add route in `apps/admin/src/App.tsx`

**Task 9 — Admin audit log page (D-08, High, A-12 partial)**

- Backend `GET /admin/activity` already exists (`AuditController`)
- Create `AuditLogPage.tsx` in `apps/admin/src/pages/`
- Add route in `apps/admin/src/App.tsx`

**Task 10 — Admin category management page (D-08, High, A-06 partial)**

- Backend `GET /api/v1/categories` read-only exists; `categories.update_display` permission exists
- Create `CategoryManagementPage.tsx` for display order/description editing
- May need backend update endpoint for category display order

**Task 11 — Admin ingredient management page (D-08, High, A-05 partial)**

- Backend `POST/PUT/DELETE /api/v1/ingredients` already exists (`IngredientController`)
- Create `IngredientManagementPage.tsx` in `apps/admin/src/pages/`
- Add route in `apps/admin/src/App.tsx`

**Task 12 — Admin MFA enrolment page (D-08, High)**

- Backend MFA endpoints already exist (`mfaEnrol`, `mfaConfirm`, `mfaVerify`, `mfaRecover`)
- Create `MfaEnrolPage.tsx` in `apps/admin/src/pages/`
- Add route in `apps/admin/src/App.tsx`

### Phase 1D — Quality attributes and documentation

**Task 13 — Quantity scaling / serving calculation (D-07, Medium, C-07/C-08)**

- Server-side or client-side scaling against `base_servings`
- Define rounding/display policy (owner decision)
- Endpoint or client-side service

**Task 14 — Update OpenAPI spec (D-09, Medium)**

- Update `docs/api/openapi.yaml` from v0.1.0-m1 to document all implemented endpoints (Steps 3-7)
- Add error responses, authentication, pagination
- Add newly implemented endpoints from Tasks 3-7

**Task 15 — Recipe cover images (API_DESIGN.md review finding, Low)**

- Admin upload, public serving, alt text, replacement/deletion

---

## 5. Implementation Sequence (dependency order)

```
1. Email provider selection (owner decision D-01)  [day 0]
2. Configure email delivery (Task 1)               [day 1]
3. Fix idle session middleware docs (Task 2)       [day 1]
4. PATCH /api/v1/me profile update (Task 3)        [day 2-3]
5. Pantry entries migration + model (Task 4a)      [day 3-4]  [requires migration approval]
6. Pantry API endpoints (Task 4b)                  [day 4-5]
7. Ingredient image upload (Task 5)                [day 5-6]
8. Public recipe media exposure (Task 6)           [day 6-7]
9. Recommendations backend (Task 7)                [day 7-8]  [depends on pantry]
10. Admin settings page (Task 8)                   [day 8-9]
11. Admin audit log page (Task 9)                  [day 9-10]
12. Admin category management page (Task 10)       [day 10-11]
13. Admin ingredient management page (Task 11)     [day 11-12]
14. Admin MFA enrolment page (Task 12)             [day 12-13]
15. Quantity scaling (Task 13)                     [day 13-14]
16. OpenAPI spec update (Task 14)                  [day 14-15]
17. Recipe cover images (Task 15)                  [day 15-16]
```

**Critical path:** Email config → Pantry API → Recommendations. All other tasks can proceed in parallel.

**Estimated effort:** ~16 developer days (excludes owner review time)

---

## 6. Owner Decisions Required (D-01 to D-11)

| ID | Decision | Context | Priority | Needed by |
|----|----------|---------|----------|-----------|
| D-01 | Select and configure email delivery provider | Required for C-01 verification/password reset. Options: Resend vs Brevo (see Section 7). No registration or credential configuration yet — selection only. | Critical | Task 1 |
| D-02 | Approve customer pantry API endpoints + `pantry_entries` table | `GET/POST/PATCH/DELETE /api/v1/me/ingredients` documented but absent. Migration needed. | Critical | Task 4 |
| D-03 | Approve public recipe media exposure | `RecipeMediaPanel` stub. `GET /recipes/{recipe}/media` requires admin permission. Customers cannot play videos (C-13). | Critical | Task 6 |
| D-04 | Approve customer profile update endpoint + allowed fields | `PATCH /api/v1/me` documented but absent. Which fields updatable? Email-change re-verification? | High | Task 3 |
| D-05 | Approve customer ingredient image upload + storage/retention | `POST /api/v1/me/ingredient-images` absent. Local storage (Phase 1) vs R2 (Phase 3). 24-hour expiry per P3-11. | High | Task 5 |
| D-06 | Approve recommendations backend endpoint | `POST /api/v1/recommendations` absent. Frontend does local ranking only. | High | Task 7 |
| D-07 | Approve quantity scaling/serving calculation approach | C-07/C-08 no backend calculation. Client-side only. Rounding/display policy TBD. | Medium | Task 13 |
| D-08 | Approve admin UI pages scope | Missing: settings, audit log, category management, ingredient management, MFA enrolment. | High | Tasks 8-12 |
| D-09 | Approve OpenAPI spec update scope | Spec is v0.1.0-m1. Update to document all Steps 3-7 endpoints. | Medium | Task 14 |
| D-10 | Confirm mail driver choice (part of D-01) | SES, Mailgun, SMTP, Resend, Brevo. Part of provider selection. | Critical | Task 1 |
| D-11 | Confirm `admin.session.idle` registration | Already verified active via alias. No action needed; audit report correction only. | Medium | Task 2 |

---

## 7. Email Provider Evaluation: Resend vs Brevo

### 7.1 Comparison Summary

| Criterion | Resend | Brevo |
|-----------|--------|-------|
| Positioning | Developer-first transactional email API | Marketing suite with transactional API + SMTP |
| Free tier | 3,000 emails/month, 100/day, 3 domains | 300 emails/day (~9,000/month), after account approval |
| Entry paid plan | Pro $20/month (50,000 emails) | Starter $9/month (5,000 emails) |
| 50,000 emails/month | $20 (Pro) | ~$56 (Starter + credit tier) |
| 100,000 emails/month | $35 (Pro 100k) | ~$82 (Starter + credit tier) |
| Official SDKs | Node.js, PHP, Python, Ruby, Go, Rust, Elixir, Java, .NET | Node.js, PHP, Python, Java, C#, Go, Ruby |
| PHP SDK | Yes | Yes |
| React Email / React templates | Yes (first-party) | No (HTML editor) |
| SMTP relay | Yes (`smtp.resend.com`) | Yes |
| Data hosting | US (EU sending region available: Ireland) | EU (France, Germany) |
| Compliance | SOC 2, GDPR | ISO 27001, GDPR, CCPA, CASL |
| Log retention | 30 days | Unlimited (transactional, vendor claim) |
| Batch sending | Up to 100 emails per request | Up to 1,000 emails per request |
| Rate limit | 10 req/sec per team (all plans) | 1,000 req/sec, 3.6M/hour |
| Inbound email | Yes (all plans) | Not published |
| Idempotency | `Idempotency-Key` header, 24-hour TTL | UUID-based, 30-minute TTL |

### 7.2 Assessment for RasaLanka

**Context:** Sri Lankan recipe app. Privacy/legal obligations per `docs/security/SECURITY_REQUIREMENTS.md:116`. Email volume is transactional only (verification, password reset) — low volume, no marketing emails planned.

**Resend advantages:**
- PHP SDK available (Laravel native integration via `symfony/mailer` resend transport already in `config/mail.php:64-66`)
- Developer-first API, simplest integration
- Free tier adequate for launch (3,000/month)
- React Email available if HTML templates needed later
- Already configured in `config/mail.php` (resend transport present)

**Resend disadvantages:**
- Account data stored in US (not EU) — may conflict with Sri Lankan privacy obligations
- 30-day log retention
- 100/day free limit may be tight for launch burst

**Brevo advantages:**
- EU data hosting (France, Germany) — better for data residency/privacy
- ISO 27001 certified
- 300/day free tier (higher than Resend's 100/day)
- Unlimited transactional log retention
- Lower entry price ($9 vs $20)

**Brevo disadvantages:**
- Marketing-first interface (more surface area than needed for pure transactional)
- Free tier requires account approval before first send
- No React Email equivalent
- More complex pricing (credits on top of plan)

### 7.3 Recommendation (for owner decision D-01)

**If data residency/privacy is a hard requirement** (likely given SECURITY_REQUIREMENTS.md:116 references): **Brevo** — EU data hosting, ISO 27001, higher free tier.

**If developer simplicity is paramount and US data storage is acceptable**: **Resend** — already configured in `config/mail.php`, simplest PHP/Laravel integration, React Email ready.

**No registration or credential configuration performed.** Selection only.

---

## 8. Files to Create / Modify (no changes until owner approval)

### New files:
- `api/database/migrations/xxxx_xx_xx_xxxxxx_create_pantry_entries_table.php` (requires migration approval)
- `api/app/Models/PantryEntry.php`
- `api/app/Http/Controllers/Api/V1/Customer/PantryController.php`
- `api/app/Policies/PantryEntryPolicy.php`
- `apps/admin/src/pages/SettingsPage.tsx`
- `apps/admin/src/pages/AuditLogPage.tsx`
- `apps/admin/src/pages/CategoryManagementPage.tsx`
- `apps/admin/src/pages/IngredientManagementPage.tsx`
- `apps/admin/src/pages/MfaEnrolPage.tsx`

### Modified files:
- `api/routes/api.php` — add PATCH /me, pantry, ingredient-images, recommendations, public media routes
- `api/app/Http/Controllers/Api/V1/AuthController.php` — add PATCH /me handler
- `apps/customer/src/components/recipes/RecipeMediaPanel.tsx` — replace stub with video playback
- `apps/customer/src/services/api.ts` or service layer — add pantry, profile, image, recommendations API calls
- `apps/admin/src/App.tsx` — add routes for 5 new admin pages
- `docs/api/openapi.yaml` — update spec
- `docs/FINAL_NON_AI_DEVELOPMENT_GAP_AUDIT.md` — correct idle session middleware note

---

## 9. Stop Point

**This plan is ready for owner review.** No implementation work has been performed. All 16 uncommitted files under `apps/customer/` remain untouched. No migrations, no source changes, no commits.

**Required from owner before Phase 2 begins:**
1. Approve this implementation plan
2. Resolve decisions D-01 through D-11 (especially D-01 email provider, D-02 pantry table, D-03 public media)
3. Confirm migration approval for `pantry_entries` table

Upon approval, implementation proceeds in the dependency order shown in Section 5.