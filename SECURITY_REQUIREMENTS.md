# RasaLanka 2.0 — Security Requirements

**Status:** Baseline requirements and recommendations; detailed threat model and compliance review remain necessary before launch.

## Identity and authentication

- Use secure password hashing through Laravel's supported mechanisms; never log, email, or expose plaintext credentials.
- Require HTTPS in production; secure, HttpOnly, SameSite cookies and CSRF protections for browser sessions.
- Apply login, registration, recovery, and recognition/upload rate limits; prevent account enumeration where practical.
- Use short, controlled session lifetimes and invalidate sessions on logout/password change/suspension.
- Do not store first-party auth tokens in local storage. Separate user-facing and admin auth UX and consider separate session configuration.
- Require admin MFA as a recommendation; approve enrollment, recovery, and emergency access rules before implementation.
- Password reset and email verification depend on selecting an email provider and deciding product policy.

## Authorization and RBAC

- Deny by default; enforce route middleware plus policies/resource-level checks.
- Roles/permissions are server-derived. Never accept role, permission, owner ID, publish status, or admin flags from an untrusted client without authorization.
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
- For temporary recognition images, define retention and deletion, do not send them to an AI service, and avoid logging image contents or public URLs.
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

- [ ] Same-site customer/admin/API deployment domains are chosen; Sanctum stateful domains, CSRF, trusted origins, cookie scope, `Secure`, `HttpOnly`, and `SameSite` settings are documented and browser-tested.
- [ ] Session fixation protection, session renewal after login/privilege change, logout invalidation, idle/absolute expiry, password-change revocation, and concurrent admin sessions are defined.
- [ ] Admin MFA decision includes recovery, enrollment/removal permissions, and incident/emergency process; MFA recommendation is not yet a confirmed requirement.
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

### Security design gaps identified in document review

The existing baseline is strong on API-side RBAC, upload validation, cookies, secrets, and private storage, but it does not yet define the role-permission matrix, precise session expiry/revocation, MFA recovery, WAF/edge request limits, callback/webhook signature validation (if a media provider uses callbacks), customer deletion/export, or measurable backup/recovery targets. Resolve these before production; they are not reasons to add packages or start implementation now.
