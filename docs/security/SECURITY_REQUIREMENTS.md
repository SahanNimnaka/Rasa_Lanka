# RasaLanka 2.0 — Security Requirements

**Status:** P3-06 through P3-15 security and operations directions are owner-approved planning requirements. Implementation is incomplete; customer email verification/password reset are not implemented. Customer idle/absolute session targets are configured/enforced locally on current-user routes, but browser/production behavior, admin session policy, and password-change revocation remain unverified or unimplemented. P4-06 adds a proposed Flutter customer app with Bearer tokens; no mobile token lifecycle, secure storage, or app exists. Threat-model and privacy/legal review remain release gates.

## Identity and authentication

- Use secure password hashing through Laravel's supported mechanisms; never log, email, or expose plaintext credentials.
- Require HTTPS in production; secure, HttpOnly, SameSite cookies and CSRF protections for browser sessions.
- Apply login, registration, recovery, and recognition/upload rate limits; prevent account enumeration where practical.
- Require customer email verification and password reset. Define suspension, deletion and data-export behavior before public release.
- Use short, controlled session lifetimes and invalidate sessions on logout/password change/suspension. Finalize exact expiry, recovery and revocation policies before implementation.
- Do not store first-party browser session credentials in local storage. Separate user-facing and admin auth UX and consider separate session configuration.
- **Flutter customer app (proposed):** use a Sanctum personal access token in `Authorization: Bearer <token>`, never the browser CSRF cookie/session flow. Define issuance, expiry, rotation, revocation (logout, password change, suspension, revoke-all-devices), per-device handling, and error behavior before implementation. Store tokens only in Android Keystore or iOS Keychain-backed secure storage; never in preferences, plain files, logs, analytics, crash reports, or source. HTTPS is mandatory. Do not put a token in a URL or query string. A mobile token is a customer credential only; it must never grant admin role or permission.
- Do not accept a bearer token on the React browser session endpoints, and do not accept a browser session cookie as mobile authentication. The two mechanisms are separate at the API boundary.
- Require MFA for every admin account. Finalize enrollment, recovery and emergency-access rules before implementation.
- Select an email delivery provider before implementing the owner-required verification and password-reset flows.

## Authorization and RBAC

- Deny by default; enforce route middleware plus policies/resource-level checks.
- Roles/permissions are server-derived. Never accept role, permission, owner ID, publish status, or admin flags from an untrusted client without authorization.
- Owner direction: use a small set of named admin roles with least-privilege permissions. Define the exact role/action matrix before admin implementation.
- Ensure customers access only their own profile, pantry, image uploads, and private resources, from either the React web app or the Flutter app. Token ownership is checked server-side exactly like session ownership; a submitted customer ID is never trusted.
- Restrict customer management, catalog mutation, publication, upload replacement/deletion, settings, role assignment, and audit access to explicit permissions.
- Test unauthorized, cross-user, privilege-escalation, and unpublished-resource cases as negative tests.
- Audit high-risk admin actions without logging secrets or excessive PII.

### Approved roles and proposed permission matrix

P3-07 approves the named roles **Super Admin**, **Content Admin**, and **Support Admin**, with mandatory MFA for every admin. The table below is a least-privilege implementation proposal, not an approved action-by-action grant matrix; confirm exact permissions before admin implementation.

| Permission area | Super Admin | Content Admin | Support Admin |
|---|---|---|---|
| Admin account/role and MFA administration | Proposed: manage; all changes audited | No | No |
| Customer profile/support lookup | Proposed: authorized access | No by default | Proposed: minimum support view |
| Suspend/reactivate/export customer | Proposed: only with an explicit permission and audit | No | Proposed: only if owner assigns it |
| Recipe/ingredient content CRUD | Proposed: manage | Proposed: manage | No |
| Publish/unpublish recipe or media | Proposed: manage | Proposed: only after owner confirms separation from editing | No |
| Fixed category display order/descriptive fields | Proposed: manage display fields only; never rename/create/delete | Proposed: edit approved display fields only | No |
| Global settings/secrets | No UI access to raw secrets; configuration through deployment controls | No | No |
| Audit records | Proposed: restricted read | No | No by default |

Default-deny applies. No role may change canonical category names, create categories, or bypass resource-level authorization. Support and Content Admin access to customer data, publication rights, emergency access, and recovery approver identity require owner confirmation before implementation.

## Input validation and API

- Validate type, length, format, ranges, relationship existence, ownership, lifecycle transitions, and request size server-side.
- Use parameterized query-builder/ORM patterns; do not concatenate user input into SQL, sort fields, or storage paths.
- Escape/render user-controlled text safely; apply context-aware output handling against XSS.
- Configure exact CORS origins and credentials; never use wildcard origin with credentialed requests.
- Use API versioning, generic production errors, correlation IDs, and predictable status codes; suppress debug/stack output in production.
- Add request-size limits and rate limits to expensive search/recommendation and upload endpoints.

## Upload and media security

- Enforce an allowlist of image/video formats and size/duration limits. Do not trust filename extension or client MIME alone; validate actual media signatures/decoding where feasible.
- Generate opaque storage keys; sanitize metadata; prevent path traversal and overwrite by user-controlled names.
- Keep originals private/quarantined until verified; serve only through authorized handlers or short-lived signed URLs.
- Isolate user uploads from executable/web-root paths. Configure object storage ACLs, encryption, CORS, lifecycle policies, and least-privilege credentials.
- Consider malware scanning/transformation based on risk and platform capability; define failure behavior instead of silently publishing.
- Avoid processing embedded content in a privileged context; set safe response content types and `X-Content-Type-Options: nosniff`.
- Bind upload and finalize operations to owner, purpose, size, checksum, expiry, and state. Clean abandoned/orphaned uploads.
- Owner direction: customer uploads are private, temporary, and separate from approved public recipe media. Define exact access and retention/deletion rules before upload implementation. Do not send images to an AI service absent a separate approval.
- For video playback, prevent unauthorized source replacement, validate metadata, use range-capable delivery, and independently control recipe/video publication.

## Database and secrets

- Place PostgreSQL on a private network; restrict inbound access, use non-superuser application credentials with least privileges, and encrypt connections where supported.
- Keep secrets outside Git and frontend bundles. Use a managed secrets mechanism, rotate credentials, separate environments, and restrict production access.
- Encrypt backups at rest and in transit where supported; restrict restore privileges and test restoration.
- Apply reviewed migrations through controlled releases; use constraints and transactions to preserve integrity.
- Define retention, account deletion, audit log retention, backup retention, and customer data export requirements.

## Browser/PWA

- Use a restrictive Content Security Policy compatible with media sources; do not allow arbitrary inline scripts or untrusted frames.
- Apply security headers including HSTS (after TLS readiness), `X-Content-Type-Options`, appropriate frame restrictions, and a deliberate referrer policy.
- Service worker caches must exclude authenticated/API/private/admin data by default; purge caches on logout/account change as applicable.
- Ask for camera access only in context and offer file selection fallback. Explain why permission is requested.
- Use dependency lockfiles, automated vulnerability scanning, and reviewed upgrades; do not load untrusted scripts or media markup.

## Mobile application (Flutter, proposed)

- Enforce HTTPS/TLS for all API traffic; do not permit cleartext in release builds. The app calls the API origin directly and does not depend on the Vercel rewrite or browser CORS.
- Store bearer tokens only in Android Keystore or iOS Keychain-backed storage. Clear them on logout, revocation, account switch, and approved session-expiry events. Never log or display the token.
- Treat the app binary as public: no database, SMTP, storage, admin, signing, or token-signing secrets. Only a non-secret API base URL and public configuration belong in the bundle.
- Validate deep links/app links before using them for authentication, verification, or password reset. Do not accept an arbitrary link as proof of identity.
- Request camera/gallery permission in context with a clear explanation and a manual-entry fallback. Do not upload images outside the approved endpoint/retention rules.
- Do not cache authenticated API responses, tokens, private customer images, or admin data in an offline store by default. Any future offline behavior needs an explicit policy and logout purge.
- Redact tokens, credentials, image content, and unnecessary PII from crash reports, analytics, and support logs.
- Release builds need controlled signing keys, a store/rollout process, and a device acceptance matrix. Root/jailbreak detection, certificate pinning, and app-integrity attestation are optional risk decisions, not approved requirements.
- The mobile app is not hosted on Vercel. Do not add it to a Vercel project or treat a Vercel rewrite as its security boundary.

## Logging, monitoring, and response

- Structured logs and metrics must exclude passwords, cookies, bearer tokens, reset secrets, and unnecessary image/PII content.
- Record admin actor/action/target/time and request correlation ID for sensitive changes; limit access and establish retention.
- Alert on repeated auth failures, privilege failures, upload abuse, elevated API error rates, storage/queue failures, and database health.
- Establish vulnerability reporting, incident ownership, credential rotation, backup recovery, and breach response procedures before production.

## AI boundary security

- The approved initial recognition feature is mock/manual only. There is no model endpoint, training pipeline, dataset, or external image transfer approved by this mobile documentation. This applies equally to the React customer website and the proposed Flutter app.
- Validate/authorize image inputs even for mock behavior. Treat future recognition results as untrusted suggestions requiring user confirmation.
- A later provider integration requires separate approval, privacy/data-transfer assessment, retention policy, provider authentication, timeout/rate limits, schema validation, cost controls, and security testing.

## Approved authentication, lifecycle and recovery targets

- **P3-06 session targets:** customer idle expiry 30 minutes and absolute expiry 8 hours; admin idle expiry 15 minutes and absolute expiry 8 hours. The M1 foundation now sets the Laravel default/example to 30 minutes and invalidates customer sessions after 8 hours on current-user requests. Admin expiry, password-change revocation, production configuration, and browser behavior remain unimplemented/unverified. Logout invalidates the current session.
- **MFA/recovery:** P3-07 requires MFA on every admin account, supports TOTP/passkey-capable MFA with recovery codes, and requires one responsible recovery approver plus auditable recovery/role changes. The individual approver, provider, proofing procedure, enrollment/removal permissions, and emergency access process remain to be assigned and documented.
- **Customer lifecycle:** P3-08 requires email verification/password reset, allows suspension/reactivation and export only to owner-approved admin roles, and sets a 30-day account-deletion grace period with related media cleanup and retention controls. The email delivery provider is not selected. M1 registration currently logs in immediately without verification; do not treat it as meeting C-01.
- **Privacy:** customer ingredient images are private, owner-scoped, excluded from shared caches, and expire after 24 hours under P3-11. Approved recipe media is public only after content/media approval. Legal/privacy notice, consent wording, backup retention, deletion behavior, and responsible data-protection contact remain release gates.
- **Database/backup:** runtime DB credentials are non-superuser and migrations use a separate migrator. P3-15 targets encrypted provider backups/PITR where available, daily logical backups, RPO 24 hours, RTO 4 hours, monthly restore tests, and quarterly media/orphan review. The selected provider's exact capabilities and cost are not yet verified.
- **Git/CI:** P3-13 requires CI on pushes to `main` and blocks force pushes and branch deletion. The workflow is active, but the private-repository plan limitation means enforced branch rules are currently unavailable; no alternative enforcement has been approved.

## Review checklist — additional decisions before launch

- [ ] Production customer/admin/API domains are selected after hosting; Sanctum stateful domains, CSRF, trusted origins, cookie scope, `Secure`, `HttpOnly`, and `SameSite` settings are documented and browser-tested. Local browser/API development uses `localhost` consistently.
- [x] Customer login/registration renew the session; logout invalidates it; customer idle expiry is configured to 30 minutes and current-user routes enforce the 8-hour absolute limit.
- [ ] Flutter token issuance, expiry, rotation, revocation/logout, per-device behavior, secure Keystore/Keychain storage, and suspended-account rejection are designed, implemented, and tested. No mobile app or token endpoint exists.
- [ ] Mobile release builds enforce TLS, contain no secrets, redact logs/crash reports, validate deep links, and clear tokens on logout/revocation. No mobile build exists.
- [ ] Admin idle/absolute expiry, password-change revocation, production/browser expiry behavior, and concurrent-admin session policy remain unimplemented or unverified.
- [ ] Mandatory MFA for all admin accounts is implemented with approved enrollment, recovery/removal permissions, and incident/emergency process; exact session expiry/recovery/revocation rules are finalized before implementation.
- [ ] RBAC role matrix maps each admin persona to customer, catalog, media, role assignment, settings, dashboard, and audit actions. Role names alone do not replace per-resource policies.
- [ ] Customer account suspension/deletion/export and admin customer actions have authorization, audit, retention, and recovery rules.
- [ ] Request body and upload quotas are bounded at CDN/proxy, Laravel, and storage layers; align PHP/web-server limits with product limits to avoid misleading failures.
- [ ] Upload initialization and finalize endpoints bind one-time credentials to owner, purpose, object key, expected size/duration, expiry, and upload state; signed URLs are short-lived and scoped.
- [ ] Recipe media publishing is deliberate: quarantine and verify before public exposure; customer images stay private and are excluded from shared PWA cache.
- [ ] Public catalog caching is separated from authenticated responses; logout/account switching clears or invalidates any private client cache.
- [ ] Production secrets are managed per environment. CI logs, source maps, client bundles, crash reports, and support tickets are checked for leakage.
- [ ] Database backup policy includes encryption, least-privilege restore access, point-in-time recovery where affordable, retention, and a timed restore test; RPO/RTO are approved.
- [ ] Production privacy notice, consent, data-retention/deletion, and applicable Sri Lankan legal obligations are reviewed by the responsible project/organization owner; this document is not legal advice.
- [ ] Threat model covers account enumeration, CSRF, XSS, IDOR/BOLA, privilege escalation, SQL injection, upload abuse, object URL leakage, video provider callbacks/webhooks, dependency supply chain, and denial-of-service.

## Phase 3 security baseline

The technology and hosting planning baseline is P3-01/P3-02. Approved security targets are P3-06 through P3-15; they are not evidence of implementation. Remaining implementation-specific controls include:

- Sanctum stateful browser sessions with exact CORS, CSRF, Secure/HttpOnly and SameSite settings for the React web clients.
- Separate mobile bearer-token authentication with secure Keystore/Keychain storage and a reviewed lifecycle; no browser CSRF cookies on mobile.
- Least-privilege application database role and least-privilege provider credentials.
- Named Super Admin, Content Admin and Support Admin roles; mandatory MFA and audited recovery.
- Customer verification/reset/suspension/export/deletion controls.
- Separate public recipe media and private temporary customer uploads.
- Encrypted backups, least-privilege restore access and a documented restore test.
- CI checks on `main`; the owner did not require pull requests or reviewer approval. Enforced force-push/branch-deletion blocking remains unavailable on the current GitHub plan.

No security configuration, credential, provider service or user account is created during Phase 3.

### Remaining security design and verification gaps

The role names, mandatory MFA, customer lifecycle, session targets, 24-hour temporary-image retention, and backup/recovery targets are recorded as owner-approved directions. Exact action grants, MFA recovery operators, mail provider, production origins, edge request quotas, callback/webhook validation, legal obligations, provider cost/capability evidence, and enforcement of GitHub branch rules remain open. The owner is final accountable approver; technical and recipe-data reviewers provide evidence-based advice without overall approval authority.
