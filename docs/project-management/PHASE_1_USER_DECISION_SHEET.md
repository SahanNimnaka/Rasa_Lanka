# RasaLanka 2.0 — Phase 1 User Decision Sheet

**Prepared:** 2026-12-08
**Purpose:** Collect the owner decisions or explicit deferrals needed for Phase 1 sign-off.
**Status:** Historical decision sheet; retained without renumbering. The owner recorded the 16 decisions listed as P1-01–P1-16 in [DECISION_REGISTER.md](DECISION_REGISTER.md). The owner separately approved this sheet's item 11 (ingredient quantity preservation principles) on 2026-12-08 and deferred final schema design to Phase 2.

> **Decision-numbering clarification:** The owner-response record's P1-11 is media handling. This sheet's item 11 is the ingredient quantity data contract (DATA-11), separately approved by the owner on 2026-12-08. The 16 P1-01–P1-16 rows in the register retain their original numbering and wording; this note does not merge or renumber them. See [DECISION_REGISTER.md](DECISION_REGISTER.md) and [PHASE_1_SIGNOFF_REVIEW.md](PHASE_1_SIGNOFF_REVIEW.md).

This historical sheet is based on the [Phase 1 completion report](PHASE_1_COMPLETION_REPORT.md), [Phase 1 completion checklist](PHASE_1_COMPLETION_CHECKLIST.md), and [decision register](DECISION_REGISTER.md). Recommendations on unapproved topics remain proposals; Decision Sheet item 11 / DATA-11 is now owner-approved as recorded below. The six customer-facing categories are already confirmed and are not being reopened.

## Confirmed decisions (no response needed)

- The customer-facing categories are exactly **Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin**.
- Jack and Polos recipes belong under **Jackfruit**, while their recipe identities/source lineage remain distinct.
- No application implementation or data import proceeds without the required explicit approval.

## Decisions for owner review

### 1. Technical baseline

**What needs deciding:** Should the observed stack be the planning baseline: React 19, Vite 8, React Router DOM 7; Laravel 13/PHP 8.5; and PostgreSQL 18.7? This does not authorize dependency changes.

**Why it matters:** Architecture, hosting compatibility, and later test/CI versions depend on the stack. Installed versions are evidence of what is present, not proof that each one was selected as the long-term target.

**Recommendation (proposal):** Accept the observed stack as the provisional baseline and recheck supported versions before implementation/deployment.

**Other reasonable options:**

- Choose a different supported version now and document why.
- Keep the stack provisional and defer the final version pins until Phase 3, before implementation starts.

**Advantages and disadvantages:** A provisional baseline lets planning continue with known local tools and avoids unnecessary upgrades. A later recheck means exact versions are not frozen today. Choosing a different stack now may better fit hosting or team needs, but requires compatibility review and could require changes to existing work.

**Timing:** Phase 1 must either accept a provisional baseline or explicitly defer final pins to Phase 3. Exact deployment versions can be decided in Phase 3.

### 2. Customer/admin application layout

**What needs deciding:** Keep separate customer and admin web apps, or use one app with separate customer/admin areas?

**Why it matters:** This affects deployment, access boundaries, shared components, routing, and how the API is configured.

**Recommendation (proposal):** Keep two separate web apps using the shared Laravel API, as the current architecture describes.

**Other reasonable option:** One web app with separate customer and admin route areas.

**Advantages and disadvantages:** Two apps make it easier to keep admin screens and release settings separate, at the cost of maintaining two frontends. One app may reuse more code and simplify deployment, but requires careful access boundaries and can couple customer/admin releases.

**Timing:** Decide the direction or defer it explicitly to Phase 3 before frontend architecture work continues.

### 3. Local and CI runtime support

**What needs deciding:** Which Node, PHP, PostgreSQL, and optional Docker versions should future development and CI support?

**Why it matters:** Developers and CI need compatible, repeatable environments. The machine currently has Node 24.23.0, PHP 8.5.13, Laravel 13.45.0, and PostgreSQL 18.7/19.0 installations; this alone does not set the team’s support policy.

**Recommendation (proposal):** Use the observed Node 24, PHP 8.5, and PostgreSQL 18 line as the initial compatibility target; decide whether Docker/devcontainer support is needed when CI is planned. Keep PostgreSQL 19 out of the target until hosting and backup compatibility are checked.

**Other reasonable options:** Support multiple runtime versions; choose PostgreSQL 19; or defer all CI pins until Phase 3.

**Advantages and disadvantages:** One target is simpler to document and validate, but offers less flexibility. Supporting multiple versions improves portability but increases testing work. Deferring pins avoids premature commitment but means implementation cannot start with a complete CI matrix.

**Timing:** Choose a provisional target or defer it to Phase 3 before CI/build setup. No installation or configuration change is requested here.

### 4. Recipe category assignment

**What needs deciding:** Can one recipe be assigned to exactly one of the six approved categories, or can it appear in more than one?

**Why it matters:** This determines how the database links recipes to categories and how category filters behave. It does not change the fixed six-category list.

**Recommendation (proposal):** Use one category per recipe unless a real product requirement needs multiple categories.

**Other reasonable option:** Allow multiple category assignments.

**Advantages and disadvantages:** One category is simpler to maintain and makes category membership clear, but a recipe cannot appear in two categories. Multiple categories support cross-listing, but add editing and consistency work and may make counts/filters less clear.

**Timing:** Decide now before schema/API design is frozen, or explicitly defer to Phase 3 before database design approval.

### 5. Admin editing of categories

**What needs deciding:** Beyond seeing the categories, may admins change display order or descriptive display details? The canonical category names themselves are fixed by the approved scope.

**Why it matters:** This sets the boundary for admin permissions and prevents accidental changes to the approved category set.

**Recommendation (proposal):** Permit admins to adjust display order and approved descriptive display details; do not permit creating, deleting, or renaming canonical categories.

**Other reasonable options:** Keep categories read-only for admins; or allow broader category management only after a new requirement is approved.

**Advantages and disadvantages:** Limited display editing lets staff correct presentation without changing taxonomy. Read-only is safer but makes even harmless corrections require a developer. Broader management is flexible but conflicts with the fixed six-category scope unless carefully constrained.

**Timing:** Decide with category assignment cardinality, or defer both to Phase 3 before schema/API/admin design is approved.

### 6. Local browser/API hostname

**What needs deciding:** Use one consistent local hostname for the customer app and API, such as `localhost` or `127.0.0.1`?

**Why it matters:** Browser cookies, CSRF checks, CORS, and Sanctum stateful domains depend on the host matching across the frontend and API. Current examples mix the two names.

**Recommendation (proposal):** Use `localhost` consistently for browser-facing local development because the API examples already use it for the app URL, CORS, and Sanctum domains. Align all examples only in an approved configuration task.

**Other reasonable option:** Use `127.0.0.1` consistently across the frontend and API examples.

**Advantages and disadvantages:** Either works if used consistently. `localhost` aligns with more current browser/API examples; `127.0.0.1` can make the loopback address explicit. Mixing them causes cookie and CSRF problems.

**Timing:** Decide before local browser-auth integration; may be deferred to Phase 3 if no integration work occurs earlier.

### 7. Production customer, admin, and API origins

**What needs deciding:** Which production domains will host the customer app, admin app, and API, and whether they will be on the same site for cookie-based login?

**Why it matters:** The choice affects secure cookies, CSRF, CORS, and deployment configuration.

**Recommendation (proposal):** Defer the exact domains until a hosting/provider choice exists; require the three origins and cookie relationship to be documented before production auth configuration.

**Other reasonable option:** Choose a domain/subdomain plan now, independent of final hosting.

**Advantages and disadvantages:** Deferring avoids selecting names that the host cannot use, but keeps production auth design provisional. Choosing early lets the team design around the final URLs, but may need revision if the hosting choice changes.

**Timing:** Can be deferred to Phase 3, before hosting or production authentication is configured.

### 8. Admin roles and privileged actions

**What needs deciding:** Which admin roles exist and what each role may do, including viewing customer details, changing customer status, editing recipes, publishing, and managing other admins?

**Why it matters:** Admin access can expose customer data or change published content. The server needs clear permission rules before admin/API implementation.

**Recommendation (proposal):** Use least privilege: define a small set of named roles, grant only task-specific permissions, and restrict role assignment and sensitive customer actions to a higher-trust role. Finalize the role/action table before admin development.

**Other reasonable options:** One trusted admin role for a small single-owner project; or a more detailed role matrix for multiple staff types.

**Advantages and disadvantages:** A small role set is easier to operate but may grant too much access as the team grows. A detailed matrix limits access more precisely but takes longer to design and review.

**Timing:** Can be deferred to Phase 3, but must be decided before admin authentication, customer-management, or content-management implementation.

### 9. Admin MFA, recovery, and session rules

**What needs deciding:** Is multi-factor authentication required for admins? How do admins recover access, and when do sessions expire or get revoked?

**Why it matters:** These rules protect the admin area if a password is stolen or an account should lose access.

**Recommendation (proposal):** Require MFA for admin accounts, use a documented recovery process, and support server-side session revocation. Set exact idle/maximum session durations after the threat and operating needs are reviewed.

**Other reasonable options:** Require MFA only for high-privilege roles; or begin with password-only access and a documented upgrade gate.

**Advantages and disadvantages:** MFA lowers account-takeover risk but adds sign-in and recovery steps. Restricting it to high-privilege roles is easier for staff but leaves other admin accounts less protected. Password-only is simpler but provides weaker protection.

**Timing:** Decide the policy or approve a dated deferral now; exact expiry values can be finalized in Phase 3 before admin authentication is built.

### 10. Customer account lifecycle

**What needs deciding:** Is email verification required? Must customers be able to reset passwords? What happens when an account is suspended, deleted, or asks to export data?

**Why it matters:** These choices affect API routes, email delivery, privacy notices, and retention behavior.

**Recommendation (proposal):** Require email verification, provide password reset, and define export/deletion and suspension behavior before customer-account implementation. Choose the email provider later with hosting.

**Other reasonable options:** Defer verification for a limited prototype; use a different sign-in method; or postpone account deletion/export policy to a privacy review before release.

**Advantages and disadvantages:** Verification and reset improve account control but require email delivery and extra flows. A prototype with fewer checks is faster but should not be mistaken for a release-ready account system. Deferring deletion/export leaves privacy behavior unresolved.

**Timing:** Can be deferred to Phase 3, but must be decided before registration/account lifecycle implementation or public release.

### 11. Ingredient quantity data contract

**What needs deciding:** Should the recipe data/API preserve original quantity wording, units, source references, qualitative quantities, omissions, size descriptions, and ranges? How should optional parsed numeric/range values be stored?

**Why it matters:** A numeric-only amount cannot represent values such as “to taste,” missing amounts, approximate sizes, or ranges without losing information or inventing values. Quantity choices also affect scaling and display.

**Approved by owner (2026-12-08):** Preserve exact original quantity wording, original units, and source references. Create parsed numeric values only when supported by evidence. Do not invent missing quantities, automatically select range endpoints, or perform unsupported unit conversions. Defer final database/API quantity schema design until Phase 2, after reviewing the recipe data and outstanding quantity issues.

**Other options (not selected):** Require a numeric value for every published ingredient and exclude unquantified records; or defer both preservation rules and schema design to Phase 2. The first option risks excluding valid qualitative ingredients; the second would have left the evidence-preservation requirement unsettled during Phase 2 review.

**Advantages and disadvantages:** Preservation rules protect evidence and avoid invented values, but later display and scaling need explicit behavior. Deferring schema design avoids freezing a model before all 57 qualitative/missing/descriptor records and 50 ranges are reviewed, but means no schema/API freeze until that review and owner approval.

**Timing:** The preservation principles and Phase 2 schema deferral are approved. Detailed dispositions of the 57 records and 50 ranges, followed by final schema design, remain Phase 2 work.

### 12. Recipe and customer image/video scope, access, and retention

**What needs deciding:** Which images/videos are needed for recipes, instructions, and customer ingredient capture? Which are public or private? How long are customer photos and abandoned uploads retained?

**Why it matters:** Public recipe media and private customer uploads need different access controls. Retention affects customer privacy and storage costs.

**Recommendation (proposal):** Separate public, approved recipe media from private customer images; do not use customer images for model training. Keep customer images temporary and set an explicit deletion period before uploads are implemented.

**Other reasonable options:** Defer customer image upload; use recipe video links hosted by approved third parties; or host all recipe media with a selected provider after security review.

**Advantages and disadvantages:** Separating media types is clearer for privacy and access, but requires separate handling rules. Deferring customer uploads reduces privacy/storage work but limits that workflow. Third-party video hosting reduces storage/processing duties but adds provider, licensing, and availability dependencies.

**Timing:** Scope and privacy rules can be deferred to Phase 3, before media or upload features are implemented. No images are to be uploaded or sent to an AI provider as part of this decision sheet.

### 13. Hosting provider, region, and budget

**What needs deciding:** Where will the frontends, API, database, images, and videos run? Which country/region is acceptable, and what is the spending limit?

**Why it matters:** Hosting determines supported software versions, data location, network layout, operating cost, backups, and available media features.

**Recommendation (proposal):** Defer provider, region, and budget until requirements and expected use are clear; compare the documented hosting options in Phase 3 before signing up or deploying.

**Other reasonable options:** Select the current documented Cloudflare/Render proposal after validating costs and region; choose a Laravel-focused host plus separate PostgreSQL/media services; or use a university-approved host.

**Advantages and disadvantages:** Deferring avoids spending against unconfirmed requirements but leaves production architecture open. Selecting a provider early can clarify technical limits and costs, but risks lock-in or a poor regional/cost fit.

**Timing:** Can be deferred to Phase 3, but must be decided before any production account, service, or deployment is created.

### 14. Backup and recovery targets

**What needs deciding:** How much recent data could the project tolerate losing, how quickly must service be restored, and how often should backups be tested?

**Why it matters:** These targets determine backup frequency, retention, storage cost, and restore procedures.

**Recommendation (proposal):** Do not invent numeric targets now. Agree on recovery point and recovery time targets after deciding whether this is a coursework demo or a continuing production service; require a restore test before release.

**Other reasonable options:** Adopt a minimal demo target with manual backup/restore; or set stricter production targets with scheduled backups and tested recovery.

**Advantages and disadvantages:** A demo target costs less but allows longer recovery or more data loss. Stricter targets improve resilience but add ongoing cost and operational work.

**Timing:** Can be deferred to Phase 3, before production deployment.

### 15. Branch, review, and CI policy

**What needs deciding:** Should future changes use pull requests and required checks? Who reviews them? Should `main` be protected?

**Why it matters:** GitHub currently reports `main` unprotected with no required status checks. A future workflow should protect shared history and catch problems before release.

**Recommendation (proposal):** Before implementation, agree a lightweight pull-request workflow for `main`, require applicable CI checks, and prohibit force-push/history rewriting. Set reviewer rules to match the actual team size.

**Other reasonable options:** Use direct commits for a solo coursework repository with backups; or use a stricter review/CI policy for a team or production project.

**Advantages and disadvantages:** Pull requests and checks make changes easier to review and reduce accidental breakage, but add process and require CI setup. Direct commits are faster for one person but provide less review and protection. Strict checks improve consistency but can slow a small team.

**Owner decision recorded (2026-12-09, P1-14/P3-13):** This is a private, single-developer project. Direct commits and pushes to `main` are allowed. Pull requests are not required. Mandatory reviewer approval is not required. Automated CI checks must run on pushes to `main`. Force pushes must be blocked. Branch deletion must be blocked. This records the workflow decision only; GitHub settings/CI are not changed by this document and development authorization remains separate and outstanding.

**Timing:** Decided 2026-12-09 for workflow direction. Authenticated GitHub protection verification and any CI/ruleset configuration remain later implementation-stage actions after separate authorization.

### 16. Requirements, UAT, and release approver

**What needs deciding:** Who has final authority to approve requirements, recipe-data readiness, user acceptance testing (UAT), and production releases?

**Why it matters:** Without a named approver, it is unclear who can close decisions or accept a release.

**Recommendation (proposal):** Name one accountable project owner for final approval and identify any separate technical or recipe-data reviewer required for specialist validation.

**Other reasonable options:** Assign approvals to a supervisor, project team vote, or separate product, technical, and data owners.

**Advantages and disadvantages:** One owner makes decisions clear and timely, but can create a bottleneck. Shared or specialist approvals improve review coverage but require clear boundaries to avoid conflicting sign-off.

**Timing:** Identify the approval role now for Phase 1 sign-off. The named UAT/release approver must be recorded before Phase 3 release planning.

## Phase 1 work that is not an owner decision

The 47-item `OPEN_QUESTIONS.md` crosswalk is complete and has been checked against all original question IDs. It does not reopen the confirmed six-category scope. The remaining Phase 1 owner decision is the quantity contract below (Decision Sheet item 11 / DATA-11); the register, checklist, completion report, and final sign-off review track its status.

## Other open register items routed to later phases

The following source-level and integration tasks may remain open for Phase 1 sign-off when their later-phase gates are explicit. DATA-11's preservation/deferral decision is approved; the final schema and source-level quantity decisions remain Phase 2 work:

- **Phase 2 data approval:** decide whether the CHI-004 v3 candidate is approved as the production source only after the source and recipe review is complete (DATA-02).
- **Phase 2 quantity/source review:** decide the BRI-002, JAC-004, CHI-008, DHA-006, POT-003, and PUM-002 dispositions after reviewing their evidence (DATA-03 through DATA-09); review the 50 numeric ranges separately (DATA-10).
- **Decision Sheet item 11 / DATA-11:** approved preservation principles; final schema/API quantity design deferred to Phase 2. Do not treat this as approval of a schema or data transformation.
- **Before application database integration:** verify the selected PostgreSQL endpoint with credentials available through the approved local setup and confirm the RasaLanka database/role (ARCH-04). This is a technical verification gate, not a new product decision; no credentials are requested by this sheet.

## How to respond

Decision Sheet item 11 / DATA-11 is approved as recorded. It is distinct from decision-register P1-11 (media). Phase 1 was formally approved on 2026-12-09. No schema, import, transformation or application development is authorized by this sheet.
