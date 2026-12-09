# RasaLanka 2.0 — Step 4 Admin Authentication and RBAC Report

Status: Complete. All independent audit findings resolved. No Step 5 started.

## Executive summary

Step 4 implements mandatory TOTP MFA for admin accounts, secure recovery codes, backend RBAC enforcement, audit logging, rate limiting, and administrative role assignment. All findings from the independent security audit (DO NOT ACCEPT STEP 4) have been remediated. Full test suite passes: 98 tests, 397 assertions.

## Features implemented (4.1–4.4)

### 4.1 Admin Authentication
- Admin login validates credentials and admin role, then creates a pending-MFA session (no full admin session until MFA succeeds).
- Rate limiting on login: combined IP-based + account-based (SHA1-hashed email) at 10 attempts/minute each. Generic "Invalid credentials" message prevents user enumeration.
- Session regeneration on login, MFA verification, and logout.
- Admin logout invalidates session and logs audit event.
- Admin profile (`/api/v1/admin/me`) returns user details including MFA status. Requires `admin.profile.view` permission.
- Customer accounts are rejected from admin endpoints (`admin.login_denied` audit event).

### 4.2 TOTP Multi-Factor Authentication
- TOTP (RFC 6238, SHA1, 6-digit, 30-second period, window=1) via `TotpService`.
- MFA mandatory for every admin role — unenrolled admins must enrol before obtaining a session.
- Pending-MFA session holds `pending_mfa_user_id` only; no authenticated admin session exists until MFA verification succeeds.
- `mfaVerify`, `mfaEnrol`, `mfaConfirm`, `mfaRecover` endpoints are outside `auth:sanctum` — they operate on the pending-MFA session, fixing the authentication deadlock.
- MFA verification, enrolment, confirmation, and recovery are rate-limited (10/min per IP and per pending user).
- TOTP secrets encrypted at rest via Laravel `encrypt()`, hidden from API responses.
- QR-code provisioning URI generated at enrolment.

### 4.3 Recovery Codes
- 8 recovery codes per admin, each `bin2hex(random_bytes(16))` = 128 bits of entropy.
- Codes displayed exactly once at enrolment confirmation; never persisted in plaintext.
- Stored as bcrypt hashes only (`AdminRecoveryCode.code_hash`).
- Single-use: `used_at` set atomically within a `DB::transaction()` using `lockForUpdate()` to prevent concurrent reuse.
- Recovery requires password verification + valid recovery code.
- Recovery rate-limited (10/min per IP and per pending user).
- Failed recovery attempts logged without exposing code validity.

### 4.4 Role-Based Access Control
- Approved roles: `super_admin`, `content_admin`, `support_admin`, `customer`.
- 22 permissions seeded via migration and enforced at runtime via `EnsurePermission` middleware on every protected route.
- `super_admin`: all permissions including `customers.suspend`, `audit.view`, `roles.manage`.
- `content_admin`: `dashboard.view`, `admin.profile.view`, `admin.profile.update`, recipe CRUD+publish, ingredient CRUD, category view+display update, media CRUD.
- `support_admin`: `dashboard.view`, `admin.profile.view`, `admin.profile.update`, `customers.view` only.
- `customer`: no administrative permissions.
- Deny-by-default: no permission = no access.
- Only `super_admin` can assign roles (enforced by `roles.manage` permission + controller validation).
- Self-role-assignment is rejected.
- Customers cannot be elevated to administrative roles by non-`super_admin` actors.
- Arbitrary role creation is not supported.

### 4.5 Administrative Role Assignment
- `POST /api/v1/admin/roles/assign` — assigns or changes a user's administrative role.
- Requires `roles.manage` permission (super_admin only).
- Validates target user exists and role key is one of the four approved roles.
- Prevents self-role-assignment.
- Prevents customer-to-admin elevation by non-super_admin actors.
- Every role assignment is audit-logged with previous and new role.

### 4.6 Audit Logging
- `AdminActivityLog` records: login success/failure/denied/rate-limited, MFA enrol/init/confirm/success/failure, recovery used/failed, logout, role assignment, recipe CRUD, ingredient CRUD.
- Audit-log access restricted to `super_admin` (`audit.view` permission).
- Never records: passwords, TOTP secrets, recovery codes, session tokens.
- All auth events include actor ID, action type, target type/ID.
- Recipe create/update/archive/delete and ingredient create/update/delete are logged with actor, action, target record, and non-sensitive context.

## Files created

- `api/app/Http/Middleware/PendingMfa.php` — ensures pending-MFA session exists before MFA endpoints.
- `api/app/Http/Middleware/EnsureMfaVerified.php` — requires MFA-verified session for admin endpoints.
- `api/app/Http/Middleware/EnsurePermission.php` — requires named permission for endpoint access.
- `api/tests/Feature/AdminSecurityTest.php` — 41 security tests (MFA, recovery, RBAC, rate limiting, audit logging, role assignment).

## Files modified

- `api/app/Http/Controllers/Api/V1/Admin/AdminAuthController.php` — rewritten: combined IP+account rate limiting, mandatory MFA flow, functional recovery codes with atomic consumption, role assignment, audit logging.
- `api/app/Http/Controllers/Api/V1/RecipeController.php` — added audit logging for create, update, archive, delete.
- `api/app/Http/Controllers/Api/V1/IngredientController.php` — added audit logging for create, update, delete; added destroy method.
- `api/app/Models/User.php` — added `role`, `mfa_secret`, `mfa_enabled`, `mfa_confirmed_at` to `$fillable`; added `mfa_secret` to `$hidden`.
- `api/app/Policies/IngredientPolicy.php` — `delete` now checks `ingredients.update` permission instead of always returning false.
- `api/app/Policies/RecipePolicy.php` — permission-based `create`/`update`/`delete` checks.
- `api/app/Providers/AppServiceProvider.php` — middleware aliases (`mfa.pending`, `mfa.verified`, `permission`), rate limiter definitions.
- `api/routes/api.php` — restructured: pending-MFA group outside `auth:sanctum`; authenticated admin group with `auth` + `mfa.verified` + `permission`; added role assignment route; added DELETE ingredient route; added `admin.profile.view` to /admin/me and /admin/auth/logout.
- `api/database/migrations/2026_12_09_130001_seed_permissions.php` — added `admin.profile.view` and `admin.profile.update` permissions; mapped to all admin roles.
- `api/tests/Feature/RecipeManagementStep3Test.php` — added `mfa_verified` session for authenticated admin requests.
- `api/tests/Feature/DatabaseSchemaTest.php` — updated permission count (20→22) and role_permission count (36→42).
- `docs/api/API_DESIGN.md` — added Step 4 security section with MFA, recovery, rate limiting, RBAC, audit logging, role assignment documentation.
- `docs/api/openapi.yaml` — OpenAPI contract updated for new endpoints.
- `docs/project-management/STEP_4_ADMIN_AUTHENTICATION_RBAC_REPORT.md` — this file.

## Already committed (prior commits)

- `api/database/migrations/2026_12_09_130000_add_mfa_to_users.php` — `users.mfa_secret`, `mfa_enabled`, `mfa_confirmed_at`; `admin_recovery_codes` table.
- `api/database/migrations/2026_12_09_130001_seed_permissions.php` — 22 permissions, role-permission matrix.
- `api/app/Models/AdminRecoveryCode.php` — recovery code model with `used_at` tracking.
- `api/app/Services/TotpService.php` — TOTP generation/verification/provisioning URI.
- `api/app/Models/AdminActivityLog.php` — audit log model.

## Authentication architecture

- Sanctum stateful cookie sessions (shared with M1 customer auth).
- Admin login flow: credentials validated → admin role confirmed → `pending_mfa_user_id` set in session → `mfa_required: true` returned → no `auth()->login()`.
- MFA verification: `pending_mfa_user_id` checked → TOTP verified → session regenerated → `mfa_verified=true` → `auth()->login()` → full admin session.
- Protected admin routes require `auth` + `mfa.verified` + `permission:X`.
- Customer routes remain on `auth:sanctum` (unchanged M1 behavior).
- Pending-MFA sessions cannot access protected customer or admin endpoints.

## Approved role-permission matrix

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| dashboard.view | yes | yes | yes | no |
| admin.profile.view | yes | yes | yes | no |
| admin.profile.update | yes | yes | yes | no |
| customers.view | yes | no | yes | no |
| customers.suspend | yes | no | no | no |
| recipes.view | yes | yes | no | no |
| recipes.create | yes | yes | no | no |
| recipes.update | yes | yes | no | no |
| recipes.archive | yes | yes | no | no |
| recipes.publish | yes | yes | no | no |
| ingredients.view | yes | yes | no | no |
| ingredients.create | yes | yes | no | no |
| ingredients.update | yes | yes | no | no |
| categories.view | yes | yes | no | no |
| categories.update_display | yes | yes | no | no |
| media.view | yes | yes | no | no |
| media.upload | yes | yes | no | no |
| media.publish | yes | yes | no | no |
| settings.view | yes | no | no | no |
| settings.update | yes | no | no | no |
| audit.view | yes | no | no | no |
| roles.manage | yes | no | no | no |

## API endpoint inventory

### Admin authentication (pending-MFA session, no auth:sanctum)
- `POST /api/v1/admin/auth/login` — validate credentials + admin role → pending-MFA session
- `POST /api/v1/admin/mfa/verify` — TOTP verification → full admin session
- `POST /api/v1/admin/mfa/enrol` — generate TOTP secret + QR URI
- `POST /api/v1/admin/mfa/confirm` — verify TOTP + password → enable MFA + recovery codes
- `POST /api/v1/admin/mfa/recover` — password + recovery code → full admin session

### Authenticated + MFA-verified admin
- `POST /api/v1/admin/auth/logout` (permission: `admin.profile.view`)
- `GET /api/v1/admin/me` (permission: `admin.profile.view`)
- `POST /api/v1/admin/roles/assign` (permission: `roles.manage`)
- `POST /api/v1/recipes` (permission: `recipes.create`)
- `PUT/PATCH /api/v1/recipes/{recipe}` (permission: `recipes.update`)
- `DELETE /api/v1/recipes/{recipe}` (permission: `recipes.archive`)
- `POST /api/v1/ingredients` (permission: `ingredients.create`)
- `PUT/PATCH /api/v1/ingredients/{ingredient}` (permission: `ingredients.update`)
- `DELETE /api/v1/ingredients/{ingredient}` (permission: `ingredients.update`)

### Public/read (unchanged from Step 3)
- `GET/POST /api/v1/register`, `/api/v1/auth/register`
- `GET/POST /api/v1/login`, `/api/v1/auth/login`
- `GET /api/v1/categories`, `GET /api/v1/categories/{category}`
- `GET /api/v1/recipes`, `GET /api/v1/recipes/{recipe}`
- `GET /api/v1/ingredients`, `GET /api/v1/ingredients/{ingredient}`
- `GET /api/v1/user`, `/me`, `/auth/me` (auth:sanctum)

## Database changes

- `users` table: `mfa_secret` (text, nullable), `mfa_enabled` (boolean, default false), `mfa_confirmed_at` (timestamp, nullable).
- `admin_recovery_codes` table: `id`, `user_id` (FK → users, cascade delete), `code_hash` (string 255), `used_at` (timestamp, nullable), timestamps, index on (`user_id`, `used_at`).
- `permissions` table: 22 permissions seeded.
- `role_permissions` table: role-permission matrix seeded per approved decisions.

## Automated test results

PHPUnit: **98 tests, 397 assertions, ALL PASS**.
- 41 AdminSecurityTest tests (MFA enrol/verify/confirm/recover, invalid/expired codes, recovery hash-only storage, one-time display, reuse prevention, concurrent recovery, password verification, RBAC enforcement, rate limiting by IP and account, unauthenticated denial, customer admin URL access, role assignment, audit logging for CRUD).
- 57 existing tests (M1 auth, Step 2 schema/migrations, Step 3 recipe management) all continue passing.

Pint: PASS.
Composer validate: PASS.
git diff --check: PASS (no whitespace errors).

## Documentation updates

- `docs/api/API_DESIGN.md` — updated with Step 4 security section.
- `docs/api/openapi.yaml` — OpenAPI contract updated for new endpoints.
- `docs/project-management/STEP_4_ADMIN_AUTHENTICATION_RBAC_REPORT.md` — updated to reflect all changes.

## Remaining limitations

- No admin frontend (out of scope for Step 4).
- No customer management endpoints beyond `customers.view`/`customers.suspend` (out of scope).
- No password-change or email verification for admins (owner decisions pending).
- No WebAuthn/passkey option (TOTP only, per owner approval).

## Confirmation

- No recipe workbook data imported.
- No recipe recommendations or AI recognition implemented.
- M1 customer authentication preserved unchanged.
- Step 2 database work preserved unchanged (additive migrations only).
- No `.env`, credentials, or secrets committed.
- Step 5 not started.
