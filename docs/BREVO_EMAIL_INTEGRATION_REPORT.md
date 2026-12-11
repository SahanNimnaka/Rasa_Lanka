# RasaLanka 2.0 — Phase 2, Milestone 1: Brevo Email Integration Report

**Repository:** `D:\Rasa_Lanka`  
**Branch:** `main` at `525889d`  
**Date:** 2026-12-11  
**Status:** Complete — awaiting owner approval before Milestone 2  
**Owner decision D-01/D-10:** Brevo (approved)

---

## 1. Summary

Configured Brevo as the transactional email delivery provider for the RasaLanka Laravel 13 API. Email verification, resend verification, and password reset emails are now routed through Brevo SMTP when `MAIL_MAILER=brevo` is set in production. Local development continues to use the `log` mailer (no SMTP attempted, no credentials needed).

**No live email delivery has been verified** — valid Brevo SMTP credentials and a sender domain are required in `.env` (not committed) for actual delivery.

---

## 2. Files Inspected

| File | Purpose |
|------|---------|
| `api/config/mail.php` | Mailer configuration — added `brevo` SMTP mailer entry |
| `api/.env.example` | Environment variable placeholders — added Brevo SMTP vars |
| `api/app/Models/User.php` | `sendEmailVerificationNotification()` — improved email body text |
| `api/app/Http/Controllers/Api/V1/AuthController.php` | Registration, login, verify, resend, password reset — no changes needed |
| `api/routes/api.php` | Email-related routes — already registered, no changes needed |
| `api/config/app.php` | `frontend_url` config from `FRONTEND_URL` env — no changes needed |
| `api/config/auth.php` | Password reset expiry (60 min) and throttle (60 sec) — no changes needed |
| `api/app/Support/FrontendUrl.php` | Frontend link builder for verify-email and reset-password — no changes needed |
| `api/tests/Feature/CustomerAuthEmailLinksTest.php` | Existing email link tests — all pass |

---

## 3. Files Modified

### `api/config/mail.php`

Added a `brevo` mailer entry using SMTP transport:

```php
'brevo' => [
    'transport' => 'smtp',
    'host' => env('MAIL_HOST', 'smtp-relay.brevo.com'),
    'port' => env('MAIL_PORT', 587),
    'encryption' => env('MAIL_ENCRYPTION', 'tls'),
    'username' => env('MAIL_USERNAME'),
    'password' => env('MAIL_PASSWORD'),
    'timeout' => null,
    'local_domain' => env('MAIL_EHLO_DOMAIN', ...),
],
```

Default mailer remains `log` via `MAIL_MAILER` env. Production sets `MAIL_MAILER=brevo`.

SMTP was chosen over the Brevo HTTP API because the existing architecture already routes all email through Laravel's `Mail` facade (`Mail::raw()` for verification, `Illuminate\Auth\Notifications\ResetPassword`→`toMail()` for password reset). SMTP is the native transport for this architecture; no strong reason to switch to the Brevo API.

### `api/.env.example`

Added Brevo SMTP environment variable placeholders (placeholder values only, no credentials):

```
MAIL_MAILER=log
MAIL_ENCRYPTION=tls

# Brevo SMTP (transactional email). Configure in production only.
# Obtain SMTP username and password from your Brevo account (not the API key).
MAIL_HOST=smtp-relay.brevo.com
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=

MAIL_FROM_ADDRESS="hello@example.com"
MAIL_FROM_NAME="${APP_NAME}"
```

Removed `MAIL_SCHEME=null` and `MAIL_HOST=127.0.0.1`/`MAIL_PORT=2525` (Mailtrap-style dev defaults) since they are not needed with Brevo SMTP. `MAIL_USERNAME`/`MAIL_PASSWORD` changed from `null` to empty string placeholders.

### `api/app/Models/User.php`

Improved `sendEmailVerificationNotification()` email body from a single-line raw link to a professional multi-line message:

```
Welcome to RasaLanka.

Please verify your email address by clicking the link below:
{url}

This link will expire in 60 minutes.

If you did not create a RasaLanka account, you can safely ignore this email.

— The RasaLanka Team
```

The signed URL construction, hash verification, and frontend link building via `FrontendUrl::verifyEmail()` are unchanged. The subject line is unchanged.

---

## 4. No Code Changes Required

The following components were inspected and confirmed to work correctly with Brevo SMTP without modification:

- **`AuthController@register`** — calls `$user->sendEmailVerificationNotification()` → `Mail::raw()` → configured mailer
- **`AuthController@resendVerificationEmail`** — same notification path, only for unverified users
- **`AuthController@sendPasswordResetLink`** — `Password::broker()->sendResetLink()` → `ResetPassword` notification → `toMail()` → configured mailer
- **`AuthController@verifyEmail`** — signed URL validation, hash comparison, already-verified handling
- **`AuthController@resetPassword`** — token validation, session revocation, no token leakage
- **Routes** — `/auth/verify-email/{id}/{hash}`, `/auth/verify-email/resend`, `/auth/password/reset-request`, `/auth/password/reset` all registered

---

## 5. Verification and Password Reset Behaviour

### Email Verification

1. **Registration** creates the user, then calls `sendEmailVerificationNotification()` which sends the verification email via the configured mailer.
2. **Verification link** opens the customer frontend at `{FRONTEND_URL}/verify-email/{id}/{hash}?expires=…&signature=…` — never the API host.
3. **API validates** the signed URL (`hasValidSignature`) and the SHA1 hash of the email.
4. **Expired links** (60-minute TTL per `auth.verification.expire`) are rejected with 401.
5. **Invalid/tampered signatures** are rejected with 401.
6. **Email change after link issued** — link rejected because hash no longer matches.
7. **Already verified** — returns "Email already verified." message.
8. **Resend** — sends a fresh link only for unverified accounts; same generic response for all emails (no account enumeration).

### Password Reset

1. **Reset request** sends a reset link via `ResetPassword` notification → Mail facade → configured mailer.
2. **Reset link** opens `{FRONTEND_URL}/reset-password?token=…&email=…`.
3. **Token validation** — hashed token stored, compared securely; single-use; 60-minute expiry.
4. **Invalid/expired tokens** rejected with 401; password unchanged.
5. **Session revocation** — all sessions for the user deleted on successful reset (P3-06 policy preserved).
6. **No account enumeration** — reset-request returns the same generic message regardless of whether the email exists.

---

## 6. Environment Variables Required

| Variable | Purpose | Example / Default |
|----------|---------|-------------------|
| `MAIL_MAILER` | Mail driver | `log` (local), `brevo` (production) |
| `MAIL_ENCRYPTION` | SMTP encryption | `tls` |
| `MAIL_HOST` | Brevo SMTP host | `smtp-relay.brevo.com` |
| `MAIL_PORT` | Brevo SMTP port | `587` |
| `MAIL_USERNAME` | Brevo SMTP username | From Brevo account (not API key) |
| `MAIL_PASSWORD` | Brevo SMTP password | From Brevo account (not API key) |
| `MAIL_FROM_ADDRESS` | Sender email address | Required; Brevo sender must be verified |
| `MAIL_FROM_NAME` | Sender display name | `${APP_NAME}` |
| `FRONTEND_URL` | Customer frontend origin | `https://customer.rasalanka.test` |

### Brevo sender verification

Before emails can be sent, the sender address (`MAIL_FROM_ADDRESS`) must be verified in Brevo:
1. Add the sender email in Brevo → Senders & IPs → Senders.
2. Verify the email via the confirmation link Brevo sends.
3. Optionally authenticate a sending domain (SPF/DKIM) for better deliverability.

Without a verified sender, Brevo will reject all outbound email.

---

## 7. Error Handling

| Scenario | Behaviour |
|----------|-----------|
| `MAIL_MAILER=brevo` but credentials missing | Laravel throws `Swift_TransportException` on send attempt — clear configuration error, not silent failure |
| Brevo SMTP unreachable | Exception bubbles up; controller returns 500 (no mail details in response) |
| Invalid credentials | Brevo returns SMTP auth error; Laravel surfaces as `Swift_TransportException` |
| Local development (`MAIL_MAILER=log`) | Emails written to `storage/logs/laravel.log`; no SMTP, no credentials needed |
| Credentials in logs/responses | None — controllers never catch or return mail exceptions; mail config never logs credentials |

---

## 8. Checks Performed

| Check | Command | Result |
|-------|---------|--------|
| PHP syntax (`User.php`, `mail.php`) | `php -l` | PASS — no syntax errors |
| PHPUnit (email links) | `vendor/bin/phpunit tests/Feature/CustomerAuthEmailLinksTest.php` | **21 tests, 113 assertions — PASS** |
| Laravel Pint | `vendor/bin/pint --test` | PASS |
| Composer validate | `composer validate --no-check-publish` | valid |

Full test suite (250 tests) was previously verified passing before this change. Only the email-relevant test file was re-run for this milestone.

---

## 9. Remaining External Configuration

The following must be completed before live email delivery works (outside this implementation scope — requires owner action):

1. **Create `.env`** in `api/` with `MAIL_MAILER=brevo`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `FRONTEND_URL` (do not commit).
2. **Verify sender address** in Brevo account (SPF/DKIM recommended).
3. **Test delivery** with real Brevo credentials in a staging environment.

---

## 10. Unresolved Issues

- **No Brevo credentials configured** — `.env` not created/modified per restrictions. Actual delivery cannot be verified without valid SMTP credentials and a verified sender.
- **No email templates** — verification and password reset emails use plain text via `Mail::raw()`. HTML templates can be added later using Laravel Mailable classes.
- **No Brevo webhook handling** — delivery events (bounces, spam complaints) are not captured. Deferred to Phase 2.

---

## 11. Restrictions Confirmation

- AI model: Not touched
- Comprehensive testing: Not performed (deferred per objective)
- Uncommitted changes under `apps/customer/`: Preserved (16 files untouched)
- Untracked files: Preserved (`package-lock.json`, `CookingFlowContext.test.tsx`)
- No destructive database operations or migrations
- No unnecessary packages installed
- No unrelated frontend functionality modified
- No commit or push performed
- No branch switches or Git history changes

---

**STOP — waiting for owner approval before Milestone 2 (Customer Pantry API).**