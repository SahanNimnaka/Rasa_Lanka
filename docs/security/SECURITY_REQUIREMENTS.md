# RasaLanka 2.0 — Security Requirements

**Status:** Baseline requirements and recommendations; detailed threat model and compliance review remain necessary before launch.

## Identity and authentication

- Use secure password hashing through Laravel's supported mechanisms; never log, email, or expose plaintext credentials.
- Require HTTPS in production; secure, HttpOnly, SameSite cookies and CSRF protections for browser sessions.
- Apply login, registration, recovery, and recognition/upload rate limits; prevent account enumeration where practical.
- Require customer email verification and password reset. Define suspension, deletion and data-export behavior before public release.
- Use short, controlled session lifetimes and invalidate sessions on logout/password change/suspension. Finalize exact expiry, recovery and revocation policies before implementation.
- Do not store first-party auth tokens in local storage. Separate user-facing and admin auth UX and consider separate session configuration.
- Require MFA for every admin account. Finalize enrollment, recovery and emergency-access rules before implementation.
- Select an email delivery provider before implementing the owner-required verification and password-reset flows.

## Authorization and RBAC

- Deny by default; enforce route middleware plus policies/resource-level checks.
- Roles/permissions are server-derived. Never accept role, permission, owner ID, publish status, or admin flags from an untrusted client without authorization.
- Owner direction: use a small set of named admin roles with least-privilege permissions. Define the exact role/action matrix before admin implementation.
- Ensure customers access only their own profile, pantry, image uploads, and private resources.
- Restrict customer management, catalog mutation, publication, upload replacement/deletion, settings, role assignment, and audit access to explicit permissions.
- Test unauthorized, cross-user, privilege-escalation, and unpublished-resource cases as negative tests.
- Audit high-risk admin actions without logging secrets or excessive PII.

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

## Logging, monitoring, and response

- Structured logs and metrics must exclude passwords, cookies, bearer tokens, reset secrets, and unnecessary image/PII content.
- Record admin actor/action/target/time and request correlation ID for sensitive changes; limit access and establish retention.
- Alert on repeated auth failures, privilege failures, upload abuse, elevated API error rates, storage/queue failures, and database health.
- Establish vulnerability reporting, incident ownership, credential rotation, backup recovery, and breach response procedures before production.

## AI boundary security

- The initial recognition feature is mock/manual only. There is no model endpoint, training pipeline, dataset, or external image transfer.
- Validate/authorize image inputs even for mock behavior. Treat future recognition results as untrusted suggestions requiring user confirmation.
- A later provider integration requires separate approval, privacy/data-transfer assessment, retention policy, provider authentication, timeout/rate limits, schema validation, cost controls, and security testing.

## Review checklist — additional decisions before launch

- [ ] Production customer/admin/API domains are selected after hosting; Sanctum stateful domains, CSRF, trusted origins, cookie scope, `Secure`, `HttpOnly`, and `SameSite` settings are documented and browser-tested. Local browser/API development uses `localhost` consistently.
- [ ] Session fixation protection, session renewal after login/privilege change, logout invalidation, idle/absolute expiry, password-change revocation, and concurrent admin sessions are defined.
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

The technology and hosting planning baseline is P3-01/P3-02. Implementation-specific controls remain:

- Sanctum stateful browser sessions with exact CORS, CSRF, Secure/HttpOnly and SameSite settings.
- Least-privilege application database role and least-privilege provider credentials.
- Named Super Admin, Content Admin and Support Admin roles; mandatory MFA and audited recovery.
- Customer verification/reset/suspension/export/deletion controls.
- Separate public recipe media and private temporary customer uploads.
- Encrypted backups, least-privilege restore access and a documented restore test.
- Protected `main`, pull-request review and required CI checks before implementation milestones are promoted.

No security configuration, credential, provider service or user account is created during Phase 3.

### Security design gaps identified in document review

The owner has decided on a small named least-privilege role set, mandatory MFA for all admins, required customer email verification/password reset, and temporary private customer uploads separated from public recipe media. Exact role/actions, session expiry/recovery/revocation, media access/retention, customer suspension/deletion/export, WAF/edge request limits, callback/webhook validation (if a provider uses callbacks), and numerical backup/recovery targets remain gated as stated above. The owner is final accountable approver; technical and recipe-data reviewers provide evidence-based advice without overall approval authority. Do not add packages or start implementation through this documentation update.
