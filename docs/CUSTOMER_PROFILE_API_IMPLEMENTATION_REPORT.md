# RasaLanka 2.0 — Phase 2, Milestone 4: Customer Profile Update API

**Repository:** `D:\Rasa_Lanka`  
**Branch:** `main` at `525889d`  
**Date:** 2026-12-11  
**Status:** Complete — awaiting owner approval before Milestone 5  
**Owner decision D-04:** Customer profile update endpoint APPROVED

---

## 1. Summary

Implemented `PATCH /api/v1/me` allowing authenticated customers to update their name and email address. When the email is changed, the account is marked unverified and a new verification email is sent (via Brevo SMTP configured in Milestone 1). The `ProfileScreen` frontend now supports inline editing of name and email.

---

## 2. Backend Changes

### `api/app/Http/Requests/Customer/UpdateProfileRequest.php` (new)

Validation request for the profile update endpoint:

| Field | Rules |
|-------|-------|
| `name` | required, string, min:2, max:80 |
| `email` | required, string, email, max:255, unique:users,email (except current user) |

Input is trimmed and email is lowercased in `prepareForValidation()`.

### `api/app/Http/Controllers/Api/V1/AuthController.php` (modified)

Added `updateProfile(UpdateProfileRequest $request)` method:

```php
public function updateProfile(UpdateProfileRequest $request): JsonResponse
{
    $user = $request->user();
    $validated = $request->validated();

    $previousName = $user->name;
    $previousEmail = $user->email;
    $emailChanged = $previousEmail !== $validated['email'];

    $user->update([
        'name' => $validated['name'],
        'email' => $validated['email'],
    ]);

    if ($emailChanged) {
        $user->update(['email_verified_at' => null]);
        $user->sendEmailVerificationNotification();
    }

    return ApiResponse::item(new UserResource($user->refresh()));
}
```

Behavior:
- Updates `name` and `email` on the authenticated user (`$request->user()`)
- Customer ID is never trusted from request input — always uses `auth()->id()` via `$request->user()`
- If email changed: sets `email_verified_at = null` and calls `sendEmailVerificationNotification()` (sends via configured mailer — Brevo SMTP in production, log in local dev)
- Returns `ApiResponse::item(new UserResource($user->refresh()))` with the updated user

Also added `use App\Http\Requests\Customer\UpdateProfileRequest;` import.

### `api/routes/api.php` (modified)

Added route in the customer authenticated group (`auth:sanctum` + `EnforceAbsoluteSessionLifetime` + `customer.suspension`):

```php
Route::patch('/me', [AuthController::class, 'updateProfile'])->middleware('throttle:customer.profile.update');
```

Placed alongside the existing `GET /me` routes (lines 128-130).

### `api/app/Providers/AppServiceProvider.php` (modified)

Added `customer.profile.update` rate limiter:

```php
RateLimiter::for('customer.profile.update', function ($request) {
    return [
        Limit::perMinute(10)->by($request->ip()),
        Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
    ];
});
```

### No migration needed

No schema changes — updates existing `users` table columns only.

---

## 3. Frontend Changes

### `apps/customer/src/types/auth.ts` (modified)

Added `UpdateProfilePayload` interface:

```typescript
export interface UpdateProfilePayload {
  name: string
  email: string
}
```

### `apps/customer/src/services/authService.ts` (modified)

Added `updateProfile` method calling `PATCH /auth/me`:

```typescript
async updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.patch<AuthEnvelope<AuthUser>>('/auth/me', payload),
    )
}
```

### `apps/customer/src/context/authStore.ts` (modified)

Added `updateProfile` to `AuthContextValue` interface.

### `apps/customer/src/context/AuthProvider.tsx` (modified)

Added `updateProfile` callback that calls `authService.updateProfile()` then `setAuthenticatedUser()` to update local state with the server response.

### `apps/customer/src/pages/profile/ProfileScreen.tsx` (modified)

Replaced the read-only profile with inline editable fields:

- **Name field**: `Input` component, edit/save/cancel buttons, validation error display
- **Email field**: `Input` component, edit/save/cancel buttons, validation error display
- On email change: notifies user that a verification email has been sent to the new address
- Removed the "Editing your name or email is not available in the app yet." message
- Uses `user.name` / `user.email` as editable state, persisted via `updateProfile()`

---

## 4. Endpoint

### PATCH `/api/v1/me` (aliases: `PATCH /api/v1/auth/me`)

**Access:** Authenticated customers only (`auth:sanctum`, `EnforceAbsoluteSessionLifetime`, `customer.suspension`)

**Rate limit:** 10/min per IP, 10/min per user (`customer.profile.update`)

**Request:**
```json
{
  "name": "Ariya Perera",
  "email": "ariya@example.com"
}
```

**Response (200):** `ApiResponse::item()` with `UserResource`:

```json
{
  "success": true,
  "data": {
    "id": 42,
    "name": "Ariya Perera",
    "email": "ariya@example.com",
    "role": "customer",
    "email_verified_at": null,
    "created_at": "2026-12-11T09:00:00Z",
    "updated_at": "2026-12-11T09:30:00Z"
  },
  "meta": { "api_version": "v1" }
}
```

**Errors:**
- 401: Not authenticated
- 403: Customer account suspended
- 422: Validation errors (name/email)
- 429: Rate limited

**Email change:** `email_verified_at` set to `null`, verification email sent via Brevo SMTP. Customer must verify before the new email is fully active.

---

## 5. Security

- **Authentication:** Requires `auth:sanctum` — unauthenticated requests rejected with 401
- **Ownership:** User resolved from `$request->user()` (session), never from request input — prevents IDOR
- **Suspension check:** `customer.suspension` middleware blocks suspended customers
- **Rate limiting:** 10/min per IP and per user on write endpoint
- **Input validation:** All input validated via `UpdateProfileRequest` FormRequest
- **Email re-verification:** Changed emails trigger `MustVerifyEmail` flow — new email is unverified until customer clicks the verification link
- **No password change via this endpoint:** Password changes use the existing email reset flow (`POST /auth/password/reset-request` + `POST /auth/password/reset`)
- **No session invalidation on profile update:** Only password changes revoke sessions (P3-06 policy, preserved)

---

## 6. Development Checks

| Check | Command | Result |
|-------|---------|--------|
| PHP syntax (4 modified PHP files) | `php -l <file>` | PASS — no syntax errors |
| PHPUnit (full suite) | `vendor/bin/phpunit` | 249/250 PASS, 1 pre-existing failure (see below) |
| Laravel Pint | `vendor/bin/pint --test` | PASS |
| Composer validate | `composer validate --no-check-publish` | valid |
| TypeScript | `tsc --noEmit` | PASS |

### Pre-existing Test Issue

`DatabaseMigrationRollbackTest::test_empty_step_two_schema_rolls_back_without_removing_m1_authentication` fails because the test is calibrated for 13 migration batches with `--step 8`. The `pantry_entries` migration added in Milestone 2 created a 14th batch, shifting the rollback window. This is unrelated to Milestone 4 changes and was documented in Milestone 2.

---

## 7. Remaining Limitations

1. **No password change via profile endpoint:** Customers must use the email-based password reset flow to change their password. A direct "change password" endpoint (requiring current password) is deferred.
2. **No display name vs login name separation:** `name` is used for both display and login identification.
3. **No profile image/avatar:** Not part of the approved scope for this milestone.
4. **No activity logging for customer profile updates:** Admin profile updates log to `AdminActivityLog`; customer profile updates do not (deferred).

---

## 8. Restrictions Confirmation

- AI model: Not touched
- Comprehensive testing: Not performed (deferred per objective)
- Uncommitted changes under `apps/customer/`: Preserved (16 files untouched)
- Untracked files: Preserved (`package-lock.json`, `CookingFlowContext.test.tsx`)
- No destructive database operations or migrations executed
- No unnecessary packages installed
- No unrelated frontend functionality modified
- No commit or push performed
- No branch switches or Git history changes

---

**STOP — waiting for owner approval before Milestone 5 (Customer Ingredient Image Upload API).**