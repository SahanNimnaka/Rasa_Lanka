# RasaLanka 2.0 — Functional Requirements

**Status:** Approved product and technical directions are recorded in the decision register; unresolved behavior is explicitly marked as a gate. M1 currently implements only a subset of customer authentication. P4-06 adds a Flutter customer mobile app as a third frontend; it is proposed only and is not implemented.

**Implementation gap:** C-01 requires verified customer email and password reset. The M1 API does neither yet and currently authenticates immediately after registration. Do not describe the customer account lifecycle as complete or release it until the approved verification/reset flows and email delivery are implemented and tested. No mobile app, Flutter project, mobile dependency, or mobile test exists.

## Actors and access

- **Visitor:** browse published recipes and categories; use public search.
- **Customer (React web app or Flutter mobile app):** register, authenticate, manage own profile and ingredient list, receive recommendations, and follow cooking instructions. Both customer clients expose the same customer requirements and use the same server-side authorization.
- **Administrator:** use protected admin pages and APIs according to assigned permissions.
- **System:** provides validated recipe data, media delivery, recognition mock boundary, audit events, and aggregate dashboard metrics.

Authentication is not authorization. Admin-only operations must be denied by the API to customers and unauthenticated callers regardless of frontend route visibility.

## Customer requirements

| ID | Requirement | Acceptance outcome |
|---|---|---|
| C-01 | Register and authenticate | Registration requires email verification; invalid/duplicate credentials return clear field-level errors. Password reset is required. |
| C-02 | Sign in/out | Sign-in establishes a protected session; sign-out invalidates it. Protected requests without a valid session are rejected. |
| C-03 | Manage profile | An authenticated customer can read and update only their own permitted profile fields. |
| C-04 | Capture/upload an ingredient image | The mobile-first UI offers camera capture where supported and a file-selection fallback; it explains permission/errors. Customer uploads are private and temporary; exact access/retention rules must be defined before upload implementation. HTTPS and browser permission are required for camera access. |
| C-05 | Show mock recognition results | The system returns a clearly identified mock/manual result through a replaceable recognition boundary. No model, training data, or model pipeline is required. |
| C-06 | Manage ingredients | The customer can add, edit, and remove ingredient entries and manage available quantity and unit where provided. |
| C-07 | Choose servings | The customer selects the desired recipe serving count. |
| C-08 | Scale quantities | Recipe quantities are scaled against base servings and displayed with units; rounding/display policy is TBD. |
| C-09 | Recommend recipes | Recommendations are based on the user's available ingredients and published recipe requirements; results identify included and missing ingredients. Ranking/partial-match policy is TBD. |
| C-10 | Browse and search | The customer can browse/search published recipes and filter by exactly six approved categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos recipes appear under Jackfruit while retaining recipe identity/origin. |
| C-11 | Preserve recipe identities | Jackfruit and Polos recipes appear in the Jackfruit category while retaining their separate identity/origin in recipe content and administration. |
| C-12 | View recipe details | Details show published recipe description, base servings, ingredient quantities, ordered instructions, and available published videos. |
| C-13 | Play recipe videos | The customer can select and play each published video, with accessible title/description and usable mobile controls. |
| C-14 | Follow cooking steps | Steps are presented in order; progress/check-off behavior is a product choice (TBD). |
| C-15 | Optional favourites | Data model may support favourites, but customer-facing favourite behavior is not a committed MVP requirement until confirmed. |

### Customer platform parity — React web and Flutter mobile (P4-06)

C-01 through C-14 apply to **both** customer platforms. The Flutter app is a second presentation of the same customer requirements, not a separate product scope. Parity covers:

1. Splash/onboarding; registration, login, logout, and profile.
2. Ingredient image capture/upload, using native camera/gallery permission handling on Android and iOS.
3. The existing mock/manual recognition boundary and customer confirmation of candidates. No model training or new AI integration is authorized.
4. Ingredient selection, editing, and quantity entry.
5. Serving selection and the approved P4-01 age-group estimate calculation, including the estimate label, original-amount display, and no-scaling rules for ranges, to-taste/as-needed, unparsed amounts, whole aromatics, and unsupported serving counts.
6. Recommendations with included and missing ingredients.
7. Recipe search and the six fixed categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos remain under Jackfruit.
8. Recipe details with quantities, multiple published videos, and step-by-step cooking.

The same fixed taxonomy, quantity-preservation rules (DATA-11), publication visibility, ownership checks, and error semantics apply. Mobile authentication uses a bearer token, not the browser cookie/CSRF session; C-02's protected-session outcome still applies. Token lifecycle, secure storage, and revocation are gates for the mobile authentication design. No endpoint or payload is defined by this parity statement.

## Admin requirements

| ID | Requirement | Acceptance outcome |
|---|---|---|
| A-01 | Secure admin login | Admin authentication is separate in UX and protected by server-side least-privilege named roles, rate limits, secure sessions, and mandatory MFA for all admin accounts. Finalize session expiry, recovery, and revocation before implementation. |
| A-02 | Dashboard | Authorized admins see agreed statistics (metrics and definitions TBD), using aggregate queries and appropriate authorization. |
| A-03 | Customer management | Authorized admins can search/view customers and take only explicitly approved actions. Destructive/sensitive actions are audited. |
| A-04 | Recipe CRUD | Authorized admins can create, read, update, and archive/delete recipes with required validation. |
| A-05 | Ingredient CRUD | Authorized admins can maintain canonical ingredients and any agreed aliases. |
| A-06 | Category administration | Each recipe has exactly one main category from the fixed six. Admins may edit display order and descriptive display details only; they cannot create, delete, or rename canonical categories. Jack and Polos belong under Jackfruit. |
| A-07 | Multiple videos per recipe | A recipe may have zero or more videos (one-to-many); authorized admins can add/manage multiple entries. |
| A-08 | Video metadata/order | Admins can set title, description, thumbnail, and display order. |
| A-09 | Video lifecycle | Admins can replace/delete a video and independently publish/unpublish videos. Deleting/replacing media must not leave a broken published reference. |
| A-10 | Recipe lifecycle | Admins can publish/unpublish recipes. Unpublished recipes and their media must not appear in customer-facing results. |
| A-11 | Admin profile/settings | Admins can manage their own allowed profile data and relevant settings; global settings permissions are restricted. |
| A-12 | Auditability | Sensitive admin actions (role changes, customer actions, recipe/video lifecycle, settings) record actor, action, target, time, and safe change context. |

## Content and import requirements

Original source workbooks listed in the brief:

1. `Brinjal_Recipes_Final_Completed.xlsx`
2. `Chicken_Recipes_Final_Completed(1).xlsx`
3. `Jackfruit_Recipes_Final_Completed(1).xlsx`
4. `Parippu_Recipes_Final_Completed(1).xlsx`
5. `Polos_Recipes_Final_Completed.xlsx`
6. `Potato_Recipes_Final_Completed.xlsx`
7. `Pumpkin_Recipes_Final_Completed.xlsx`

This is a historical source-inventory note; the source files and reconciliation are recorded in [RECIPE_WORKBOOK_AUDIT_REPORT.md](../../data/recipes/reports/RECIPE_WORKBOOK_AUDIT_REPORT.md). It does not define the current customer taxonomy. The owner confirmed exactly six categories on 2026-12-08: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. The earlier eight-category statement is superseded. Do not import until the authoritative current source set, row-level identity mapping, and exception report are approved. Do not create sample or guessed recipe rows.

## Quality attributes to turn into measurable acceptance criteria

- **Mobile-first:** responsive layout, touch-friendly controls, camera/file fallback, and readable cooking steps.
- **Accessibility:** keyboard use, semantic controls, focus management, labels, contrast, and accessible validation/media controls.
- **Reliability:** recoverable upload failures, consistent API errors, safe retries for idempotent operations, and transactional recipe updates.
- **Performance:** paginated/searchable lists, bounded image sizes, lazy media loading, and indexed query paths. Numerical budgets TBD.
- **Privacy:** customer data and uploaded images are access-controlled; define retention and deletion policies before production.
- **PWA:** installability and offline scope are distinct; offline access to public recipes versus authenticated data requires an explicit policy.
- **Mobile app:** Android and iOS release builds, touch targets, native permission handling, secure token storage, app lifecycle/background behavior, crash reporting, and a device acceptance matrix are required before release. Offline behavior is not approved and must not be assumed.

## Review confirmation and gaps (unapproved)

### Confirmed requirements

The C-01–C-14 and A-01–A-12 tables capture the confirmed feature set in the brief, including authentication, customer pantry quantities, serving scaling, missing ingredients, categories, ordered instructions, multiple videos, admin catalog management, publication, profile and RBAC. C-15 remains optional, not confirmed. P4-06 applies C-01–C-14 to both the React customer website and the proposed Flutter app without adding a new feature. No recipe content may be invented. The approved category list is exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit while retaining recipe identity/origin.

### Corrections needed for completeness

1. **Recipe images:** The brief includes image capture/upload for customer ingredients, but recipe cover/image upload and admin image management are not stated explicitly. They are also missing from the recipe schema and admin API outline. Confirm whether recipe images are required; if yes, define image metadata, alt text, ordering (if multiple), replacement/deletion, and publication behavior.
2. **Category rules — owner decision recorded:** Exactly six customer-facing categories are approved and fixed; each recipe has one main category. Admins may edit display order and descriptive display details only. No schema/API contract is frozen by this requirement.
3. **Mock recognition:** Confirm whether customer image upload actually occurs in mock phase or whether manual entry alone is enough. If uploaded, define retention and whether the result is a fixed mock response or manually selected candidates. Recognition results must be labeled simulated and user-confirmed before pantry update.
4. **Recommendations and guest use:** Browsing is public; pantry is account-scoped in the proposed design. Decide whether recommendations require sign-in or support a temporary guest pantry. Define match threshold/ranking and quantity comparison.
5. **Account lifecycle — partially decided:** Email verification and password reset are required. Define suspension, deletion, and data-export behavior before public release; select the email provider and finalize session expiry/recovery/revocation before implementation.
6. **Admin customer management:** The brief confirms management but not allowed actions. Define whether admins may view, suspend/reactivate, delete, export, or initiate resets; require least privilege and audit.
7. **Admin settings:** “Relevant system settings” lacks a bounded list. Define settings, who can edit each, validation, audit, and rollback. Avoid arbitrary application configuration editing.
8. **Video requirements:** Multiple items, metadata, ordering, replacement/delete, publish/unpublish are confirmed. Allowed formats, max duration/size, subtitle/caption support, external URL policy, and transcoding/adaptive playback are unresolved.
9. **Cooking flow:** Ordered steps are confirmed. Saved progress/check-off, timers, voice, or step media are not confirmed and must remain optional.
10. **Accessibility/localization:** Sinhala/Tamil/English support, locale-specific units, screen-reader target, and WCAG conformance target are not stated. Decide before design freeze.
11. **Quality measures:** Replace “100% complete” milestone labels with measurable acceptance criteria and an agreed test matrix; no system can promise defect-free completion solely from a feature checklist.

### Scope conflict requiring owner decision

The earlier baseline explicitly says AI model training and integration are deferred and the system must not depend on a model. A later architecture bullet mentions a separate recognition service “integrated at the final stage.” Keep the RecognitionPort/mock implementation only unless the owner explicitly approves a separate later integration milestone. This review does not authorize model work.

### Workbook audit status — 2026-12-08

Historical audit snapshot: ten workbooks/44 worksheets were reported; the category workbooks and consolidated workbooks contained conflicting identities. That inventory does not override the current CHI-004 v3 candidate. The current approved customer-facing category list is exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin; Jack and Polos belong under Jackfruit. This resolves the category list, not recipe/source reconciliation; the candidate is not import-ready. See the audit report and current status report.
