# RasaLanka 2.0 — Step 2 Owner Review Bundle

Generated read-only. No files staged/committed/pushed. No DB or Step 3 changes.

## Implementation status (reconstruction, 2026-12-10)

**Where:** worktree `.kilo/worktrees/sunrise-attempt`, branch `prepare-step-2-owner-review-bundle`, base `bef449b`. Nothing staged, committed or pushed. No Step 3 work.

### What was implemented

The Step 2 code files were rebuilt word for word from the Part B listings. The only change was removing the extra blank line the bundle adds at the end of each file:

- 12 models in `api/app/Models/`: AdminActivityLog, Ingredient, MeasurementUnit, Permission, Recipe, RecipeCategory, RecipeIngredient, RecipeInstruction, RecipeMedia, RecipeSource, RecipeValidationReview, Role.
- 3 migrations in `api/database/migrations/`: `2026_12_09_120000_create_reference_and_access_tables`, `2026_12_09_120001_create_recipe_catalog_tables`, `2026_12_09_120002_create_admin_activity_logs_table`.
- 2 tests in `api/tests/Feature/`: DatabaseMigrationRollbackTest, DatabaseSchemaTest.
- `api/app/Models/User.php` received only the Part A changes: casts for `suspended_at`, `deletion_requested_at` and `scheduled_deletion_at`, plus three relationships: `assignedRole()`, `adminActivityLogs()` and `recipeReviews()`.

The medium findings F1 and F2 stay unchanged, as decided in Part D: roles and categories are seed-only.

### What was not applied

- **Part A documentation changes.** The Part A diff also changes 14 documentation and data-report files. These include `DATABASE_DESIGN.md`, `DEVELOPMENT_ROADMAP.md`, `DECISION_REGISTER.md` and three files in `data/recipes/reports/`. None of these changes is in this worktree. So section 5 of the embedded report below ("Documentation and roadmap updated") does **not** describe this worktree.
- **The implementation report file.** `STEP_2_DATABASE_IMPLEMENTATION_REPORT.md` (Part B) was not recreated as its own file. It remains in this bundle as a historical snapshot.

### Verification results

All results below were checked in this session.

| Check | Result |
|---|---|
| `composer install` from the existing `composer.lock` | **PASS.** Installed with no version changes; `composer.lock` is unmodified. |
| Full PHPUnit suite (SQLite `:memory:`, per `phpunit.xml`) | **PASS.** 43 tests, 221 assertions. |
| DatabaseMigrationRollbackTest and DatabaseSchemaTest | **PASS.** 13 tests, 45 assertions: 2 rollback tests and 11 schema tests. |
| `vendor/bin/pint --test` | **PASS** |
| `composer validate --no-check-publish` | **PASS** |
| PostgreSQL 18.7 (`127.0.0.1:5433`, database `rasalanka`, `pgsql_migrator`): `migrate:status` | **PASS (read-only).** All 8 migrations show `Ran`; the 3 Step 2 migrations are in batch 2. Nothing is pending. |
| PostgreSQL 18.7 schema compared with the reconstructed migrations | **PASS (read-only).** The reconstructed migrations were run on a fresh in-memory SQLite database. They were compared with the live database for `users` and the 13 Step 2 tables, covering column names and nullability, foreign keys with their delete/update rules, and non-primary indexes. There were 0 differences. |
| PostgreSQL 18.7 CHECK constraints | **Present.** All 11 named Step 2 constraints exist (`users_account_lifecycle_check` and the 10 in migration `120001`), along with the enum checks. Only the constraint names were compared, not the constraint bodies. |
| PostgreSQL 18.7 data | 6 categories, in the order Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. 4 roles: customer, super_admin, content_admin, support_admin. All other Step 2 tables have 0 rows. |
| PostgreSQL 19 | **Not touched.** |

### Known limitations

- **The reconstructed migration files were not executed against PostgreSQL.** The shared `rasalanka` database already holds the Step 2 schema. `rasalanka_migrator` has neither `CREATEDB` nor `CREATE` on the database, so no isolated scratch database or schema could be made. No migrate, rollback or write commands were run against PostgreSQL. The PostgreSQL-only CHECK constraints are enforced in the live database, but the SQLite test suite does not exercise them (finding F4).
- **Claims in the embedded report below that were not re-checked in this session:** the synthetic PostgreSQL constraint test, the read check through the runtime `pgsql` account, and the workbook SHA-256 hashes. Treat them as historical, unverified claims.
- **Step 2 is not verified by remote CI.**

## Part A — Unstaged Git diff (tracked modifications)

```diff
diff --git a/api/app/Models/User.php b/api/app/Models/User.php index 53ce603..6ceac61 100644 --- a/api/app/Models/User.php +++ b/api/app/Models/User.php @@ -7,6 +7,8 @@  use Illuminate\Database\Eloquent\Attributes\Fillable;  use Illuminate\Database\Eloquent\Attributes\Hidden;  use Illuminate\Database\Eloquent\Factories\HasFactory; +use Illuminate\Database\Eloquent\Relations\BelongsTo; +use Illuminate\Database\Eloquent\Relations\HasMany;  use Illuminate\Foundation\Auth\User as Authenticatable;  use Illuminate\Notifications\Notifiable;   @@ -29,6 +31,24 @@ protected function casts(): array          return [              'email_verified_at' => 'datetime',              'password' => 'hashed', +            'suspended_at' => 'datetime', +            'deletion_requested_at' => 'datetime', +            'scheduled_deletion_at' => 'datetime',          ];      } + +    public function assignedRole(): BelongsTo +    { +        return $this->belongsTo(Role::class, 'role', 'key'); +    } + +    public function adminActivityLogs(): HasMany +    { +        return $this->hasMany(AdminActivityLog::class, 'actor_id'); +    } + +    public function recipeReviews(): HasMany +    { +        return $this->hasMany(RecipeValidationReview::class, 'reviewer_id'); +    }  } diff --git a/data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md b/data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md index 8c34983..c0417ac 100644 --- a/data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md +++ b/data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md @@ -9,9 +9,9 @@  **Final workbook SHA-256:** `8BEC448322776145AFE342E06D62BA574C56DF1F5866C2B2494ED5187F0A98B8`  **Result:** the existing dataset is finalized as a preserved, versioned review workbook. It is structurally validated and not presented as expert-validated or nutrition-validated. No recipe is claimed as approved for external-expert review.   -**Owner direction:** The project owner directed the team to proceed with the existing 47-recipe dataset and collected evidence without waiting for external reviewers. This direction does not create expert validation or approve invented/corrected values. It does not authorize Phase 3, import, schema or application work. +**Owner direction:** The project owner directed the team to proceed with the existing 47-recipe dataset and collected evidence without waiting for external reviewers. This direction does not create expert validation or approve invented/corrected values. At the time of this report it did not authorize Phase 3, import, schema or application work; a later separate Step 2 authorization covers empty schema implementation only.   -> **Later authorization clarification:** Phase 3 technical planning and the separately scoped M1 auth foundation were authorized after this report. Recipe-domain work, content release, schema, correction batches, and imports remain gated; this historical sentence must not be read as cancelling those later planning/auth decisions or authorizing recipe implementation. +> **Later authorization clarification (2026-12-09):** Phase 3 technical planning, M1, and the separately authorized Step 2 database schema implementation were authorized after this report. The empty schema does not alter source values, approve corrections, or authorize recipe import, content release, or expert/nutrition claims.    ---   @@ -212,7 +212,8 @@ All 47 rows retain a source URL and title. Two records lack current live-page ev  | Yield/time release | **FAIL** — 8 discrepancies, unapproved policy |  | Portion/age release | **FAIL / RISK** — unvalidated factors and linear salt/chilli/oil scaling |  | Approval traceability | **FAIL** — 6 of 17 decisions recorded, 0 specialist reviews | -| Import/schema readiness | **FAIL** — P2-15 deferred | +| Schema implementation | **Completed separately under Step 2** — empty tables only; no source rows | +| Recipe import readiness | **FAIL** — P2-15 import authorization and data gates remain open |  | Phase 3 readiness | **NOT READY** |    **Conclusion:** the dataset is a structurally sound, well-documented evidence baseline. It is **not** an approved recipe dataset and must not be described as fully validated, release-ready or import-ready. @@ -227,6 +228,6 @@ All 47 rows retain a source URL and title. Two records lack current live-page ev  4. Owner approves specific correction batches; changes are applied only to a new versioned workbook.  5. This validation is re-run against the new workbook, including row-level unchanged-row comparison.  6. `APPROVED_RECIPE_INVENTORY.md` is reissued with actual approvals and exclusions. -7. Only then may P2-15 schema/import design be considered. +7. The empty Step 2 schema is already implemented. Only after the evidence and owner gates close may recipe import design or import itself be considered.    **Current status: RELEASE NOT AUTHORISED.** diff --git a/data/recipes/reports/PHASE_2_DECISION_REGISTER.md b/data/recipes/reports/PHASE_2_DECISION_REGISTER.md index 4258353..5c164eb 100644 --- a/data/recipes/reports/PHASE_2_DECISION_REGISTER.md +++ b/data/recipes/reports/PHASE_2_DECISION_REGISTER.md @@ -1,7 +1,9 @@  ﻿# Phase 2 Recipe Data Preparation — Decision Register    **Status:** Phase 2 formally approved 2026-12-09 for existing-dataset preservation and structural validation only. External expert/nutrition validation and content-correction approval remain outside this scope. P2 owner dispositions and P2-16 recapture evidence are recorded separately from any future recipe release approval. -**Governing rules:** six approved categories are Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin; Jack and Polos are within Jackfruit. DATA-11 preservation principles are approved. Final database/API quantity schema is deferred. Recipe imports and application development are not authorized. +**Governing rules:** six approved categories are Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin; Jack and Polos are within Jackfruit. DATA-11 preservation principles are approved. Historical Phase 2 schema deferral remains recorded below; a separate later Step 2 owner authorization permits empty schema implementation only. Recipe imports and application development are not authorized. + +> **Later authorization clarification (2026-12-09):** The owner separately authorized and the team implemented the database schema in Step 2. This does not change P2-15's recipe-data import gate, authorize source edits/corrections, or validate recipe content.    | ID | Decision / issue | Evidence and options | Recommendation | Decision owner / expert | Status / gate |  |---|---|---|---|---|---| @@ -19,15 +21,14 @@  | P2-12 | Validate age factors and ingredient-specific application. | Four provisional age factors; arithmetic matches 651 values but no nutritional or cuisine expert approval. | Do not use for customer-facing servings. Require nutrition and recipe expertise; assess salt/spices/oil separately and define rounding/safety. | Qualified dietitian/nutritionist + owner | **Recorded 2026-12-09 - approved disposition:** keep factors provisional pending nutrition review |  | P2-13 | Define recipe approval authority and release gate. | Current approval roles and evidence thresholds need to be operationally named. | Require source verification, independent recipe review, expert validation where relevant, owner sign-off, and immutable change history before “approved/active.” | Owner | **Recorded 2026-12-09 - confirmed**: existing P1-15/P1-16 authority plus operational release gate; no new approver; reviewer roles still to be named |  | P2-14 | Decide whether to apply any other substantive corrections after review. | Current task permits preparation and review artifacts only; substantive recipe-data changes require owner approval. | Keep proposed corrections in review artifacts; request separate explicit approval for each correction batch. | Owner | **Recorded 2026-12-09 - approved disposition:** defer correction-batch approval until evidence/reviews complete | -| P2-15 | Decide when quantity schema / import design may begin. | DATA-11 explicitly defers final DB/API quantity design until after evidence review; imports and final schema remain unauthorized. | Finish evidence disposition and obtain explicit authorization before schema or import work. | Owner | **Recorded 2026-12-09 - approved disposition:** defer quantity schema and import design | +| P2-15 | Decide when quantity schema / import design may begin. | DATA-11 explicitly deferred the final DB/API quantity design until after evidence review; imports remained unauthorized. | Historical disposition: obtain explicit authorization before schema or import work. | Owner | **Recorded 2026-12-09 - approved disposition:** defer. **Superseded only for empty schema implementation** by the later Step 2 owner authorization; recipe-data import remains deferred. |    ## Approved controls already in force    - Preserve exact original quantity wording, original units, and source references.  - Parse numeric values only when evidence supports the parse; never invent quantities, choose range endpoints automatically, or make unsupported conversions.  - Keep exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos are Jackfruit subtypes. -- Final database/API quantity schema is deferred until after the evidence review. -- No recipe import, schema finalization, or AI training is authorized. +- No recipe import, source correction, public release, or AI training is authorized. The separately authorized Step 2 schema contains no recipe data.    ## Status rule   @@ -56,7 +57,7 @@  | P2-12 | **Recorded 2026-12-09 - disposition approved**; nutrition pending | P2-12 | N-1, N-2, and P2-08/09/10 | Keep age factors provisional |  | P2-13 | **Recorded 2026-12-09 - confirmed**: existing P1-15/P1-16 authority plus operational gate | P2-13 | None | Name the two reviewers; apply the gate to every recipe. No second approval authority |  | P2-14 | **Recorded 2026-12-09 - approval deferred** | P2-14 | All applicable P2 items | No correction batch approval until evidence/reviews complete | -| P2-15 | **Recorded 2026-12-09 - approval deferred** | P2-15 | P2-14, P2-11 | No schema/import work until dependencies close | +| P2-15 | **Schema implementation separately authorized under Step 2; import remains deferred** | P2-15 | P2-14, P2-11 | Do not import recipe data until evidence and owner authorization gates close |    **Authority clarification (2026-12-08, confirmed 2026-12-09):** Phase 1 **P1-15** makes the project owner the final accountable decision-maker and **P1-16** makes specialist review advisory evidence. P2-13 confirms the operational recipe-data release gate under that existing authority; it does not create a competing approver. P2-01 is separated into a display-mapping architecture note (owner may record now) and a `Parippu` label decision gated by R-13.   diff --git a/data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md b/data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md index 68b26a3..9e27aa6 100644 --- a/data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md +++ b/data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md @@ -13,7 +13,7 @@    > This report is a readiness assessment, not a completion certificate. It deliberately records the work that is prepared and the gates that are still open. No recommendation in this report is an approval.  > -> **Later authorization clarification:** Phase 3 technical planning and the separately scoped M1 auth foundation were authorized after this report's Phase 2 decision record. That does not change the recipe-data gate: expert/nutrition validation, content release, schema, correction batches, and imports remain unapproved. +> **Later authorization clarification (2026-12-09):** Phase 3 technical planning, M1, and the separately authorized Step 2 database schema implementation were authorized after this report's Phase 2 decision record. Step 2 created empty recipe-domain tables only; it did not authorize workbook edits, data import, correction batches, content release, or expert/nutrition approval. The Phase 2 data-readiness findings below remain in force.    ---   @@ -30,7 +30,8 @@ The project owner directed the team to proceed using the existing 47-recipe data  | Is any recipe claimed expert-validated or nutrition-validated? | **No** — none is so labelled |  | Has any correction been authorised or applied? | **No** — P2-03 approved the direction only; no batch authorised |  | Has CHI-004 v3 been merged? | **No** — remains separate | -| May import, schema design, application work or Phase 3 start? | **No** | +| May import recipe data, apply corrections, release content, or begin recipe application work? | **No** | +| Is the empty Step 2 schema authorized and implemented separately? | **Yes** — database structure only; no recipe records |  | Is the dataset “100% validated”? | **No** — structural validation passed; content and approval validation failed |    **Determination:** Phase 2 may be presented to the owner for decision and specialist commissioning, but it may not be marked complete, signed off as a finished data release, or handed to implementation. @@ -79,7 +80,7 @@ The project owner directed the team to proceed using the existing 47-recipe data  | Independent — recorded | P2-13 (confirmed), P2-02, P2-03, P2-04, P2-05 (Alternative A), P2-16 | **Recorded 2026-12-09; no data change** |  | Expert-gated — open | P2-01 (R-13), P2-06 (R-6), P2-07 (R-5), P2-08 (R-1/2/3), P2-09 (R-10), P2-10 (R-7/8/9), P2-11 (R-4/11), P2-11a (P2-11) | Blocked |  | Nutrition-gated — open | P2-12 (N-1/N-2, after P2-08/09/10) | Blocked | -| Final authorisation — open | P2-14 (correction batches), P2-15 (schema/import) | Blocked | +| Final authorisation — open | P2-14 (correction batches), P2-15 (recipe import) | Blocked; empty schema separately implemented under Step 2 |    P2-05 Alternative A makes R-12 unnecessary. P2-03 approved the rice-note direction only; `CHG-DOC-001` still requires P2-14 authorisation before any workbook edit.   @@ -119,7 +120,7 @@ No reviewer name, qualification, signature, date, confidence or answer exists. N  | F. Portion calculations | **FAIL / RISK** | Factors provisional; salt/chilli/oil scaled linearly; age feature not validated |  | G. Approval/traceability | **PASS for bounded scope** | All P2 owner dispositions are recorded for existing-dataset preservation; specialist reviews and broader recipe release approval remain outside that scope |   -**Overall:** structural integrity **PASS**; content correctness **NOT ESTABLISHED**; approval readiness **FAIL**; import/schema/Phase 3 **NOT READY**. +**Overall:** structural integrity **PASS**; content correctness **NOT ESTABLISHED**; approval readiness **FAIL**; recipe import and content/application readiness **NOT READY**. The separately authorized Step 2 empty schema does not change this result.    Full detail: [`FINAL_RECIPE_DATA_VALIDATION_REPORT.md`](FINAL_RECIPE_DATA_VALIDATION_REPORT.md) and [`phase-2-execution/BATCH_5_VALIDATION_REPORT.md`](phase-2-execution/BATCH_5_VALIDATION_REPORT.md).   @@ -181,6 +182,6 @@ Broader specialist-release criteria remain open, but they are outside the formal    ## 9. Stop statement   -No recipe data, source text, identity, yield, time, category, schema or import has been changed. Six owner dispositions were recorded on 2026-12-09; none authorises a data change. No specialist approval has been fabricated. The authoritative master remains `8c563c75…d6ff4`. +No recipe data, source text, identity, yield, time, or workbook category has been changed. Six owner dispositions were recorded on 2026-12-09; none authorises a data change. No specialist approval has been fabricated. The authoritative master remains `8c563c75…d6ff4`. The separate Step 2 authorization created empty database tables after this Phase 2 report; it did not import or alter recipe data.    **Phase 2 is formally approved only for existing-dataset preservation and structural validation.** Expert/nutrition review, unresolved source corrections and recipe release approval remain outside this approval scope. diff --git a/docs/architecture/PROJECT_STRUCTURE.md b/docs/architecture/PROJECT_STRUCTURE.md index dafd2b3..7de7cff 100644 --- a/docs/architecture/PROJECT_STRUCTURE.md +++ b/docs/architecture/PROJECT_STRUCTURE.md @@ -1,8 +1,8 @@  # RasaLanka 2.0 — Repository Structure   -**Status (verified 2026-12-09):** Customer PWA lint, tests and build pass. The local Laravel API has an M1 customer-auth foundation (stateful Sanctum sessions, CSRF, role-safe registration, `/api/v1` envelope). Email verification/password reset, admin application, and recipe-domain API remain unimplemented. CI is active; its only remote run passed on the committed baseline, not the current uncommitted worktree. +**Status (verified 2026-12-09):** M1 customer auth is committed and CI-verified. Step 2 database schema is implemented and applied to PostgreSQL 18.7; recipe tables remain empty. Email verification/password reset, admin application, recipe APIs/import, and publication remain unimplemented. Step 2 changes are local and uncommitted; no remote CI has run on them.   -The tree below is a simplified target/current map. The customer app has source, tests, assets, PWA configuration, manifests, lockfile, and installed dependencies. The API has a Laravel scaffold, Composer lock/vendor, Sanctum, framework/Sanctum baseline migrations, customer auth routes, and an OpenAPI foundation for auth plus contract-only catalog reads; recipe/catalog/pantry domain routes and tables are absent. Admin contains a pending-status README only. +The tree below is a simplified target/current map. The customer app has source, tests, assets, PWA configuration, manifests, lockfile, and installed dependencies. The API has a Laravel scaffold, Composer lock/vendor, Sanctum, customer auth routes, OpenAPI foundation, framework/Sanctum migrations, and Step 2 database migrations/models/tests. Recipe/catalog tables are schema-only and empty; domain routes and imports are absent. Admin contains a pending-status README only.    ```text  Rasa_Lanka/ @@ -52,7 +52,7 @@ Keep route/layout code separate from API contracts, data fetching, form schemas,  - `Policies`: resource-level authorization, including ownership and admin permissions.  - `Services` or domain actions: transactional recipe changes, recommendations, upload lifecycle, and replaceable recognition boundary.  - `Models`: relationships, casts, and narrowly scoped persistence behavior. -- `database/migrations`: schema changes only after approval; none created during analysis. +- `database/migrations`: M1 authentication baseline plus owner-authorized Step 2 access/catalog schema; imports and feature behavior remain separately gated.  - `tests/Feature`: API/auth/RBAC/upload/validation behavior; `tests/Unit`: focused domain calculations/ports.    Avoid creating a generic repository layer for every Eloquent model unless it provides actual abstraction value. diff --git a/docs/database/DATABASE_DESIGN.md b/docs/database/DATABASE_DESIGN.md index a99a252..2018189 100644 --- a/docs/database/DATABASE_DESIGN.md +++ b/docs/database/DATABASE_DESIGN.md @@ -1,122 +1,86 @@ -# RasaLanka 2.0 — Proposed Database Design - -**Status:** Conceptual design only. P3-10/P3-12 approve the quantity-safe and API/database design principles; no recipe/catalog/pantry domain schema or migrations have been created. The M1 customer-role migration is the only RasaLanka-specific migration. Detailed schema and import remain separately gated by Phase 2 evidence and owner authorization. - -> **Approved quantity baseline (DATA-11/P3-10):** Preserve exact original quantity wording, original units and source references; create nullable parsed values only where evidence supports them; preserve ranges and qualitative values; never invent amounts, select range endpoints automatically, or convert unsupported units. The field-level mapping in [RECIPE_DATA_DICTIONARY_AND_MAPPING.md](RECIPE_DATA_DICTIONARY_AND_MAPPING.md) is a proposal, not an import authorization or migration specification. - -## Design principles - -- PostgreSQL is authoritative for structured application data; store image/video bytes outside the relational database. -- Use primary keys (UUID recommended for externally exposed IDs), foreign keys, `NOT NULL`, uniqueness, and check constraints deliberately. -- Keep catalogue source identity separate from customer-facing category taxonomy. -- Normalize many-to-many and ordered child relationships; maintain auditability and transaction boundaries. -- Use explicit archive/publish lifecycle behavior; do not expose unpublished records through public queries. -- Avoid storing derived serving-scaled values; derive them from base amounts and selected servings. - -## Proposed entities - -| Table | Purpose and key relationships | -|---|---| -| `users` | Customer/admin identity; unique normalized email, password hash, status, profile fields, verification timestamps, created/updated timestamps. Admins are users assigned roles. Soft-delete policy TBD. | -| `roles`, `permissions`, role/permission pivots | RBAC. Prefer package-compatible table names if Spatie is selected. Enforce server-side role and permission checks. | -| `ingredients` | Canonical ingredient dictionary: unique normalized name, display name, optional description, status and timestamps. Do not store recipe-specific quantities here. | -| `ingredient_aliases` (optional) | Maps spelling/language variants to canonical ingredient IDs, subject to workbook review and approval. | -| `measurement_units` (recommended) | Controlled unit identity/label and dimension where known; conversion policy must be explicit. Do not convert unlike units without verified conversion data. | -| `categories` | Exactly six owner-approved customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos recipes belong under Jackfruit while retaining their recipe identity/source lineage. Do not add Rice or Fish categories absent a new requirement. Admins may edit display order/descriptive display details only; canonical names cannot be changed. | -| `recipes` | Recipe identity and content: title, description, source/origin family, exactly one main category by owner decision, base servings, preparation/cook duration if supplied, status/published timestamps, audit timestamps. Store Jack/Polos origin separately while both are categorized under Jackfruit. Future schema shape remains unapproved. | -| `recipe_categories` | Many-to-many alternative is superseded by the owner's one-main-category-per-recipe decision. Do not implement this pivot for the approved category rule; a future direct category reference is a conceptual option, not a frozen schema. | -| `recipe_ingredients` | Recipe-to-source-ingredient-line relation with original quantity/unit text, quantity kind, optional nullable parsed numeric bounds/unit, evidence reference, preparation, optionality, and source order. Never require a numeric amount for qualitative, unspecified, range, size, or length text. Canonical ingredient linkage remains unresolved where the evidence does not establish equivalence. | -| `recipe_instructions` | Ordered instruction rows: recipe FK, step number, instruction text, optional duration/media note. Unique `(recipe_id, step_number)`. | -| `recipe_videos` | One recipe to many video records. Fields: recipe FK, title, description, thumbnail storage key, video storage key or approved external URL, MIME type, size, duration if known, `sort_order`, publish status/timestamps, and created/updated metadata. Multiple videos per recipe are explicitly supported. | -| `user_ingredients` | Customer pantry rows: user FK, ingredient FK, optional numeric amount/unit, optional note, created/updated. Unique `(user_id, ingredient_id)` if only one aggregate row per ingredient; alternative multiple lots requires a product decision. | -| `favorites` (optional) | User/recipe association, unique `(user_id, recipe_id)`, timestamps. Include only if favourites are approved. | -| `admin_activity_logs` | Actor user FK, action, target type/ID, timestamp, request/correlation ID, and minimal before/after summary. Exclude credentials and unnecessary PII. Define retention and immutability requirements. | -| `media_uploads` (optional common metadata) | Upload lifecycle/owner, opaque storage key, media type, byte size, checksum, state and expiry. Useful for temporary recognition images or resumable upload finalization. Avoid duplicating `recipe_videos` metadata unnecessarily. | - -## Key relationship sketch +# RasaLanka 2.0 — Database Design   -```text -users ──< user_ingredients >── ingredients -users ──< favorites >───────── recipes             (optional) -users ──< admin_activity_logs -recipes ──< recipe_ingredients >── ingredients -recipes ──< recipe_instructions -recipes ──< recipe_videos                              (one-to-many, required) -categories ──< recipes                               (conceptual one-category assignment; schema not frozen) -users ──< role/user-role >── roles ──< permissions -``` - -## Category and identity rules +**Status:** Step 2 schema implemented locally and applied to the PostgreSQL 18.7 development database. The approved technical baseline is unchanged. No recipe rows, ingredient rows, media, review records, or permission grants have been imported or seeded. +**Last verified:** 2026-12-09 +**Implementation report:** [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](../project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md)   -- The approved customer-facing category list is exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. -- Jack and Polos recipes map to Jackfruit. Preserve their source labels, recipe IDs, and source/origin identity separately; do not create Jack or Polos categories or rewrite recipe identities. -- Older eight-category statements listing Rice and Fish are superseded by the user's 2026-12-08 confirmation; no new requirement for those categories was found. -- Owner decision: each recipe has exactly one main category. Admins may edit display order and descriptive display details only; they cannot create, delete, or rename canonical categories. This is a requirements direction, not approval of migrations or an API contract. -- Workbook filenames are provenance clues, not proof of actual recipe/category mappings. Inspect their contents and confirm mapping before importing. +> The owner separately authorized database design and migrations in Step 2. This does not authorize workbook edits, source mapping decisions, recipe imports, expert/nutrition approval, publication, or recipe APIs. The source workbooks remain unchanged.   -## Quantity and scaling model +## Database platform and access   -For a recipe ingredient amount `a` defined for `b` base servings and customer-selected servings `s`, display the calculated amount `a × s / b`. Preserve the stored base amount. Require `b > 0`; amount values must be non-negative/positive according to ingredient semantics. Define decimal precision, rounding, fraction display, unit conversion, and behavior for ranges/free-text amounts based on the completed workbook audit and approved source values. +- PostgreSQL 18.7 is the local structured-data source of truth. The Laravel runtime uses `pgsql` as `rasalanka_app`; migrations use `pgsql_migrator`. Secrets remain environment-only. +- Step 2 migrations ran only on the configured development endpoint `127.0.0.1:5433` (PostgreSQL 18.7). PostgreSQL 19 was not targeted. +- The runtime account has table DML and can read all new tables; the migrator owns schema changes. The established runtime/migrator separation is preserved. +- Internal primary keys are generated `bigint` IDs. Do not expose them as public identifiers without API review. +- Recipe source text and raw quantity/unit wording are retained separately from nullable normalized values. Media bytes are stored outside PostgreSQL; rows retain opaque references and metadata.   -Customer pantry quantities are separate from recipe ingredient requirements. Recommendation matching should compare ingredients canonically; quantity sufficiency can only be claimed when units/dimensions are compatible. Otherwise show ingredient presence without asserting sufficient quantity. +## Implemented tables   -## Approved quantity-safe design position +All tables use a `bigint` primary key unless a composite key is noted. Mutable records use Laravel `created_at`/`updated_at` timestamps unless stated otherwise.   -- Preserve `original_quantity_text`, `original_unit_text`, source reference and quantity kind for every recipe ingredient. -- Use nullable parsed numeric/unit fields only for supported evidence; retain lower and upper range values only when both are source-supported. -- Never reduce ranges to a midpoint or invent missing amounts. -- Keep qualitative and unspecified values nonnumeric. -- Do not approve age/portion factors for customer-facing use. -- Exact table/column constraints and migrations remain subject to a separate schema and import authorization after the open Phase 2 evidence gates; do not create them as part of this background setup. +| Table | Purpose and principal columns | Constraints and relationships | +|---|---|---| +| `users` (extended) | Existing M1 identity: name, unique email, password hash, email verification, remember token, and `role`. Step 2 adds `account_status`, `suspended_at`, `deletion_requested_at`, and `scheduled_deletion_at`. | `role` defaults to `customer` and references `roles.key` with update/delete restricted. Status is `active`, `suspended`, or `pending_deletion`. PostgreSQL enforces lifecycle timestamp consistency. M1 session, password-reset, and Sanctum foundation tables are preserved. | +| `roles` | Stable `key`, display `label`, `is_admin`. | Unique key. Migration seeds `customer`, `super_admin`, `content_admin`, and `support_admin`, matching the approved named-role baseline. Existing user rows remain customer. | +| `permissions` | Unique permission `key` and optional description. | No permission records are seeded; the exact role/action grant matrix remains unapproved. | +| `role_permissions` | Role-to-permission association and `created_at`. | Composite primary key `(role_id, permission_id)`; both foreign keys cascade on delete. | +| `recipe_categories` | Fixed category `slug`, `name`, optional description, and `sort_order`. | Unique slug, name, and sort order. Seeded in order: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Recipe rows reference exactly one non-null category. The model permits edits only to description and order. | +| `measurement_units` | Empty controlled-unit reference: unique `code`, label, optional symbol and dimension. | Parsed ingredient-unit references are nullable and restricted from deletion while in use. No conversion factors or units are seeded; conversion policy is deferred. | +| `ingredients` | Empty canonical ingredient master: canonical/normalized names, optional description, active/inactive status. | Normalized name unique; recipe references restrict deletion. Source ingredient text is stored on the recipe line and is not inferred as a canonical match. | +| `recipes` | Source recipe ID/title/category label; separate nullable display title; one `category_id`; optional origin/type/variation/region/source description; separate display description; source yield text and nullable `base_servings`; source time text and nullable minute values with evidence-basis enums; source method text; validation/publication statuses and lifecycle timestamps. | Category FK restricts deletion/update. Publication defaults to `draft`; validation defaults to `unreviewed`. A category/status/id index supports future listing. PostgreSQL checks positive base servings and non-negative times. | +| `recipe_sources` | Recipe FK, source ID/title/URL, workbook/sheet/row locator, source reference, rights status, verification timestamp, evidence notes. | Recipe deletion/update restricted to retain provenance. Source row, when present, must be positive in PostgreSQL. | +| `recipe_ingredients` | Recipe FK; nullable canonical ingredient FK; source line ID/order/name/category/main-ingredient marker; exact nullable original quantity/unit text; quantity kind; nullable parsed lower/exact value, upper bound and unit FK; preparation, source required/optional label and notes. | Unique `(recipe_id, source_order)`. Recipe deletion cascades owned lines; ingredient/unit deletion is restricted. PostgreSQL checks numeric values are non-negative and that exact/range/qualitative/missing/unparsed shapes are consistent. | +| `recipe_instructions` | Recipe FK, source order, required original instruction text, optional display text. | Unique `(recipe_id, source_order)`; recipe deletion cascades. Text is not split into steps unless source boundaries are supported. | +| `recipe_media` | Recipe FK; image/video type; exactly one storage key, external URL, or provider reference; MIME/size/duration, title/description/alt text, order, lifecycle status, publication timestamp, optional creating user. | Storage key unique. Recipe deletion is restricted until media references are removed; user deletion sets creator null. PostgreSQL checks exactly one locator and non-negative ordering. Store media bytes in object/video storage, never in this table. | +| `recipe_validation_reviews` | Recipe FK, review type (recipe expert, nutrition, content rights, owner), status, optional reviewer user and name snapshot, evidence reference, notes, review timestamp. | Recipe deletion restricted to preserve review history; reviewer deletion sets the user FK null. A resolved review requires `reviewed_at`; pending reviews do not. | +| `admin_activity_logs` | Optional actor FK, action, target type/ID, request ID, minimal JSON context, creation timestamp. | Actor deletion sets actor FK null; indexed by actor/time, target/time, and request ID. Retention and permitted context remain policy concerns. |   -## Constraints and indexes +## Relationship and deletion policy   -Recommended baseline (exact migrations deferred): +```text +users.role ──> roles.key ──< role_permissions >── permissions +recipe_categories ──< recipes ──< recipe_ingredients >── ingredients +                         │              └── measurement_units (optional parsed unit) +                         ├──< recipe_instructions +                         ├──< recipe_sources +                         ├──< recipe_media +                         └──< recipe_validation_reviews +users ──< admin_activity_logs (actor becomes NULL on user deletion) +```   -- Unique normalized user email; unique category slug, ingredient normalized name, and role/permission names. -- Foreign keys with intentional delete behavior: prevent accidental cascades for referenced catalogue/audit data; soft archive where history matters. -- Check constraints for positive recipe base servings, non-negative ordering, valid positive quantities where required, and legal status values. -- Unique `(recipe_id, step_number)` and `(recipe_id, sort_order)` as suitable; allow order ties only if product rules permit. -- Index foreign keys and common access paths: published recipe/status + category joins; normalized ingredient lookup; `(recipe_id, sort_order)` for instructions/videos; `(user_id, ingredient_id)` pantry; audit `(actor_id, created_at)` and target/time. -- Use PostgreSQL text search/trigram only if query quality requirements warrant it; define ranking/locale behavior before selecting an index strategy. -- Do not add indexes without matching query patterns; validate critical plans with realistic imported data later. +- A recipe has one required category FK, never a category pivot. The category table has exactly the six seeded canonical names; Fish and Rice remain ingredients, not categories. Jack and Polos identity belongs in `origin_label`, not a new category. +- Recipe ingredient and instruction rows are owned children and cascade on recipe deletion. Source, media, review, category, ingredient and unit references restrict deletion where removal could lose provenance, external asset tracking, review history, or catalog consistency. Archive/unpublish records rather than hard-delete them as routine lifecycle behavior. +- `permission_role` rows cascade with their role/permission. User references in audit/review/media attribution use `SET NULL` where history should remain. +- Foreign keys, unique constraints, enum/check constraints, and relationship indexes are declared in migrations. Search/trigram indexes, unit conversion tables, and recommendation indexes are deferred until real queries and approved data exist.   -## Transactions, lifecycle, and data integrity +## Quantity, yield, serving, time and provenance   -- Saving recipe content and child ingredients/instructions/category links should be atomic. -- Upload bytes and DB metadata cannot share a distributed transaction. Use explicit upload states (`pending`, `ready`, `failed`, `deleted`), finalize only after storage verification, and clean abandoned objects. -- A published recipe should not reference unavailable video media as if playable. Replacements should be staged, validated, then atomically switched. -- Unpublishing a recipe hides it from public listing/recommendation/detail endpoints; admins retain access. -- Deletion/retention behavior for customer accounts, pantry entries, media, and audit rows requires a documented policy. +- Preserve exact `source_title`, `source_category_label`, source recipe/ingredient identifiers, source URL/reference, workbook/sheet/row, `original_quantity_text`, and `original_unit_text`. +- Keep original quantity/unit wording authoritative. `quantity_value`, `quantity_upper_bound`, and `parsed_unit_id` are nullable. Exact quantities use one parsed value; a range retains both endpoints; qualitative, missing, ambiguous, and unparsed values remain text-only. PostgreSQL rejects incompatible numeric shapes and negative values. No source amount is altered by these migrations. +- Do not infer a canonical ingredient from a label or spelling. `ingredient_id` stays nullable until a reviewed crosswalk exists. `source_line_id` is not a canonical ingredient ID. +- Keep source yield/time wording and evidence basis separate from nullable parsed servings/minutes. Do not assume workbook times are source-stated or equate total time with preparation plus cooking time. Never use provisional age-based portion factors. +- Customer-serving calculations, numeric rounding/fraction display, unit conversion, yield resolution, passive-time behavior, and confidence/sufficiency claims require evidence and approved application rules; no calculation is implemented here. +- `recipes.validation_status` starts `unreviewed`, publication starts `draft`, and media starts `pending`. Database rows alone do not constitute expert/nutrition validation or publication approval; release policies and authorizations remain mandatory.   -## Backup, restore, and privacy +## Reference data and unresolved content decisions   -- Restrict database network access to application/operations networks; use TLS where supported and least-privilege DB credentials. -- Encrypt backups at rest, restrict access, set retention, and periodically test restore to an isolated environment. -- Confirm RPO/RTO, backup frequency, region/data-residency needs, retention and deletion obligations before production. -- Keep temporary customer recognition uploads separate from catalogue media and expire/delete them according to an approved policy. +- The six category rows and four role names are fixed reference seeds. No recipe, ingredient, unit, permission, review, or media rows are seeded. +- The authoritative workbook remains `Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`); the Phase 2 v4 review workbook remains separate (SHA-256 `8bec448322776145afe342e06d62ba574c56df1f5866c2b2494ed5187f0a98b8`). +- Source uses `Dhal`; owner approval for mapping it to the fixed `Parippu` category remains gated by R-13. No recipe row was inserted, so the category seed does not silently resolve that mapping. +- Current evidence records 47 active recipes, 744 ingredient rows, 0 recipes approved for release, and no applied corrections. The schema does not change those findings.   -## Review findings — proposed model clarifications (unapproved) +## Deferred structures and behavior   -The existing conceptual model includes the required core links, including the explicit one-to-many `recipes` → `recipe_videos` relation. The following omissions/ambiguities should be resolved before schema approval: +No separate tables are created yet for customer pantry entries, favourites (optional requirement), recognition/upload results, recommendations, cooking history/progress, user preferences, MFA factors/recovery codes, email delivery, or media-processing jobs. Add them only at the separately authorized feature milestone after requirements, retention, privacy, recovery, and operational policies are settled. In particular, MFA is mandatory for admins in the approved baseline, but factor type and recovery operation remain unresolved; this Step 2 does not invent an MFA storage contract.   -1. **Recipe images are missing.** The `recipes` entity does not identify a cover image, and there is no image relation. If recipe images are confirmed, model them with a `recipe_media`/`recipe_images` relation (or a single cover key only if exactly one image is required) including storage key, media type, alt text, display order if multiple, status, and timestamps. Do not mix customer recognition uploads with catalog media. -2. **Category assignment/admin direction is recorded.** Owner selected exactly one main category per recipe and display order/descriptive display edits only; canonical names are fixed. Reflect this direction in future design, but do not freeze a database schema or API contract before the remaining data/product review. -3. **Recipe identity/provenance needs durable fields.** Store an explicit source identity such as `recipe_origin` (`jackfruit` vs `polos`) separate from the public category, plus source workbook/sheet/row or stable source identifier after workbook audit. Do not rely solely on filename or title. -4. **Ingredient amount representation is too narrow.** A mandatory numeric quantity cannot faithfully represent ranges, “to taste”, unquantified ingredients, or workbook text. The audit found text and numeric per-person values and unresolved quantities. Consider nullable numeric amount plus a safe `amount_text`/quantity-kind field; preserve original source text for audit. Never parse guesses into numeric data. -5. **Unit normalization is incomplete.** Define unit dimension, alias and conversion policy before quantity sufficiency checks. An amount should not be compared across incompatible units. Keep numeric precision sufficient for fractions and scaling. -6. **User/pantry lifecycle is open.** Unique `(user_id, ingredient_id)` encodes one aggregate pantry row; if users need multiple lots/expiration/notes, use separate pantry item records. Product choice required. -7. **Recipe publication model:** specify draft/published/unpublished/archived states, `published_at`, `unpublished_at` or equivalent audit history, and who changed state. If unpublishing is reversible, avoid treating it as deletion. -8. **Media model and metadata:** one-to-many video relation is correct. Add `created_by`/`updated_by` where needed, stable provider/object identifier, upload state, approval/publication timestamps, and replacement history or cleanup status. A single thumbnail key is insufficient if video thumbnail replacement/history matters. -9. **Audit integrity:** reference actor user with `ON DELETE SET NULL` or retain a safe immutable actor snapshot if accounts can be deleted. Define target polymorphic reference without unsafe dynamic joins, retention and index strategy. Consider storing diffs only for specifically audited fields. -10. **Timestamps and ownership:** state consistent `created_at`/`updated_at` on mutable records and lifecycle timestamps where needed; pivots need timestamps only where association events are meaningful. Record creator/updater for admin-managed catalog entities if audit requirements need it. -11. **Foreign-key/delete semantics:** the existing generic “avoid cascades” is not enough. Define per relation: recipe child rows may cascade on a hard delete only after archival/retention policy; ingredients referenced by recipes should be deactivated rather than deleted; users and audit records require retention-aware behavior. -12. **Indexes should match list/search queries.** Confirm pagination ordering and category filter query shape, then use composite indexes such as `(status, published_at, id)` as appropriate; test with real workbook-derived data. Avoid an arbitrary index on every status field. +The admin app, authorization policies, role permission grants, account verification/reset flows, 30-day deletion workflow, export/deletion service, audit logging behavior, recipe APIs, media upload lifecycle, recipe import, and publication workflow are not implemented by schema creation.   -### Recommendation for the approval baseline +## Migration and rollback safety   -Use the six-category set and one-main-category-per-recipe direction; preserve Jack/Polos origin separately; keep `recipe_videos` one-to-many; do not add recipe-image structures until media requirements are decided. DATA-11 preservation principles are approved, but final quantity schema design is deferred to Phase 2. These are conceptual directions, not migrations or schema approval. +The three additive migrations are:   -### Workbook audit implications +1. `2026_12_09_120000_create_reference_and_access_tables.php` +2. `2026_12_09_120001_create_recipe_catalog_tables.php` +3. `2026_12_09_120002_create_admin_activity_logs_table.php`   -Historical workbook-audit snapshot: it recorded an earlier eight-category direction, now superseded. Current approved customer-facing categories are exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, and Pumpkin; Jack and Polos belong under Jackfruit. The reported workbook counts and identity conflicts refer to that historical source set and must not be treated as current v3 counts. Do not finalize recipe identity mapping, serving constraints, or import assumptions until the current source set is approved and row-level mappings are reconciled. See [RECIPE_WORKBOOK_AUDIT_REPORT.md](../../data/recipes/reports/RECIPE_WORKBOOK_AUDIT_REPORT.md). +Migrations were applied through `pgsql_migrator` on PostgreSQL 18.7. Rollback checks refuse to drop the Step 2 schema when recipe, audit, permission, non-default role, or account-lifecycle data exists. Empty-schema rollback preserves the M1 `users.role` column and its authentication tables. Review the [Step 2 implementation report](../project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md) for test and live-schema evidence. diff --git a/docs/database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md b/docs/database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md index 3c06475..2089efe 100644 --- a/docs/database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md +++ b/docs/database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md @@ -1,6 +1,6 @@  # Recipe Data Dictionary and Source-to-Database Mapping Proposal   -**Status:** Evidence-based proposal only. The source workbook is preserved; no recipe correction, import, domain migration, or recipe approval is authorized. +**Status:** Evidence-based source mapping; the empty PostgreSQL schema is implemented under the separately authorized Step 2 milestone. No workbook correction, recipe import, expert/nutrition approval, or recipe publication is authorized.  **Prepared:** 2026-12-09    ## Authority and scope @@ -11,42 +11,46 @@ The Phase 2 review workbook [`Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Fina    The preserved workbook contains `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors`, and `Removed_Recipes`. V4 adds `Phase2_Release_Status`. The flattened active dataset repeats recipe-level values on ingredient rows; the 47-recipe/744-row count is not permission to normalize or import it. The older `Master__Data_Dictionary.json` export describes a different normalized 59-recipe workbook and must not be used as the current source schema.   -## Source field dictionary and proposed mapping +## Database authorization boundary   -The following inventory records the current flattened dataset fields and their proposed destination/handling. Target names are conceptual; they are not approved PostgreSQL column names. +The owner separately authorized a quantity-safe schema, migrations, Eloquent models, relationships, and database tests in Step 2. The schema contains no recipe or ingredient records. It does not authorize loading either workbook, editing source values, applying the pending `Dhal` → `Parippu` mapping, publishing content, or treating structural validation as expert/nutrition validation. See [DATABASE_DESIGN.md](DATABASE_DESIGN.md) and [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](../project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md). + +## Source field dictionary and mapping + +The following inventory records the current flattened dataset fields and their implemented destination/handling. A mapped field is not an import instruction or evidence that the source value is approved for customer display.    | Source field | Meaning / source treatment | Proposed target and handling |  |---|---|---|  | `Recipe_ID` | Existing recipe identity in the workbook | `recipes.source_recipe_id`; preserve verbatim. Do not merge, rename, or renumber. |  | `Recipe_Name` | Source/workbook recipe title | `recipes.source_title`; public title only after content review and publication-rights check. | -| `Main_Ingredient` | Source category/main-ingredient label (includes `Dhal`) | Preserve as `source_category_text`; proposed foreign key to one fixed category only after the mapping gate. `Dhal` → `Parippu` remains blocked pending R-13. | -| `Recipe_Type` | Recipe type label | Candidate descriptive metadata; preserve source wording and validate before publication. | -| `Cooking_Variation` | Variation description | Candidate descriptive metadata; preserve provenance and validate before publication. | -| `Region` | Region/origin text | Candidate origin metadata; do not infer or strengthen an authenticity claim. | -| `Recipe_Description` | Recipe description; some content is paraphrased | Candidate description with source/attribution and rights review; do not republish without approval. | -| `Preparation_Time_Min` | Preparation-time value; may be estimated or derived | Candidate `prep_minutes` plus a required basis/evidence field from the time reconciliation. Do not assume it is source-stated. | -| `Cooking_Time_Min` | Cook-time value; may be estimated or derived | Candidate `cook_minutes` plus basis/evidence. Preserve passive time separately where supported. | -| `Total_Time_Min` | Workbook total, sometimes a sum rather than source total | Do not treat as source-stated total. Reconcile with `Source_Stated_Total_Min`, passive time, and basis from the Phase 2 evidence before any mapping. | -| `Source_Yield_People` | Numeric yield used in the workbook | Candidate yield only with source text, basis (`source-stated`, `assumed`, `interpreted`, or conflict), and evidence reference. Do not scale using an unapproved basis. | -| `Cooking_Method_Paragraph` | Method paragraph; source text may be paraphrased | Preserve source/reference and authorship/rights metadata. Do not infer step boundaries. | -| `Cooking_Steps_Ordered` | Ordered-step representation in the flattened source | Candidate instruction content. Convert to child rows only if source boundaries/order are preserved and the transformation is reviewed. | +| `Main_Ingredient` | Source category/main-ingredient label (includes `Dhal`) | Preserve as `recipes.source_category_label`; `recipes.category_id` references one fixed category only after the mapping gate. `Dhal` → `Parippu` remains blocked pending R-13. | +| `Recipe_Type` | Recipe type label | `recipes.recipe_type_source`; preserve source wording and validate before publication. | +| `Cooking_Variation` | Variation description | `recipes.cooking_variation_source`; preserve source wording. | +| `Region` | Region/origin text | `recipes.region_source`; do not infer or strengthen an authenticity claim. | +| `Recipe_Description` | Recipe description; some content is paraphrased | `recipes.source_description`; `display_description` remains separate pending attribution/rights and content review. | +| `Preparation_Time_Min` | Preparation-time value; may be estimated or derived | Preserve source wording in `source_preparation_time_text`; nullable parsed `preparation_minutes` and `preparation_time_basis`. Do not assume it is source-stated. | +| `Cooking_Time_Min` | Cook-time value; may be estimated or derived | Preserve in `source_cooking_time_text`; nullable `cooking_minutes` and `cooking_time_basis`. Do not assume it is source-stated. | +| `Total_Time_Min` | Workbook total, sometimes a sum rather than source total | Preserve source wording in `source_total_time_text`; nullable parsed `total_minutes` and `total_time_basis`. Do not treat a workbook sum as source-stated total or infer passive time. | +| `Source_Yield_People` | Numeric yield used in the workbook | Preserve exact source wording in `source_yield_text`; `base_servings` is nullable and only populated with supported evidence and `yield_basis`. Do not scale using an unapproved basis. | +| `Cooking_Method_Paragraph` | Method paragraph; source text may be paraphrased | Preserve as `recipes.source_method_text` with source/reference and authorship/rights metadata. Do not infer step boundaries. | +| `Cooking_Steps_Ordered` | Ordered-step representation in the flattened source | Map to `recipe_instructions.source_text` only if original boundaries/order are preserved and the transformation is reviewed; `source_order` preserves order. |  | `Ingredient_ID` | Source ingredient-line identifier; all 744 active IDs are unique | `recipe_ingredients.source_line_id`; not a canonical ingredient identity. Do not use it as `ingredients.id` without an approved crosswalk. |  | `Ingredient_Name` | Ingredient label associated with a source row | Preserve in `source_ingredient_name`; canonical ingredient FK only after alias/identity review. | -| `Ingredient_Category` | Source/classification label for an ingredient | Preserve as source classification; not a customer recipe category. | -| `Is_Main_Ingredient` | Main/secondary/other annotation | Preserve as source annotation; does not determine the recipe's canonical customer category by itself. | -| `Original_Quantity` | Exact source quantity text | `recipe_ingredients.original_quantity_text`; authoritative evidence. Keep ranges, descriptors, `to taste`, `as needed`, and `unspecified` intact. | -| `Original_Unit` | Exact source unit text | `recipe_ingredients.original_unit_text`; do not convert or normalize without evidence. | +| `Ingredient_Category` | Source/classification label for an ingredient | Preserve as `recipe_ingredients.source_ingredient_category`; not a customer recipe category. | +| `Is_Main_Ingredient` | Main/secondary/other annotation | Preserve as nullable `source_is_main_ingredient`; it does not determine the recipe's canonical customer category by itself. | +| `Original_Quantity` | Exact source quantity text | `recipe_ingredients.original_quantity_text`; authoritative evidence. Keep ranges, descriptors, `to taste`, `as needed`, and `unspecified` intact. Numeric fields remain null unless interpretation is evidence-supported. | +| `Original_Unit` | Exact source unit text | `recipe_ingredients.original_unit_text`; `parsed_unit_id` is optional and does not replace source text. Do not convert or normalize without evidence. |  | `Quantity_Per_Person_Calculated` | Workbook-derived value; may be numeric or text | Exclude from release/import calculations. Recompute only under an approved yield/unit/scaling policy. |  | `Per_Person_Unit` | Unit attached to a derived per-person value | Exclude with the derived value until reviewed and approved. |  | `Approved_Quantity_Per_Person` | Approval placeholder/value field | Do not map as approved data. The authoritative master has no approved customer-serving quantity set. |  | `Approved_Unit` | Approval unit field | Do not map as approved data. | -| `Ingredient_Preparation` | Preparation note for an ingredient | Candidate `preparation_note`; preserve as source-associated text. | -| `Required_or_Optional` | Required/optional designation | Candidate enum only where the source clearly supports it; preserve original label/evidence. | -| `Ingredient_Notes` | Source or review note | Separate source notes from reviewer notes in a future schema; do not expose review-only content as customer copy. | -| `Source_ID` | Source record identifier | Candidate FK to a source/provenance record; preserve source identity. | +| `Ingredient_Preparation` | Preparation note for an ingredient | `recipe_ingredients.preparation_note`; preserve as source-associated text. | +| `Required_or_Optional` | Required/optional designation | Preserve exact label in `source_required_label`; do not normalize unless source meaning is unambiguous. | +| `Ingredient_Notes` | Source or review note | Store source notes in `recipe_ingredients.source_notes`; do not expose review-only content as customer copy. | +| `Source_ID` | Source record identifier | `recipe_sources.source_id`; preserve source identity without assuming it is globally unique. |  | `Source_Title` | Cited page title | `recipe_sources.source_title`; independently verify current source before release. |  | `Source_URL` | Cited source URL | `recipe_sources.source_url`; preserve exactly and retain access/recapture status in provenance. | -| `Data_Quality_Status` | Workbook quality flag | Internal review metadata only; not a publication approval. | +| `Data_Quality_Status` | Workbook quality flag | Keep in review evidence; it is not a publication approval and is not copied into a public recipe field. |  | `Dish_Group` | Analysis/reporting group | Derived reporting attribute, not a canonical public category. |  | `Dish_Group_Avg_Prep_Min` | Aggregated group average | Exclude from recipe records; derived statistic, not a source fact. |  | `Dish_Group_Avg_Cook_Min` | Aggregated group average | Exclude from recipe records; derived statistic, not a source fact. | @@ -55,19 +59,19 @@ The following inventory records the current flattened dataset fields and their p  | `Qty_Per_Kid_Portion_5_12` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |  | `Qty_Per_Small_Kid_Portion_1_4` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |   -## Proposed conceptual entities +## Implemented schema entities and mapping gates    | Conceptual entity | Candidate source | Mapping rule / unresolved dependency |  |---|---|---| -| `recipes` | Recipe-level fields repeated on ingredient rows | Deduplicate only by the preserved recipe ID after an approved row-level import mapping. Keep source title/category and public display fields distinct. | -| `categories` | `Main_Ingredient` and approved taxonomy decision | Exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Category names are fixed. Dhal-to-Parippu display mapping waits for R-13; no source text edit is approved. | -| `recipe_ingredients` | One source row per recipe ingredient | Retain source line identity, original name/quantity/unit, quantity kind, optional parsed fields, source ordering, preparation, optionality, and evidence. Do not assume source ingredient IDs are canonical IDs. | -| `ingredients` | No approved canonical crosswalk in the active workbook | Create/use canonical ingredients only after name/alias reconciliation and owner approval. Do not infer equivalence from similar text. | +| `recipes` | Recipe-level fields repeated on ingredient rows | Deduplicate only by preserved recipe ID after a separately approved row-level import mapping. Keep source title/category and nullable public display fields distinct. | +| `recipe_categories` | `Main_Ingredient` and approved taxonomy decision | Six seeded customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. `Dhal`-to-`Parippu` display mapping waits for R-13; no source text edit is approved. | +| `recipe_ingredients` | One source row per recipe ingredient | Retain source line identity, original name/quantity/unit, quantity kind, optional parsed values/unit, source ordering, preparation, source optionality label, and evidence. Do not assume source ingredient IDs are canonical IDs. | +| `ingredients` | No approved canonical crosswalk in the active workbook | The table is empty. Create/use canonical ingredients only after name/alias reconciliation and owner approval. Do not infer equivalence from similar text. |  | `recipe_instructions` | Method paragraph and ordered cooking-step field | Keep original/source wording and source boundaries; do not split paragraphs or invent steps. Review paraphrase and publication rights. | -| `recipe_sources` | `Source_ID`, `Source_Title`, `Source_URL` plus evidence ledger | Keep source URL/title and retrieval/access status, access date/method, content-match notes, and rights/attribution review in provenance. A blocked or proxy-captured source remains explicitly qualified. | -| Review/provenance register | Phase 2 issue, expert, owner, and correction registers | Keep review decisions and evidence outside public recipe content. Never treat a structural pass or owner preservation sign-off as expert/nutrition release approval. | +| `recipe_sources` | `Source_ID`, `Source_Title`, `Source_URL` plus evidence ledger | Keep source URL/title and workbook/sheet/row locator, access status, content-match notes, and rights/attribution review in provenance. A blocked or proxy-captured source remains explicitly qualified. | +| `recipe_validation_reviews` | Phase 2 issue, expert, owner, and correction registers | Keep review decisions and evidence separate from public content. A structural pass or owner preservation sign-off is not expert/nutrition release approval. |   -The separately documented normalized legacy workbook fields `Source_Yield_Text`, `Yield_Basis`, `Prep_Time_Basis`, `Cook_Time_Basis`, `Source_Stated_Total_Min`, and `Passive_Time_Min` are useful candidate fields, not fields proven present in the current flattened source. Populate only from the cited evidence ledger and review decisions; never backfill by guess. +The normalized legacy workbook fields `Source_Yield_Text`, `Yield_Basis`, `Prep_Time_Basis`, `Cook_Time_Basis`, `Source_Stated_Total_Min`, and `Passive_Time_Min` are not proven fields in the current flattened source. The schema provides `source_yield_text`, `yield_basis`, source time text, nullable parsed minutes, and time-basis fields; populate them only from cited evidence and review decisions. It does not create passive-time or guessed values.    ## Quantity, unit, yield, serving, and time rules   @@ -82,7 +86,7 @@ The separately documented normalized legacy workbook fields `Source_Yield_Text`,    The complete current record-level register is [`APPROVED_RECIPE_INVENTORY.md`](../../data/recipes/reports/APPROVED_RECIPE_INVENTORY.md): 47 active recipe rows, source category, ingredient-row count, yield/time summary, source status, open content gates, and approval status. It currently records **0 approved for release and 47 not approved**.   -The full issue-level register is [`RECIPE_DATA_ISSUE_REGISTER.xlsx`](../../data/recipes/reports/RECIPE_DATA_ISSUE_REGISTER.xlsx): 211 issue entries and 744-row accounting, including 131 ingredient rows with at least one issue. The authoritative Phase 2 roll-up is [`FINAL_RECIPE_DATA_VALIDATION_REPORT.md`](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md). Its verdict is structural integrity pass; content correctness not established; approval readiness fail; import/schema not ready. +The full issue-level register is [`RECIPE_DATA_ISSUE_REGISTER.xlsx`](../../data/recipes/reports/RECIPE_DATA_ISSUE_REGISTER.xlsx): 211 issue entries and 744-row accounting, including 131 ingredient rows with at least one issue. The authoritative Phase 2 roll-up is [`FINAL_RECIPE_DATA_VALIDATION_REPORT.md`](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md). Its verdict remains structural integrity pass; content correctness not established; approval readiness fail; recipe import not ready. Step 2 schema implementation does not change those content gates.    Additional release gates:   @@ -90,8 +94,8 @@ Additional release gates:  - Nutrition review: 0 of 3 answered.  - Correction register: 36 proposed entries; 0 authorized for application and 0 applied. CHI-004 v3 remains separate; its 11 source-supported quantities have not been merged into the authoritative master.  - P2-16 recapture for DHA-007/PUM-003 is documented as completed and accepted for the bounded evidence scope; DHA-007's direct-origin availability remains qualified. No recipe data was changed. -- No recipe is expert-validated or nutrition-validated, no public content is approved, and no recipe import/schema work is authorized. +- No recipe is expert-validated or nutrition-validated, no public content is approved, and no recipe import is authorized.    ## Explicitly not authorized   -This proposal does not authorize workbook edits, quantity corrections, category mapping application, identity merges/additions, schema/migrations, import scripts, seed data, recipe-domain features, or public recipe release. Revisit only after external expert/nutrition evidence, owner decisions, content-rights review, and explicit authorization of a versioned correction/import scope. +This mapping does not authorize workbook edits, quantity corrections, category mapping application, identity merges/additions, import scripts, recipe data seeders, recipe APIs, or public recipe release. Any future import or correction batch requires external expert/nutrition evidence where applicable, owner decisions, content-rights review, and separate explicit authorization. The current schema migrations seed only fixed taxonomy and role reference rows. diff --git a/docs/project-management/BACKGROUND_SETUP_FINAL_REPORT.md b/docs/project-management/BACKGROUND_SETUP_FINAL_REPORT.md index 2631fe1..2efa01d 100644 --- a/docs/project-management/BACKGROUND_SETUP_FINAL_REPORT.md +++ b/docs/project-management/BACKGROUND_SETUP_FINAL_REPORT.md @@ -1,5 +1,7 @@  # RasaLanka 2.0 — Background Setup Final Report   +> **Status correction after this report:** M1 was subsequently committed and pushed to `main` as `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; its GitHub Actions run passed. The owner separately authorized Step 2 database implementation, now applied to PostgreSQL 18.7 with zero recipe rows. The pre-delivery worktree counts and “Step 2 not started” statements below are historical. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md). Step 3 has not been authorized. +  **Review date:** 2026-12-09  **Repository:** `SahanNimnaka/Rasa_Lanka`  **Current branch / base:** `main` / `1c27c271cb57823b2663c94998aa4e83007af3a5` @@ -9,7 +11,7 @@    **Background setup is not genuinely complete, and the project is not ready to begin the next development milestone.** The owner supplied the four medium M1 findings in the current conversation. Their fixes are present and the regression suites pass: logout failure handling, stateful-Origin/Referer enforcement, bearer-token rejection, and the OpenAPI contract. A live HTTP smoke test against a disposable SQLite database verified real Laravel CSRF rejection and cookie-session registration, login, logout, and restoration; this is not browser-based end-to-end testing. OpenAPI YAML parsing, all 73 internal references, 13 operation IDs/responses, and the 9 live versioned routes were validated using a cached YAML package and a local route comparison; a full OpenAPI meta-schema validator was not run.   -The current worktree contains **57 paths (42 tracked modifications and 15 untracked files)**, not the 29 stated in the request; this summary covers the complete current worktree, including earlier dirty M1 and documentation work. Backend and frontend verification passed. Both recipe workbook hashes are unchanged. Work remains local and uncommitted; owner review, recipe/nutrition specialists, and several deployment/security decisions remain outstanding. +At the time of this report, the worktree contained **57 paths (42 tracked modifications and 15 untracked files)**, not the 29 stated in the request; this was the pre-delivery M1/documentation snapshot. Backend and frontend verification passed. Both recipe workbook hashes were unchanged. M1 was subsequently delivered; Step 2 changes are now local and uncommitted, while recipe/nutrition specialists and several deployment/security decisions remain outstanding.    The approved Phase 1, bounded Phase 2, and P3 planning decisions are recorded accurately as decisions—not as evidence of implementation or permission for future work. Recipe content remains unreleased and no recipe-domain functionality was started. Stop here for owner review and explicit authorization.   @@ -123,7 +125,7 @@ Owner-approved planning decisions P3-01 through P3-15 remain the baseline. This    - **Stack:** React 19, TypeScript, Vite 8, Tailwind CSS 4; Laravel 13/PHP 8.5 with Sanctum; PostgreSQL 18; Node.js 24. Compatibility and patch versions must be rechecked against hosting before deployment.  - **Topology:** Cloudflare Pages for customer/admin frontends; Render Singapore for Laravel and managed PostgreSQL; Cloudflare R2 for images/objects; Cloudflare Stream for owned cooking videos. This is a planning topology, not provisioned infrastructure or final budget approval. -- **Product/API shape:** separate customer/admin applications over one Laravel API; `/api/v1` JSON REST principles; PostgreSQL as structured-data source of truth; OpenAPI as the contract format. No recipe-domain schema or import has been authorized. +- **Product/API shape:** separate customer/admin applications over one Laravel API; `/api/v1` JSON REST principles; PostgreSQL as structured-data source of truth; OpenAPI as the contract format. The empty recipe-domain schema was separately authorized and implemented in Step 2; no data import has been authorized.  - **Authentication/security:** stateful Sanctum sessions and CSRF; 30-minute customer idle/8-hour absolute target; 15-minute admin idle/8-hour absolute target; mandatory admin MFA; Super Admin, Content Admin, and Support Admin role baseline. Exact admin action grants and recovery operator remain open.  - **Customer lifecycle:** email verification/password reset are required; suspension/reactivation/export and a 30-day deletion grace period are recorded. Email delivery is not selected or implemented. Current registration authenticates immediately, before verification.  - **Data and recommendations:** preserve original quantity/unit wording; do not infer quantities, select range midpoints, or claim sufficiency for incomparable units. MVP recommendations are authenticated, with aggregate pantry and exact/partial/missing labels. @@ -219,8 +221,6 @@ These are dependencies on owner approvals, assigned specialists, or unavailable    ## 8. Final readiness decision   -**Background setup cannot genuinely be called complete. Do not begin the next development milestone yet.** The four M1 findings are corrected and locally verified, documents are reconciled, the recipe evidence is preserved, and all requested local checks pass. Completion/readiness is still blocked by owner review and delivery authorization; zero expert/nutrition validations and zero recipe releases; unresolved email provider/admin recovery/permission decisions; unverified hosting, cost, backup restore, and privacy/legal ownership; and unavailable enforced branch protection on the current GitHub plan. Remote CI has not tested the uncommitted tree. +**The original background-setup readiness determination remains conditional:** recipe release is blocked by zero expert/nutrition validations and unresolved content decisions; email provider/admin recovery/permission decisions, hosting cost, backup restore and privacy/legal ownership are also open. GitHub Free/private configuration does not enforce branch protection. These do not undo the later owner authorization of M1 or Step 2.   -M1 Step 1 has been implemented and locally verified as documented in -`M1_COMPLETION_REPORT.md`. Step 2 database implementation has not started. Stop for -owner review and explicit authorization before any further milestone work. +M1 was delivered and CI-verified. Step 2 database implementation is locally complete, with its tests and PostgreSQL evidence documented in [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md). Step 2 changes await owner review; no Step 3 work is authorized. diff --git a/docs/project-management/DECISION_REGISTER.md b/docs/project-management/DECISION_REGISTER.md index c81a04a..7bba95f 100644 --- a/docs/project-management/DECISION_REGISTER.md +++ b/docs/project-management/DECISION_REGISTER.md @@ -3,9 +3,15 @@  **Version:** Reconciled through 2026-12-09  **Purpose:** Status-bearing index of owner decisions and outstanding gates. The question bank is retained in `OPEN_QUESTIONS.md`; the current status in this register and the final background report control over older question wording.   -**Current state:** Phase 1 and the bounded Phase 2 preservation/structural-validation scope are approved. P3-01 through P3-15 are recorded as owner-approved planning decisions, not implementation authorization. The owner supplied M1–M4 summaries in the current conversation; local implementation/tests cover the four findings. M1 source remains uncommitted pending owner review. +**Current state:** Phase 1 and the bounded Phase 2 preservation/structural-validation scope are approved. P3-01 through P3-15 are recorded as owner-approved planning decisions. The owner separately authorized M1 delivery and Step 2 database implementation. M1 was pushed to `main` as `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; Step 2 schema migrations are applied locally to PostgreSQL 18.7 and await owner review. Recipe import, release, and Step 3 remain unauthorized.   -**Status overrides for legacy rows below:** DATA-02 is approved only for preservation/structural validation (47 active recipes, 744 ingredient rows); 0 recipes are approved for release. DATA-03 through DATA-10 have recorded owner dispositions under P2-05 through P2-10, with specialist review still pending where specified; preserve source quantities, conflicts, and ranges without applying corrections. DATA-11 preservation principles remain approved, but schema/import require separate authorization. ARCH-04 and P3-04 are verified. P3-01 through P3-15 supersede earlier P1 proposals where noted; in particular, CI is active, role/session targets and lifecycle requirements are decided, and hosting/backup target policies are recorded while actual provision/cost/restore validation remains pending. +**Status overrides for legacy rows below:** DATA-02 is approved only for preservation/structural validation (47 active recipes, 744 ingredient rows); 0 recipes are approved for release. DATA-03 through DATA-10 have recorded owner dispositions under P2-05 through P2-10, with specialist review still pending where specified; preserve source quantities, conflicts, and ranges without applying corrections. DATA-11 preservation principles remain approved; the separately authorized Step 2 schema is implemented, while recipe-data imports still require distinct authorization. ARCH-04 and P3-04 are verified. P3-01 through P3-15 supersede earlier P1 proposals where noted; in particular, CI is active, role/session targets and lifecycle requirements are decided, and hosting/backup target policies are recorded while actual provision/cost/restore validation remains pending. + +## Current implementation authorizations + +- **M1 customer authentication foundation:** explicitly authorized, committed, pushed, and CI-verified on `main` at `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`. This does not authorize Step 3. +- **Step 2 database implementation:** explicitly authorized by the owner after M1. Additive migrations/models/tests were applied through `pgsql_migrator` to the PostgreSQL 18.7 development database. The schema contains no recipe data. Owner review remains pending before any later milestone. +- **Not authorized:** recipe workbook edits, data import, public release, admin/customer recipe APIs, admin UI, AI integration, production infrastructure, or Step 3.    Owner decision statuses: **Owner decision recorded**, **Provisional**, **Deferred to Phase 2**, **Deferred to Phase 3**. Technical verification tasks are labeled separately. Recording an owner decision does not authorize implementation.   @@ -22,7 +28,7 @@ Owner decision statuses: **Owner decision recorded**, **Provisional**, **Deferre  | DATA-08 | POT-003 cinnamon | Awaiting user decision | Source says half-inch cinnamon stick; category export says one stick. | Preserve source length and reconcile category export separately. | Pending | Source-vs-export precedence; detailed review |  | DATA-09 | PUM-002 cinnamon | Awaiting user decision | Source says one piece about 3 inches; candidate stores 3 inch/piece, export stores 1/piece. | Approve representation preserving piece count and approximate length before normalization. | Pending | Quantity model; detailed review |  | DATA-10 | 50 numeric ranges | Awaiting user decision | Fifty bounded ranges are listed separately; endpoint and normalization policy is not approved. | Verify source endpoints; retain original text and never choose lower/upper/average arbitrarily. | Pending | Range review; serving display | -| DATA-11 | Ingredient quantity data contract (Decision Sheet item 11) | **Owner decision recorded; schema deferred to Phase 2** | Owner explicitly approved on 2026-12-08: preserve exact original quantity wording, original units and source references; create parsed numeric values only when evidence supports them; do not invent missing quantities, automatically select quantity-range endpoints, or perform unsupported unit conversions. | Preserve the original evidence as authoritative. Defer final database/API quantity schema design until Phase 2 review of recipe data and outstanding quantity issues. This approval does not approve a schema, imports, transformations, or application development. | Approved by owner, 2026-12-08 | Review 57 qualitative/missing/descriptor records and 50 ranges in Phase 2; finalize schema only after evidence review and separate approval | +| DATA-11 | Ingredient quantity data contract (Decision Sheet item 11) | **Owner preservation decision recorded; Step 2 schema separately authorized** | Owner explicitly approved on 2026-12-08: preserve exact original quantity wording, original units and source references; create parsed numeric values only when evidence supports them; do not invent missing quantities, automatically select quantity-range endpoints, or perform unsupported unit conversions. | Preserve the original evidence as authoritative. Historical Phase 2 deferral was superseded only by the later Step 2 authorization to implement an empty quantity-safe schema. This does not authorize source edits, imports, transformations, or publication. | Preservation approved by owner, 2026-12-08; Step 2 implementation separately authorized | Recipe import still requires specialist evidence, owner decisions and separate authorization |  | ARCH-04 | PostgreSQL integration gate | In progress | Windows `sc.exe qc/queryex` reports both services Running and gives their configured `pg_ctl.exe` paths/data directories; the corresponding installed `postgres.exe --version` binaries report 18.7 and 19.0. Readiness checks accept connections at 5433 and 5432. No authenticated SQL or active child-process inspection was available, and no app DB/role provisioning is confirmed. | Record service/install versions as established local evidence. Before application integration, verify the selected endpoint with SQL using project-approved local credentials and confirm the RasaLanka database/role. | Local installation/service version verified; DB integration pending | Environment report; API README |  | P1-01 | Technical stack baseline | Provisional | **Direction:** React 19, Vite 8, Laravel 13, PHP 8.5, PostgreSQL 18.7 are accepted provisionally. **Why:** a common supported baseline guides compatibility and deployment planning. **Evidence needed:** recheck current compatibility and target-host support before implementation/deployment; installed package versions are listed in `TECH_STACK.md`. | Keep as provisional planning baseline; no package change now. | Owner decision recorded; provisional | TECH_STACK; environment report; before implementation/deployment |  | P1-02 | Frontend architecture | Owner decision recorded | **Direction:** separate customer and admin frontends, one shared Laravel API. **Why:** preserves distinct user/admin experience and access boundaries while sharing backend services. **Evidence needed:** no additional evidence for this direction; API contract remains proposed. | Retain separate frontend boundaries/shared API in target architecture. | Owner decision recorded | SYSTEM_ARCHITECTURE; PROJECT_STRUCTURE; API design | @@ -44,15 +50,15 @@ Owner decision statuses: **Owner decision recorded**, **Provisional**, **Deferre  | P3-01 | Approved provisional technology baseline | Owner decision recorded | **Approved 2026-12-09:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Laravel 13, PHP 8.5, PostgreSQL 18, Node.js 24, Laravel Sanctum, with separate customer and admin frontends sharing one Laravel API. | Retain this as a provisional implementation baseline. Recheck package, runtime and provider compatibility before implementation or deployment. | Approved by owner, 2026-12-09 | P1-01, P1-03, P1-02, `PHASE_3_TECHNICAL_READINESS_REPORT.md` |  | P3-02 | Hosting and deployment topology | Owner decision recorded | **Approved 2026-12-09:** Cloudflare Pages for customer/admin frontends, Render Singapore for Laravel and managed PostgreSQL, Cloudflare R2 for image/object storage and Cloudflare Stream for video delivery. Final region, budget, cost limits, exact origins and provider compatibility remain implementation gates. | Use this topology as the Phase 3 planning baseline. Do not provision accounts/services or deploy until a later explicit implementation authorization. | Approved by owner, 2026-12-09 | P1-12, P1-13, P1-07, `PHASE_3_TECHNICAL_READINESS_REPORT.md` |  | P3-03 | Final runtime and PostgreSQL targets | Approved 2026-12-09 | Recommended exact baseline: Node 24.23.0/npm 11.21.3, PHP 8.5.13, Laravel 13.45.0, Sanctum 4.5.0, PostgreSQL 18.7, React 19.3.1, Vite 8.3.8, TypeScript 6.0.3, Tailwind 4.3.5. Lock exact versions in CI and verify the selected Render/host PostgreSQL implementation before deployment. | Approve the baseline provisionally; compatibility and patch versions must be rechecked. | Approved by owner, 2026-12-09 | P3-01, P1-03, `TECH_STACK.md` | -| P3-04 | PostgreSQL application database, role and test connection | Verified role separation 2026-12-09 | PostgreSQL 18.7 on `127.0.0.1:5433`, database `rasalanka` (0 tables at initial verification; framework/Sanctum foundation tables were later added under M1). `rasalanka_app` is LOGIN/NOSUPERUSER/NOCREATEDB/NOCREATEROLE with CONNECT and public USAGE; public CREATE is false. `rasalanka_migrator` is NOINHERIT LOGIN/NOSUPERUSER/NOCREATEDB/NOCREATEROLE with CONNECT and public USAGE/CREATE. Default privileges grant `rasalanka_app` table DML and sequence USAGE/SELECT/UPDATE for objects created by the migrator. | Runtime connection and role separation verified. Under the M1 authorization, the existing framework/Sanctum foundation migrations were then executed 2026-12-09 through `rasalanka_migrator`; runtime `rasalanka_app` DML was verified. No recipe/catalog/pantry domain table was created. | Verified 2026-12-09; M1 migration update 2026-12-09 | ARCH-04, P3-03, `ENVIRONMENT_VERIFICATION_REPORT.md` | +| P3-04 | PostgreSQL application database, role and test connection | Verified role separation 2026-12-09 | PostgreSQL 18.7 on `127.0.0.1:5433`, database `rasalanka`. `rasalanka_app` is LOGIN/NOSUPERUSER/NOCREATEDB/NOCREATEROLE with CONNECT and public USAGE; public CREATE is false. `rasalanka_migrator` is NOINHERIT LOGIN/NOSUPERUSER/NOCREATEDB/NOCREATEROLE with CONNECT and public USAGE/CREATE. Default privileges grant `rasalanka_app` table DML and sequence USAGE/SELECT/UPDATE for objects created by the migrator. | M1 foundation and Step 2 migrations were applied via `rasalanka_migrator`; the runtime account successfully read all 13 new tables. The database has 23 tables, six fixed categories, four baseline roles, and zero recipe records. PostgreSQL 19 was not targeted. | Verified 2026-12-09 after Step 2 | ARCH-04, P3-03, `ENVIRONMENT_VERIFICATION_REPORT.md`, Step 2 report |  | P3-05 | Production domains and local hostname | Approved 2026-12-09 | Recommended one owned root domain with `app.`, `admin.`, `api.` subdomains or equivalent separate origins, selected only after DNS ownership is confirmed. Use `localhost` consistently locally and exact HTTPS origins in CORS/Sanctum at implementation time. | Approve domain-selection policy now; exact DNS names are a provisioning detail gated by domain ownership. | Approved by owner, 2026-12-09 | P1-06, P1-07, P1-12, P3-02 |  | P3-06 | Sanctum/CORS/CSRF/cookies/session policy | Approved 2026-12-09 | Recommended stateful Sanctum sessions with CSRF, Secure/HttpOnly/SameSite cookies, exact CORS origins, `localhost` local hosts, 30-minute idle/8-hour absolute customer sessions and 15-minute idle/8-hour absolute admin sessions, plus revocation on password change/logout. | Approve as the implementation security baseline; browser testing remains mandatory. | Approved by owner, 2026-12-09 | P1-09, P1-10, `SECURITY_REQUIREMENTS.md` |  | P3-07 | Admin RBAC, MFA and account recovery | Approved 2026-12-09 | Recommended named roles: Super Admin, Content Admin and Support Admin. Mandatory MFA for all admins, TOTP/passkey-capable MFA, recovery codes, one responsible recovery approver and auditable role/recovery changes. | Approve the three-role baseline and mandatory MFA. | Approved by owner, 2026-12-09 | P1-08, P1-09, P1-13 |  | P3-08 | Customer lifecycle and email delivery | Approved 2026-12-09 | Recommended registration, required email verification and password reset; suspension/reactivation and account export for approved admin roles; deletion with 30-day recovery/grace period, media cleanup and audit/retention rules. Email provider remains a deployment-selection dependency. | Approve lifecycle policy and provider-neutral implementation. | Approved by owner, 2026-12-09 | P1-10, P1-13, P1-26 |  | P3-09 | Recommendations, pantry and serving behavior | Approved 2026-12-09 | Recommended authenticated MVP recommendations, aggregate one-row-per-customer-per-canonical-ingredient pantry, exact/partial-match labels, missing ingredients list and no quantity-sufficiency claim when units are incomparable. Preserve source quantity text; client may format approved numeric values, but range/free-text values remain non-scaled until source-specific approval. | Approve product behavior; no age/portion factors or invented quantities. | Approved by owner, 2026-12-09 | P1-12, P1-17, P1-18, P2 DATA-11 | -| P3-10 | Ingredient quantity representation | Approved 2026-12-09 | Recommended source fields `original_quantity_text`, `original_unit_text`, source reference and quantity kind, with nullable structured numeric/unit fields only where evidence supports parsing. Preserve ranges, size/length descriptors, to-taste, as-needed and unspecified values; never midpoint or convert silently. | Approve quantity-safe architecture; final field-level migration remains separate from Phase 2 sign-off. | Approved by owner, 2026-12-09 | DATA-11, P2 P2-09, P2 P2-10 | +| P3-10 | Ingredient quantity representation | Approved 2026-12-09 | Source fields `original_quantity_text`, `original_unit_text`, provenance, quantity kind, and nullable structured numeric/unit fields only where evidence supports parsing. Preserve ranges, size/length descriptors, to-taste, as-needed and unspecified values; never midpoint or convert silently. | Implemented as an empty Step 2 schema; recipe data import remains separately gated. | Approved by owner, 2026-12-09 | DATA-11, P2 P2-09, P2 P2-10, Step 2 report |  | P3-11 | Recipe images, videos and customer uploads | Approved 2026-12-09 | Recommended one cover image and optional ordered gallery images for recipes; Cloudflare R2 for originals/public derivatives and Cloudflare Stream for owned cooking videos; external video URLs disabled in MVP. Customer ingredient images are private, temporary and deleted after 24 hours unless a separate active recognition workflow requires it. Enforce allowlists, size limits, checksum/signature, quarantine and cleanup. | Approve the media baseline; final numeric limits and thumbnail/alt policy remain implementation configuration. | Approved by owner, 2026-12-09 | P1-11, P1-15, P1-25, P1-32 | -| P3-12 | API contract, database schema and import authorization | Approved 2026-12-09 | Recommended JSON REST `/api/v1`, stable success/error codes, UUID external IDs, OpenAPI contract, server validation/policies, PostgreSQL transactional schema and no recipe import until source mappings and P2 release scope are expressly approved. Phase 3 work may finalize only approved conceptual boundaries. | Approve contract principles and schema work as the next implementation milestone; do not interpret it as recipe import approval. | Approved by owner, 2026-12-09 | DATA-11, P2 P2-14/P2-15 | +| P3-12 | API contract, database schema and import authorization | Approved 2026-12-09 | JSON REST `/api/v1`, stable success/error codes, OpenAPI contract, server validation/policies, PostgreSQL transactional schema and no recipe import until source mappings and P2 release scope are expressly approved. | Step 2 schema implementation is separately authorized and complete; the API contract and recipe import remain distinct gates. | Contract principles approved; Step 2 explicitly authorized separately | DATA-11, P2 P2-14/P2-15, Step 2 report |  | P3-13 | GitHub, CI and release workflow | Owner decision recorded (2026-12-09) | **Decision (2026-12-09, owner, supersedes the earlier PR/reviewer recommendation):** private, single-developer project. Direct commits and pushes to `main` are allowed. Pull requests are not required. Mandatory reviewer approval is not required. Automated CI checks must run on pushes to `main`. Force pushes must be blocked. Branch deletion must be blocked. CI was added under the separate M1 authorization. | Apply this workflow for delivery. CI is active and the first run passed on `1c27c271`. The repository is private; GitHub Free does not allow repository rulesets for private repositories, so enforced force-push/branch-deletion protection is currently unavailable and must be restored when the plan permits. | Owner decision recorded 2026-12-09; M1 authorization granted 2026-12-09; CI completed; protection limitation documented | P1-14, P1-30 |  | P3-14 | Accessibility, browser compatibility and performance | Approved 2026-12-09 | Recommended WCAG 2.2 AA, mobile-first testing at 360/390/768/1280 widths, evergreen Chromium/Edge/Safari/Firefox, PWA install support, API p95 under 500 ms for normal reads, page LCP under 2.5 s on a representative mobile connection, and no public catalogue/cache leak. | Approve measurable release gates and product-specific UAT matrix. | Approved by owner, 2026-12-09 | P1-27, P1-46 |  | P3-15 | Backup, restore, disaster recovery and testing | Approved 2026-12-09 | Recommended provider-native encrypted backups/PITR if available, daily logical backup plus point-in-time target, RPO 24 hours, RTO 4 hours, monthly restore test and quarterly media/orphan review. Testing: Vitest, PHPUnit/feature tests, Playwright critical journeys, security negative tests and owner UAT. | Approve operational targets and testing/release acceptance as Phase 3 planning requirements. | Approved by owner, 2026-12-09 | P1-13, P1-27, P1-29 | @@ -60,11 +66,11 @@ Owner decision statuses: **Owner decision recorded**, **Provisional**, **Deferre  ## Decision classes    - **Confirmed:** GOV-01 and TAX-01; plus the owner decisions P1-01 through P1-16 with the provisional/deferred statuses stated per row. A provisional choice remains provisional, and a deferral remains open. -- **Proposed only:** Final quantity schema and detailed quantity/range behavior remain proposals; DATA-11 preservation principles are separately owner-approved. Guest recommendations, servings and other unaddressed behavior remain open in the question bank. +- **Implemented schema / proposed behavior:** The empty quantity-safe database schema is implemented under Step 2. DATA-11 preservation principles are owner-approved; parsing, scaling, serving display, guest recommendations, and import behavior remain gated by evidence and product decisions.  - **Phase 2 owner decisions:** DATA-02 through DATA-10 (source approval, row dispositions and 50 numeric ranges) remain unresolved and are not implied by the Phase 1 owner decisions. -- **Owner decision recorded:** DATA-11 / Decision Sheet item 11 is approved as data-preservation principles with final schema design deferred to Phase 2. No final database schema, import, transformation, or application development is approved. +- **Owner decision recorded:** DATA-11 / Decision Sheet item 11 approves data-preservation principles. The later Step 2 authorization approved schema implementation only; no recipe import, transformation, or application feature is thereby approved.  - **Evidence/technical verification:** Installation versions, repository state, and documented implementation inventory are facts, not owner decisions. PostgreSQL service/install version evidence does not replace authenticated SQL verification for the selected app connection.    ## Register maintenance   -Add evidence, dependencies and related documents before requesting approval. Record user decisions verbatim and date them; never infer approval from a proposal or file presence. Retain historical reports and label superseded snapshots rather than rewriting them. The original 47 questions remain in `OPEN_QUESTIONS.md`; the appended crosswalk classifies each item without deleting the questions. Update the register if the owner changes DATA-11 or its Phase 2 deferral. P1-11 (media) and Decision Sheet item 11 / DATA-11 (quantity) are different records; preserve both identifiers. +Add evidence, dependencies and related documents before requesting approval. Record user decisions verbatim and date them; never infer approval from a proposal or file presence. Retain historical reports and label superseded snapshots rather than rewriting them. The original 47 questions remain in `OPEN_QUESTIONS.md`; the appended crosswalk classifies each item without deleting the questions. Update the register if the owner changes DATA-11. The Step 2 authorization supersedes only the earlier schema-work deferral; P1-11 (media) and Decision Sheet item 11 / DATA-11 (quantity) are different records; preserve both identifiers. diff --git a/docs/project-management/DEVELOPMENT_ROADMAP.md b/docs/project-management/DEVELOPMENT_ROADMAP.md index 43aee39..c7c81ee 100644 --- a/docs/project-management/DEVELOPMENT_ROADMAP.md +++ b/docs/project-management/DEVELOPMENT_ROADMAP.md @@ -1,9 +1,9 @@  # RasaLanka 2.0 — Development Roadmap   -**Status:** Three-phase roadmap reconciled to current repository evidence and owner-approved decisions. No estimates or dates are inferred. +**Status:** Three-phase roadmap reconciled to current repository evidence and owner-approved decisions. M1 is delivered; Step 2 database implementation is locally complete and awaits owner review. No estimates or dates are inferred.  **Last verified:** 2026-12-09   -> **Current gate:** M1 foundation code and documentation are present locally and uncommitted. The owner supplied findings M1–M4 in the current conversation; the logout, missing Origin/Referer, bearer-token and OpenAPI-contract findings have been mapped to code/tests and verified locally. Owner review and explicit authorization are still required before delivery or the next milestone. +> **Current gate:** M1 is committed and CI-verified on `main` (`bef449b98d0f0c312af47982dae31ff8a4b3dbe2`). Step 2 was separately authorized and its additive schema is applied to PostgreSQL 18.7; focused database tests pass and all recipe tables are empty. Step 2 changes remain local and uncommitted. Stop for owner review; do not begin Step 3 without separate explicit authorization.    ## Phase 1 — Project foundation and requirements   @@ -20,7 +20,7 @@ Acceptance evidence: [Phase 1 completion report](PHASE_1_COMPLETION_REPORT.md),    ## Phase 2 — Recipe data preparation   -**Status: Bounded existing-dataset preservation and structural-validation scope approved (2026-12-09); recipe content is not release-, expert-, nutrition-, schema-, or import-ready.** +**Status: Bounded existing-dataset preservation and structural-validation scope approved (2026-12-09); recipe content remains not release-, expert-, nutrition-, or import-ready. The empty database schema was authorized separately under Step 2.**    Completed within the approved bounded scope:   @@ -28,20 +28,20 @@ Completed within the approved bounded scope:  - Re-verified the 47 active recipes and 744 ingredient rows; preserved the separate v4 review workbook.  - Completed the Phase 2 evidence, owner-disposition, source-recapture, structural-validation, issue and correction registers.  - Recorded that 0 of 47 recipes are approved, no correction was applied, and the 11 CHI-004 v3 values remain separate from the authoritative master. -- Prepared a quantity-safe data dictionary and source-to-database mapping proposal; this is not schema approval or import authorization. +- Prepared a quantity-safe data dictionary and source-to-database mapping. Step 2 implements an empty schema only; it is not source mapping, correction, or import authorization.    Remaining gates before any recipe release or import:    1. A named Sri Lankan recipe expert answers R-1…R-11 and R-13 (R-12 is not required); a named qualified nutrition reviewer answers N-1…N-3.  2. The owner reviews the expert evidence and explicitly authorizes any correction batches; changes, if authorized, go only into a new versioned workbook followed by validation.  3. The owner resolves content rights/attribution, the Dhal-to-Parippu display mapping after R-13, CHI-004 handling, source identity crosswalks, and remaining issue dispositions. -4. The owner separately authorizes quantity/schema and import design after evidence gates close. No recipe import, recipe-domain migration, seed, or application work is included in this roadmap's background phase. +4. Recipe data import/correction/publication still requires the evidence gates and separate owner authorization. Step 2's six category and four role reference rows are not recipe seeds.    Acceptance evidence: [Phase 2 final completion report](../../data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md), [final validation report](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md), [recipe validation inventory](../../data/recipes/reports/APPROVED_RECIPE_INVENTORY.md), and [data dictionary/mapping proposal](../database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md).    ## Phase 3 — Technical finalization, M1 foundation, and authorized development   -**Status: Technical planning decisions P3-01 through P3-15 are recorded as owner-approved; M1 delivery/review remains open; work beyond M1 is not authorized by this report.** +**Status: Technical planning decisions P3-01 through P3-15 are recorded as owner-approved. M1 is delivered; Step 2 is locally implemented and awaiting owner review. Step 3 is not authorized.**    ### Approved planning baseline   @@ -55,29 +55,34 @@ Acceptance evidence: [Phase 2 final completion report](../../data/recipes/report    Exact provider compatibility, spend limits, DNS names, secrets, email/MFA services, and deploy-time configuration remain implementation gates. No production service or infrastructure has been provisioned.   -### M1 — Authorized foundation slice +### M1 — Customer authentication foundation   -**Scope:** API envelope and OpenAPI foundation; customer registration/login/logout/current-user with first-party Sanctum sessions; framework/Sanctum baseline migrations plus customer role; customer auth client integration; CI setup. No recipe-domain implementation, admin app, AI provider/model, import, or production infrastructure. +**Status: Completed, committed, pushed, and CI-verified.** Commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; GitHub Actions run #48277922067 passed for the API and customer frontend.   -**Current evidence:** local Laravel suite 30 tests/176 assertions; Pint and Composer validation passed. Customer lint passed, 40 test files/218 tests passed, and production build passed with a pre-existing ~808 kB main-chunk warning. OpenAPI YAML parsed; all 73 internal references resolve; all 13 operations have unique IDs and responses; 9 implemented versioned API routes match, with the CSRF route separate and 3 catalog paths contract-only. GitHub Actions has one successful run on committed baseline `1c27c271cb57823b2663c94998aa4e83007af3a5`; it has not run on the current uncommitted tree. +M1 implements the customer session-auth foundation and corrected the four independent review findings. See [M1_COMPLETION_REPORT.md](M1_COMPLETION_REPORT.md) for its full file/test/security evidence.   -**Outstanding M1 acceptance criteria:** +**Remaining before public release (not a reason to overstate M1 scope):**   -1. Owner reviews the M1 finding-to-fix mapping and local working tree. -2. The four M1 findings are addressed and locally verified; maintain regression coverage and run remote CI on the reviewed tree only after owner authorizes delivery. -3. Resolve remaining auth conformance gaps before public release: email verification/password reset are not implemented and registration currently authenticates before verification. Customer idle expiry is configured to 30 minutes and the 8-hour absolute limit is enforced on current-user routes; production/browser behavior still requires verification. -4. Owner explicitly authorizes M1 delivery and any next milestone. No commit/push is authorized by this roadmap. +1. Implement and verify customer email verification/password reset and account lifecycle. +2. Verify production cookie, CORS/CSRF, rate-limit and session policies after exact domains/provider configuration. +3. Keep admin authentication and its MFA/recovery policy behind the remaining operational gates.   -### Remaining Phase 3 work after M1 is closed and separately authorized +### Step 2 — Database implementation   -The following work is ordered by dependency, not approved for start: +**Status: Locally implemented and applied to PostgreSQL 18.7; owner review pending.** Three migrations create 13 tables, fixed role/category reference rows, Eloquent relationships, data-integrity constraints, and rollback guards. The database contains no imported recipe content. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md). + +**Verification:** 13 focused database tests/45 assertions pass; full backend suite, Pint, and Composer validation results are recorded in the Step 2 report. PostgreSQL runtime/migrator separation is preserved. No Step 2 files were staged, committed, or pushed, and no CI run has been triggered for them. + +### Remaining Phase 3 work after Step 2 review and separate authorization + +The following work is ordered by dependency, not authorized by this roadmap:    | Workstream | Dependencies | Deliverables | Acceptance evidence / approval gate |  |---|---|---|---|  | Customer account lifecycle | Select email provider; implement approved session limits and verification/reset; privacy/account policies | Verified registration, reset, revocation, suspension/deletion/export flows | Negative auth/security tests, email delivery checks, owner approval before release | -| API/database contract | Phase 2 expert and owner data gates; quantity-safe design and P3-12 principles | Reviewed OpenAPI schemas, domain schema/migrations/rollback plan | Contract and schema review; no recipe import until separate authorization | -| Admin security and application | Exact action/permission matrix; MFA/recovery operator and process | Admin app/auth, roles/policies, audited customer/content operations | MFA, RBAC, cross-role denial, recovery and audit tests; owner authorization | -| Recipe catalog and content operations | Approved source mapping, correction scope, publication rights, schema/import authorization | Admin-managed recipes/ingredients/categories/media lifecycle and reviewed import | Row-level reconciliation, approved inventory, import exception report, no unapproved rows | +| API/domain implementation | Step 2 review; endpoint/resource contract and data ownership gates | Reviewed OpenAPI schemas, controllers, authorization and service boundaries | Contract tests, policy tests, and explicit owner authorization | +| Admin security and application | Exact action/permission matrix; MFA factor/recovery operator and process | Admin app/auth, role policies, audited customer/content operations | MFA, RBAC, cross-role denial, recovery and audit tests; separate authorization | +| Recipe catalog and content operations | Expert/nutrition review as applicable, approved source mapping, corrections, publication rights, and separate import authorization | Admin-managed recipes/ingredients/categories/media lifecycle and reviewed import | Row-level reconciliation, approved inventory, import exception report, no unapproved rows |  | Customer product journeys | Approved source values, pantry/recommendation/access policies | Pantry, catalog, mock/manual recognition, recommendations, serving presentation, cooking flow | Unit-aware quantity behavior, ownership/negative tests, customer UAT |  | Media, notifications, and privacy | Email/media provider compatibility, consent, format/size limits, retention/deletion rules | Provider-backed email/media lifecycle and cleanup | Upload abuse/security tests, 24-hour customer-image deletion, published-media access checks |  | Hosting, CI/CD, and recovery | Owner confirms budget, service compatibility, domain ownership, GitHub protection alternative | Separate local/test/staging/prod configuration, reviewed deploy/migration/rollback, monitoring/backups | Provider-cost approval, secrets review, restore test meeting P3-15, controlled deployment approval | @@ -87,6 +92,6 @@ No phase or milestone may be considered complete from documentation alone. Actua    ## Scope exclusions and stop rule   -- Do not begin work beyond the authorized M1 scope before the owner reviews this report and explicitly authorizes the next milestone. -- Do not modify the authoritative recipe workbook, create recipe-domain tables, write import code/data, build the admin application, train/integrate AI, provision production services, stage, commit, or push. +- Do not begin Step 3 until the owner reviews the Step 2 implementation report and explicitly authorizes the next milestone. +- Do not modify the authoritative recipe workbook, import recipe data, build recipe APIs or the admin application, train/integrate AI, provision production services, stage, commit, or push.  - Keep estimates and delivery dates unset until staffing, budget, approvals, and dependencies are known. diff --git a/docs/project-management/M1_COMPLETION_REPORT.md b/docs/project-management/M1_COMPLETION_REPORT.md index 4fbfdde..3076ae9 100644 --- a/docs/project-management/M1_COMPLETION_REPORT.md +++ b/docs/project-management/M1_COMPLETION_REPORT.md @@ -1,12 +1,14 @@  # RasaLanka 2.0 — Milestone M1 Completion Report   -**Status:** **Step 1 authentication implementation and local acceptance checks pass.** Owner review and delivery are pending. The owner supplied the four medium findings in the current conversation, and each has been mapped to implementation/tests and verified locally. +**Status:** **Step 1 authentication implementation and local acceptance checks pass.** M1 was subsequently committed, pushed, and CI-verified. This report remains scoped to M1; Step 2 database implementation was authorized separately.  **Date:** 2026-12-09  **Starting commit:** `1c27c271cb57823b2663c94998aa4e83007af3a5` (`main`)  **Authorization:** Owner authorized M1 exactly as scoped, including changing `SahanNimnaka/Rasa_Lanka` to private.    > **Reverification update (2026-12-09):** Local Composer validation, Pint, Laravel tests, customer lint/tests/build, OpenAPI parsing/reference checks, and route comparison pass. A disposable-SQLite live HTTP smoke test also exercised real Laravel cookie-session and CSRF behavior. The four supplied M1 findings are mapped and verified below. P3-06 customer idle/absolute expiry is also configured/enforced locally. This does not implement email verification, password reset, admin session policy, or production configuration.   +> **Delivery correction (2026-12-09):** The owner later authorized M1 delivery. Commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2` was pushed to `origin/main`; GitHub Actions run #48277922067 passed for the API and customer frontend. The owner then separately authorized Step 2 database implementation. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md); this is not Step 3 authorization. +  ## 1. Scope delivered    M1 is a foundation and contract slice: @@ -229,10 +231,8 @@ the committed `composer test` path is unaffected.  1. **Enforced branch protection is unavailable** while the repository is private on     GitHub Free. Re-enable the `protect-main` ruleset after an owner-approved plan     upgrade or alternative. -2. **M1 is uncommitted.** No delivery/CI run on the M1 tree until the owner authorizes -   commit/push. Local validation mirrors the CI jobs. -3. **Recipe domain intentionally absent:** no tables, routes, seeders, imports or content -   release. Quantity/serving schema remains open pending P2-15. +2. **M1 delivery is complete.** The above commit and CI run close the prior delivery gate. Step 2 changes remain uncommitted in the current worktree and have not run in remote CI. +3. **Recipe content remains gated:** M1 created no recipe-domain schema, routes, import or content release. The later Step 2 authorization created empty database tables only; source mapping, quantity decisions, imports and release remain gated.  4. **Deferred by scope:** admin frontend/RBAC/MFA, password reset/email verification,     profile mutation, AI/provider integration, production configuration, E2E tests, and     frontend bundle-size optimization. @@ -252,7 +252,8 @@ the committed `composer test` path is unaffected.  No recipe-domain migration/table, recipe import or catalog population, quantity/serving  implementation, admin frontend/roles, AI/provider integration, production configuration,  workbook change, force-push/reset/history rewrite, dependency addition, credential -exposure or approved-decision change was performed. Nothing was committed or pushed. +exposure or approved-decision change was performed **within M1**. The later separately +authorized Step 2 added empty schema only; M1's commit and push are recorded above.    ## 11. Step 1 completion assessment   @@ -265,6 +266,6 @@ exposure or approved-decision change was performed. Nothing was committed or pus  | Backend/frontend verification | **Pass:** 30 backend tests/176 assertions; 40 frontend test files/218 tests; Pint, Composer validation, ESLint, and production build pass. |  | Scope boundary | **Pass.** No recipe-domain implementation/import, admin app, AI, production infrastructure, or workbook change occurred. |   -**Conclusion:** Step 1 meets its local implementation and verification criteria; no critical/high-priority defect was found in the M1 authentication scope. This is not external security sign-off or production readiness. Owner review is required before delivery, and Step 2 database implementation is not authorized by this report. +**Conclusion:** Step 1 met its local implementation/verification criteria and was delivered with successful CI; no critical/high-priority defect was found in the M1 authentication scope. This is not external security sign-off or production readiness. Step 2 was authorized separately and is reported in its own milestone document.    **Stopping for owner review.** diff --git a/docs/project-management/OPEN_QUESTIONS.md b/docs/project-management/OPEN_QUESTIONS.md index 0e5ffe5..37d73aa 100644 --- a/docs/project-management/OPEN_QUESTIONS.md +++ b/docs/project-management/OPEN_QUESTIONS.md @@ -1,14 +1,14 @@  # RasaLanka 2.0 — Open Questions and Decisions   -**Status (2026-12-09):** This file preserves the historical 47-question bank and its status crosswalk. Current decisions are governed by [DECISION_REGISTER.md](DECISION_REGISTER.md), [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md), and [BACKGROUND_SETUP_FINAL_REPORT.md](BACKGROUND_SETUP_FINAL_REPORT.md); do not treat an old question phrasing as an open decision when the current decision register records it as resolved. +**Status (2026-12-09):** This file preserves the historical 47-question bank and its status crosswalk. M1 was subsequently committed/pushed and Step 2 schema implementation was separately authorized and completed locally; the current next-step gate is owner review. Current decisions are governed by [DECISION_REGISTER.md](DECISION_REGISTER.md), [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md), and [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md); do not treat an old question phrasing as an open decision when the current decision register records it as resolved.   -Phase 1 and the bounded Phase 2 existing-dataset scope are approved. P3-01 through P3-15 are recorded as owner-approved planning decisions. Phase 2 does not approve recipe content, expert/nutrition validation, schema, or imports. The owner supplied M1 findings M1–M4 in the current conversation; they are mapped to local implementation/tests. M1 delivery and the next milestone still require owner review and authorization. +Phase 1 and the bounded Phase 2 existing-dataset scope are approved. P3-01 through P3-15 are recorded as owner-approved planning decisions. Phase 2 does not approve recipe content, expert/nutrition validation, corrections, or imports. M1 is committed and CI-verified. The separately authorized Step 2 schema is applied to PostgreSQL 18.7, contains no recipe data, and awaits owner review before Step 3.    The current controlled source for Phase 2 is `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` (47 active recipes, 744 ingredient rows, SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`). Older multi-workbook counts below are historical evidence, not the current approved release dataset. Category mapping/publication rights remain open for release.    ## Repository and source data   -1. **Repository governance (resolved 2026-12-09):** owner decision P1-14/P3-13 records a private, single-developer workflow with direct commits/pushes to `main`, no PR/reviewer requirement, automated CI on pushes to `main`, and blocked force-push/branch deletion. Current state: private repository, `main` at `1c27c271cb57823b2663c94998aa4e83007af3a5`, CI active with a successful first run. GitHub Free disabled the `protect-main` ruleset after the private-visibility change, so enforced protection remains deferred until a plan upgrade or approved alternative. +1. **Repository governance (resolved 2026-12-09):** owner decision P1-14/P3-13 records a private, single-developer workflow with direct commits/pushes to `main`, no PR/reviewer requirement, automated CI on pushes to `main`, and blocked force-push/branch deletion. Current state: private repository, `main` at `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`, M1 CI successful. GitHub Free disabled the `protect-main` ruleset after the private-visibility change, so enforced protection remains deferred until a plan upgrade or approved alternative.  2. **Workbook source of truth and authorization:** Ten workbooks (eight category-specific, two consolidated) are now available and audited. Which set is authoritative, are all files final and authorized for publication, and may the consolidated workbooks be used only after reconciliation?  3. **Workbook mapping:** The category workbooks contain 20 unique recipe IDs; the master contains 59. Only 14 IDs overlap and 11 shared IDs have different titles; six category IDs are absent from the master. Approve a row-level mapping and source identity rule before import.  4. **Superseded category note:** An earlier decision recorded Rice and Fish as customer-facing categories. This was superseded by the owner's 2026-12-08 confirmation of exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. Do not add Rice/Fish absent a new requirement. Historical workbook-source questions remain separate from the approved category list. diff --git a/docs/project-management/PHASE_3_COMPLETION_CHECKLIST.md b/docs/project-management/PHASE_3_COMPLETION_CHECKLIST.md index 549614a..1fae755 100644 --- a/docs/project-management/PHASE_3_COMPLETION_CHECKLIST.md +++ b/docs/project-management/PHASE_3_COMPLETION_CHECKLIST.md @@ -1,6 +1,6 @@  # RasaLanka 2.0 — Phase 3 Completion Checklist   -**Status:** **PHASE 3 PLANNING DECISIONS APPROVED 2026-12-09 — M1 IMPLEMENTED LOCALLY; OWNER REVIEW AND DELIVERY PENDING** +**Status:** **PHASE 3 PLANNING DECISIONS APPROVED 2026-12-09 — M1 DELIVERED; STEP 2 LOCALLY IMPLEMENTED; OWNER REVIEW PENDING**  **Date:** 2026-12-09  **Primary report:** [`PHASE_3_TECHNICAL_READINESS_REPORT.md`](PHASE_3_TECHNICAL_READINESS_REPORT.md)   @@ -13,7 +13,7 @@  - [x] Fixed six-category scope and one-main-category-per-recipe rule preserved.  - [x] Public recipe media/private temporary customer upload boundary preserved.  - [x] Recognition remains mock/manual with no AI model or provider integration. -- [x] DATA-11 source quantity wording preservation preserved; no final quantity schema created. +- [x] DATA-11 source quantity wording preservation preserved; Step 2 implements an empty quantity-safe schema without importing data.    ## Environment verification   @@ -43,8 +43,8 @@  - [x] Laravel route inventory reviewed.  - [x] Versioned customer authentication route inventory verified.  - [x] Baseline framework/Sanctum migrations inventory verified. -- [ ] RasaLanka domain migrations/schema approved. -- [x] API response/error/pagination principles and OpenAPI foundation recorded; detailed domain schemas remain proposed. +- [x] RasaLanka Step 2 domain migrations/schema implemented and applied to PostgreSQL 18.7; recipe tables remain empty. +- [x] API response/error/pagination principles and OpenAPI foundation recorded; recipe API behavior remains unimplemented.  - [ ] Contract and authorization tests approved for implementation.    ## Authentication and authorization @@ -110,18 +110,18 @@  | PostgreSQL installation verified | **Passed** |  | PostgreSQL application database/role verified | **Passed**; runtime/migrator separation complete |  | Laravel test isolation | **Passed with SQLite memory**; PostgreSQL integration test database not required yet | -| API/database contract approved | **P3-12 principles approved; detailed domain schemas/import remain gated** | +| API/database contract approved | **Step 2 schema implemented; endpoint contracts, data mapping and recipe import remain gated** |  | Hosting/security/operations approved | **Partially passed**; provider cost/DNS/operations details remain |  | Git/CI workflow approved | **Owner decision recorded 2026-12-09 (P3-13):** direct commits/pushes to `main` allowed for solo private project; no PR/reviewer requirement; CI checks required on pushes to `main`; force pushes and branch deletion must be blocked. Repository is private and CI is active with a successful first run. GitHub Free disables rulesets on private repositories, so enforced protection is deferred. | -| Separate owner development authorization | **Granted for M1 foundation scope only.** The four supplied M1 findings are addressed and locally verified; owner review/delivery remains pending. Recipe/domain/admin/production work remains unauthorized. | +| Separate owner development authorization | **M1 delivered and CI-verified; Step 2 explicitly authorized and locally implemented.** Step 2 owner review remains pending; Step 3, recipe import, admin implementation and production work are not authorized. |    ## Final owner approval required   -M1 delivery and any next development milestone require the owner's review and separate explicit authorization. This checklist does not authorize implementation. +Step 2 owner review is required before Step 3. This checklist does not authorize implementation beyond the already scoped M1 and Step 2 work.    Before implementation work, the approved setup should include:   -1. Review the supplied M1 finding-to-fix mapping and corrected local tree before authorizing delivery. +1. Review [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md) and the current uncommitted Step 2 worktree before deciding whether to authorize Step 3.  2. Select an affordable GitHub protection alternative or plan upgrade if enforced force-push/branch-deletion controls are required.  3. Before later milestones, approve the remaining permission matrix and assign email/MFA/recovery services, production domains/budget, privacy/legal responsibility, and any Phase 2 expert/correction/import approvals at their stated gates.   diff --git a/docs/project-management/PHASE_3_TECHNICAL_READINESS_REPORT.md b/docs/project-management/PHASE_3_TECHNICAL_READINESS_REPORT.md index c39a25f..2017ec9 100644 --- a/docs/project-management/PHASE_3_TECHNICAL_READINESS_REPORT.md +++ b/docs/project-management/PHASE_3_TECHNICAL_READINESS_REPORT.md @@ -3,9 +3,9 @@  **Status:** **HISTORICAL READINESS REPORT — CURRENT STATUS IS SUPERSEDED BY BACKGROUND_SETUP_FINAL_REPORT.md**  **Review date:** 2026-12-09  **Scope:** architecture, compatibility, customer/admin/frontend structure, Laravel API, PostgreSQL, database/API concepts, security, hosting/operations, Git/GitHub, and development standards -**Implementation status:** Original Phase 3 review was read-only. A separate M1 foundation authorization was granted and implemented on 2026-12-09 (customer auth, OpenAPI foundation, local framework migrations, CI setup, repository visibility change); delivery remains pending owner review. See the post-approval update below. +**Implementation status:** Original Phase 3 review was read-only. M1 was later authorized, implemented, committed and CI-verified. Step 2 database implementation was separately authorized and is applied locally to PostgreSQL 18.7; its changes await owner review. This historical readiness report is superseded by the current roadmap and Step 2 report.   -> **Current-state correction (2026-12-09):** The owner supplied four M1 findings in the current conversation; they were mapped to implementation/tests and locally verified. The current M1 tree is still uncommitted and requires owner review. Email verification/password reset and production/admin session configuration remain gaps. The final report and roadmap supersede this document's earlier development-readiness conclusion; do not begin the next milestone without owner review and explicit authorization. +> **Current-state correction (2026-12-09):** M1 commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2` was pushed to `main` and its GitHub Actions run passed. The owner separately authorized Step 2; 13 additive tables and migrations are applied to PostgreSQL 18.7 with zero recipe rows. The Step 2 worktree is uncommitted and awaits owner review. Email verification/password reset, permission grants, MFA/recovery, hosting and production controls remain gaps. Do not begin Step 3 without explicit owner authorization.    ## 1. Executive determination   @@ -216,7 +216,7 @@ Preserved owner directions:    ## 7. Development readiness conclusion   -**Current conclusion (supersedes the historical conclusion above):** Phase 3 planning decisions are recorded as approved, and the M1 foundation scope was authorized. The owner supplied M1 findings M1–M4 in the current conversation; their corrections are mapped to code/tests and verified locally. The next development milestone remains **not ready to begin**: the current tree is uncommitted and has not run on remote CI, customer email verification/password reset and admin session controls remain incomplete, and production controls require hosting decisions. Recipe content/import, recipe-domain implementation, admin implementation and production deployment remain gated. +**Current conclusion (supersedes the historical conclusion above):** Phase 3 planning decisions are recorded as approved; M1 is delivered, and Step 2 database implementation is locally complete. Step 2 is not remotely CI-verified and awaits owner review. Step 3 is **not authorized**. Recipe content/import, recipe API behavior, admin application/authentication and production deployment remain gated.    The project is technically prepared at the review/documentation level, and the existing customer frontend passes build, lint and tests. The remaining setup items are:   diff --git a/docs/project-management/PROJECT_OVERVIEW.md b/docs/project-management/PROJECT_OVERVIEW.md index 63c5b48..531f77b 100644 --- a/docs/project-management/PROJECT_OVERVIEW.md +++ b/docs/project-management/PROJECT_OVERVIEW.md @@ -1,8 +1,8 @@  # RasaLanka 2.0 — Project Overview   -**Status:** Background setup reviewed; M1 foundation is present locally, uncommitted, and not closed pending review. +**Status:** M1 customer authentication is committed and CI-verified. Step 2 database schema is implemented locally on PostgreSQL 18.7 and awaits owner review; no recipe data is imported.  **Last verified:** 2026-12-09 -**Current implementation status:** Customer PWA lint, 218 tests, and production build pass; Laravel has customer stateful Sanctum auth, a versioned response envelope, OpenAPI foundation, and locally applied framework/Sanctum/role migrations (30 tests/176 assertions pass). The four supplied M1 findings have local code/test coverage and the OpenAPI contract has been parsed and route/reference-checked. Email verification/password reset, admin app, recipe-domain routes/tables, and recipe import remain unimplemented. CI is active; its only remote run passed on the committed baseline, not the current uncommitted tree. See [BACKGROUND_SETUP_FINAL_REPORT.md](BACKGROUND_SETUP_FINAL_REPORT.md). +**Current implementation status:** Customer PWA lint, 218 tests, and production build passed for M1; Laravel has stateful Sanctum auth, a versioned response envelope, OpenAPI foundation, and framework/Sanctum migrations. The four M1 review findings have regression coverage. Step 2 added 13 database tables and reference rows (six categories, four roles) to PostgreSQL 18.7; the schema suite passes locally, and the recipe/catalog tables contain no source data. Email verification/password reset, admin app, recipe APIs/import, publication, MFA behavior, and permission grants remain unimplemented. M1 CI passed on commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; Step 2 is not pushed and has no remote CI run. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md).    > **Current-scope correction (2026-12-08):** Exactly six customer-facing categories are approved: Brinjal, Chicken, Jackfruit, Parippu, Potato, and Pumpkin. Jack and Polos belong under Jackfruit while retaining their distinct recipe identities. Older eight-category statements are superseded. Historical snapshot sections are identified below; the [final background report](BACKGROUND_SETUP_FINAL_REPORT.md), [decision register](DECISION_REGISTER.md), and [roadmap](DEVELOPMENT_ROADMAP.md) control current status.   @@ -25,9 +25,9 @@ RasaLanka 2.0 is a Sri Lankan cuisine recipe discovery and cooking-assistance pl  | Item | Finding |  |---|---|  | Local folder `D:\Rasa_Lanka` | Historical first-inspection note. The folder now contains the customer PWA, Laravel API, admin placeholder, docs, data and research trees. | -| GitHub `SahanNimnaka/Rasa_Lanka` | Historical note. The repository is now private with default branch `main` at `1c27c271cb57823b2663c94998aa4e83007af3a5`; CI is active. | +| GitHub `SahanNimnaka/Rasa_Lanka` | Private repository, default branch `main`, M1 commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; CI active. |  | Workbook names | Ten actual workbooks were found under `C:\Users\User\Documents\FYP\Recipe - 3` and its parent. All 44 worksheets were inspected read-only; see the audit report. | -| Existing implementation/dependencies | Customer PWA and Laravel/Sanctum dependencies are installed and validated; the current local M1 tree is uncommitted and review closure is pending. | +| Existing implementation/dependencies | Customer PWA and Laravel/Sanctum foundation are present; Step 2 schema migrations/models/tests are in the uncommitted local worktree pending owner review. |  | Previous stack | React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router, Axios, Lucide React, PWA; Laravel 12, PHP 8.3, REST API; PostgreSQL 18.4. This is a stated previous proposal, not verified deployed software. |    ## Proposed high-level architecture @@ -63,7 +63,7 @@ Owner direction: maintain separate customer and admin frontend applications usin    ## Current limitation   -The local `main` branch tracks `origin/main` at `1c27c271cb57823b2663c94998aa4e83007af3a5`; M1 source and documentation changes are uncommitted. The active GitHub Actions workflow has one successful run on that committed baseline; it has not run on the current worktree. Owner decision P1-14/P3-13 permits direct commits/pushes to `main`, requires CI on pushes, and prohibits force-push and branch deletion. The repository is private, but GitHub Free currently leaves `main` unprotected; no GitHub settings were changed during this reconciliation. M1 delivery remains pending owner review, and no commit or push was performed. +The local `main` branch tracks `origin/main` at the delivered M1 commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; current Step 2 changes are local and uncommitted. M1 CI passed; no remote CI has run on Step 2. Owner decision P1-14/P3-13 permits direct commits/pushes to `main`, requires CI on pushes, and prohibits force-push and branch deletion. GitHub Free currently leaves `main` unprotected; this work has not changed GitHub settings. No Step 2 changes were staged, committed, or pushed.    ## Documentation and workbook review — 2026-12-08  
```

## Part B — Contents of all 18 untracked files

### api/app/Models/AdminActivityLog.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['actor_id', 'action', 'target_type', 'target_id', 'request_id', 'context'])]
class AdminActivityLog extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'context' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}

```

### api/app/Models/Ingredient.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['canonical_name', 'normalized_name', 'description', 'status'])]
class Ingredient extends Model
{
    public function recipeIngredients(): HasMany
    {
        return $this->hasMany(RecipeIngredient::class);
    }
}

```

### api/app/Models/MeasurementUnit.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['code', 'label', 'symbol', 'dimension'])]
class MeasurementUnit extends Model
{
    public function recipeIngredients(): HasMany
    {
        return $this->hasMany(RecipeIngredient::class, 'parsed_unit_id');
    }
}

```

### api/app/Models/Permission.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['key', 'description'])]
class Permission extends Model
{
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_permissions')
            ->withPivot('created_at');
    }
}

```

### api/app/Models/Recipe.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'source_recipe_id',
    'source_title',
    'display_title',
    'source_category_label',
    'category_id',
    'origin_label',
    'recipe_type_source',
    'cooking_variation_source',
    'region_source',
    'source_description',
    'display_description',
    'source_yield_text',
    'base_servings',
    'yield_basis',
    'source_preparation_time_text',
    'preparation_minutes',
    'preparation_time_basis',
    'source_cooking_time_text',
    'cooking_minutes',
    'cooking_time_basis',
    'source_total_time_text',
    'total_minutes',
    'total_time_basis',
    'source_method_text',
    'validation_status',
    'publication_status',
    'published_at',
    'archived_at',
])]
class Recipe extends Model
{
    protected function casts(): array
    {
        return [
            'base_servings' => 'decimal:3',
            'published_at' => 'datetime',
            'archived_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(RecipeCategory::class, 'category_id');
    }

    public function sources(): HasMany
    {
        return $this->hasMany(RecipeSource::class);
    }

    public function ingredients(): HasMany
    {
        return $this->hasMany(RecipeIngredient::class);
    }

    public function instructions(): HasMany
    {
        return $this->hasMany(RecipeInstruction::class)->orderBy('source_order');
    }

    public function media(): HasMany
    {
        return $this->hasMany(RecipeMedia::class)->orderBy('sort_order');
    }

    public function validationReviews(): HasMany
    {
        return $this->hasMany(RecipeValidationReview::class);
    }
}

```

### api/app/Models/RecipeCategory.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['description', 'sort_order'])]
class RecipeCategory extends Model
{
    public function recipes(): HasMany
    {
        return $this->hasMany(Recipe::class, 'category_id');
    }
}

```

### api/app/Models/RecipeIngredient.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'ingredient_id',
    'source_line_id',
    'source_order',
    'source_ingredient_name',
    'source_ingredient_category',
    'source_is_main_ingredient',
    'original_quantity_text',
    'original_unit_text',
    'quantity_kind',
    'quantity_value',
    'quantity_upper_bound',
    'parsed_unit_id',
    'preparation_note',
    'source_required_label',
    'source_notes',
])]
class RecipeIngredient extends Model
{
    protected function casts(): array
    {
        return [
            'source_is_main_ingredient' => 'boolean',
            'quantity_value' => 'decimal:4',
            'quantity_upper_bound' => 'decimal:4',
        ];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    public function ingredient(): BelongsTo
    {
        return $this->belongsTo(Ingredient::class);
    }

    public function parsedUnit(): BelongsTo
    {
        return $this->belongsTo(MeasurementUnit::class, 'parsed_unit_id');
    }
}

```

### api/app/Models/RecipeInstruction.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['recipe_id', 'source_order', 'source_text', 'display_text'])]
class RecipeInstruction extends Model
{
    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }
}

```

### api/app/Models/RecipeMedia.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'media_type',
    'storage_key',
    'external_url',
    'provider_reference',
    'mime_type',
    'byte_size',
    'duration_seconds',
    'title',
    'description',
    'alt_text',
    'sort_order',
    'status',
    'published_at',
    'created_by',
])]
class RecipeMedia extends Model
{
    protected function casts(): array
    {
        return ['published_at' => 'datetime'];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}

```

### api/app/Models/RecipeSource.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'source_id',
    'source_title',
    'source_url',
    'source_workbook',
    'source_sheet',
    'source_row',
    'source_reference',
    'rights_status',
    'verified_at',
    'evidence_notes',
])]
class RecipeSource extends Model
{
    protected function casts(): array
    {
        return ['verified_at' => 'datetime'];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }
}

```

### api/app/Models/RecipeValidationReview.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'review_type',
    'status',
    'reviewer_id',
    'reviewer_name',
    'evidence_reference',
    'notes',
    'reviewed_at',
])]
class RecipeValidationReview extends Model
{
    protected function casts(): array
    {
        return ['reviewed_at' => 'datetime'];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }
}

```

### api/app/Models/Role.php
```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['label'])]
class Role extends Model
{
    protected function casts(): array
    {
        return ['is_admin' => 'boolean'];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'role', 'key');
    }

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions')
            ->withPivot('created_at');
    }
}

```

### api/database/migrations/2026_12_09_120000_create_reference_and_access_tables.php
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('key', 32)->unique();
            $table->string('label', 80);
            $table->boolean('is_admin')->default(false);
            $table->timestamps();
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->foreignId('role_id')->constrained()->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->primary(['role_id', 'permission_id']);
        });

        Schema::create('recipe_categories', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 64)->unique();
            $table->string('name', 80)->unique();
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('sort_order')->unique();
            $table->timestamps();
        });

        Schema::create('measurement_units', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('label', 80);
            $table->string('symbol', 32)->nullable();
            $table->string('dimension', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('ingredients', function (Blueprint $table) {
            $table->id();
            $table->string('canonical_name', 255);
            $table->string('normalized_name', 255)->unique();
            $table->text('description')->nullable();
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->timestamps();
        });

        $now = now();

        DB::table('roles')->insert([
            ['key' => 'customer', 'label' => 'Customer', 'is_admin' => false, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'super_admin', 'label' => 'Super Admin', 'is_admin' => true, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'content_admin', 'label' => 'Content Admin', 'is_admin' => true, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'support_admin', 'label' => 'Support Admin', 'is_admin' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('recipe_categories')->insert([
            ['slug' => 'brinjal', 'name' => 'Brinjal', 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'chicken', 'name' => 'Chicken', 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'jackfruit', 'name' => 'Jackfruit', 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'parippu', 'name' => 'Parippu', 'sort_order' => 4, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'potato', 'name' => 'Potato', 'sort_order' => 5, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'pumpkin', 'name' => 'Pumpkin', 'sort_order' => 6, 'created_at' => $now, 'updated_at' => $now],
        ]);

        Schema::table('users', function (Blueprint $table) {
            $table->foreign('role')->references('key')->on('roles')->restrictOnDelete()->restrictOnUpdate();
            $table->enum('account_status', ['active', 'suspended', 'pending_deletion'])->default('active');
            $table->timestamp('suspended_at')->nullable();
            $table->timestamp('deletion_requested_at')->nullable();
            $table->timestamp('scheduled_deletion_at')->nullable();
            $table->index(['account_status', 'scheduled_deletion_at'], 'users_account_deletion_index');
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement(
                "ALTER TABLE users ADD CONSTRAINT users_account_lifecycle_check CHECK (
                    (account_status = 'suspended' AND suspended_at IS NOT NULL OR account_status <> 'suspended' AND suspended_at IS NULL)
                    AND
                    (account_status = 'pending_deletion' AND deletion_requested_at IS NOT NULL AND scheduled_deletion_at IS NOT NULL AND scheduled_deletion_at >= deletion_requested_at
                     OR account_status <> 'pending_deletion' AND deletion_requested_at IS NULL AND scheduled_deletion_at IS NULL)
                )"
            );
        }
    }

    public function down(): void
    {
        $hasNonDefaultUsers = DB::table('users')
            ->where('role', '<>', 'customer')
            ->orWhere('account_status', '<>', 'active')
            ->orWhereNotNull('suspended_at')
            ->orWhereNotNull('deletion_requested_at')
            ->orWhereNotNull('scheduled_deletion_at')
            ->exists();

        if ($hasNonDefaultUsers || DB::table('role_permissions')->exists()) {
            throw new LogicException('Cannot roll back database reference tables while assigned roles, permissions, or account lifecycle data exist.');
        }

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE users DROP CONSTRAINT users_account_lifecycle_check');
        }

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role']);
            $table->dropIndex('users_account_deletion_index');
            $table->dropColumn([
                'account_status',
                'suspended_at',
                'deletion_requested_at',
                'scheduled_deletion_at',
            ]);
        });

        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('recipe_categories');
        Schema::dropIfExists('measurement_units');
        Schema::dropIfExists('ingredients');
        Schema::dropIfExists('roles');
    }
};

```

### api/database/migrations/2026_12_09_120001_create_recipe_catalog_tables.php
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recipes', function (Blueprint $table) {
            $table->id();
            $table->string('source_recipe_id', 100)->nullable()->index();
            $table->text('source_title');
            $table->text('display_title')->nullable();
            $table->string('source_category_label', 100);
            $table->foreignId('category_id')->constrained('recipe_categories')->restrictOnDelete()->restrictOnUpdate();
            $table->string('origin_label', 100)->nullable();
            $table->text('recipe_type_source')->nullable();
            $table->text('cooking_variation_source')->nullable();
            $table->text('region_source')->nullable();
            $table->text('source_description')->nullable();
            $table->text('display_description')->nullable();
            $table->text('source_yield_text')->nullable();
            $table->decimal('base_servings', 10, 3)->nullable();
            $table->enum('yield_basis', ['unknown', 'source_stated', 'assumed', 'interpreted', 'conflicting'])->default('unknown');
            $table->text('source_preparation_time_text')->nullable();
            $table->unsignedInteger('preparation_minutes')->nullable();
            $table->enum('preparation_time_basis', ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'])->default('unknown');
            $table->text('source_cooking_time_text')->nullable();
            $table->unsignedInteger('cooking_minutes')->nullable();
            $table->enum('cooking_time_basis', ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'])->default('unknown');
            $table->text('source_total_time_text')->nullable();
            $table->unsignedInteger('total_minutes')->nullable();
            $table->enum('total_time_basis', ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'])->default('unknown');
            $table->text('source_method_text')->nullable();
            $table->enum('validation_status', ['unreviewed', 'in_review', 'validated', 'changes_requested', 'rejected'])->default('unreviewed');
            $table->enum('publication_status', ['draft', 'published', 'unpublished', 'archived'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['publication_status', 'category_id', 'id'], 'recipes_publication_category_index');
        });

        Schema::create('recipe_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->string('source_id', 120)->nullable();
            $table->text('source_title')->nullable();
            $table->text('source_url')->nullable();
            $table->string('source_workbook', 255)->nullable();
            $table->string('source_sheet', 120)->nullable();
            $table->unsignedInteger('source_row')->nullable();
            $table->text('source_reference')->nullable();
            $table->enum('rights_status', ['unreviewed', 'approved', 'restricted', 'unknown'])->default('unreviewed');
            $table->timestamp('verified_at')->nullable();
            $table->text('evidence_notes')->nullable();
            $table->timestamps();
            $table->index(['recipe_id', 'source_id'], 'recipe_sources_recipe_source_index');
        });

        Schema::create('recipe_ingredients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete()->restrictOnUpdate();
            $table->foreignId('ingredient_id')->nullable()->constrained('ingredients')->restrictOnDelete()->restrictOnUpdate();
            $table->string('source_line_id', 120)->nullable();
            $table->unsignedSmallInteger('source_order');
            $table->text('source_ingredient_name');
            $table->text('source_ingredient_category')->nullable();
            $table->boolean('source_is_main_ingredient')->nullable();
            $table->text('original_quantity_text')->nullable();
            $table->text('original_unit_text')->nullable();
            $table->enum('quantity_kind', ['exact', 'range', 'qualitative', 'unspecified', 'missing', 'ambiguous', 'unparsed'])->default('unparsed');
            $table->decimal('quantity_value', 12, 4)->nullable();
            $table->decimal('quantity_upper_bound', 12, 4)->nullable();
            $table->foreignId('parsed_unit_id')->nullable()->constrained('measurement_units')->restrictOnDelete()->restrictOnUpdate();
            $table->text('preparation_note')->nullable();
            $table->string('source_required_label', 80)->nullable();
            $table->text('source_notes')->nullable();
            $table->timestamps();
            $table->unique(['recipe_id', 'source_order'], 'recipe_ingredients_recipe_order_unique');
            $table->index('ingredient_id');
            $table->index('source_line_id');
        });

        Schema::create('recipe_instructions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete()->restrictOnUpdate();
            $table->unsignedSmallInteger('source_order');
            $table->text('source_text');
            $table->text('display_text')->nullable();
            $table->timestamps();
            $table->unique(['recipe_id', 'source_order'], 'recipe_instructions_recipe_order_unique');
        });

        Schema::create('recipe_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->enum('media_type', ['image', 'video']);
            $table->string('storage_key', 512)->nullable()->unique();
            $table->text('external_url')->nullable();
            $table->string('provider_reference', 255)->nullable();
            $table->string('mime_type', 127)->nullable();
            $table->unsignedBigInteger('byte_size')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->string('title', 255)->nullable();
            $table->text('description')->nullable();
            $table->text('alt_text')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->enum('status', ['pending', 'ready', 'failed', 'unpublished', 'deleted'])->default('pending');
            $table->timestamp('published_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->timestamps();
            $table->index(['recipe_id', 'media_type', 'status', 'sort_order'], 'recipe_media_listing_index');
        });

        Schema::create('recipe_validation_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->enum('review_type', ['recipe_expert', 'nutrition', 'content_rights', 'owner']);
            $table->enum('status', ['pending', 'approved', 'rejected', 'changes_requested'])->default('pending');
            $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('reviewer_name', 255)->nullable();
            $table->text('evidence_reference')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['recipe_id', 'review_type', 'status'], 'recipe_reviews_type_status_index');
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE recipes ADD CONSTRAINT recipes_base_servings_positive CHECK (base_servings IS NULL OR base_servings > 0)');
            DB::statement('ALTER TABLE recipes ADD CONSTRAINT recipes_time_values_nonnegative CHECK ((preparation_minutes IS NULL OR preparation_minutes >= 0) AND (cooking_minutes IS NULL OR cooking_minutes >= 0) AND (total_minutes IS NULL OR total_minutes >= 0))');
            DB::statement('ALTER TABLE recipe_sources ADD CONSTRAINT recipe_sources_source_row_positive CHECK (source_row IS NULL OR source_row > 0)');
            DB::statement('ALTER TABLE recipe_ingredients ADD CONSTRAINT recipe_ingredients_order_positive CHECK (source_order > 0)');
            DB::statement('ALTER TABLE recipe_ingredients ADD CONSTRAINT recipe_ingredients_quantity_nonnegative CHECK ((quantity_value IS NULL OR quantity_value >= 0) AND (quantity_upper_bound IS NULL OR quantity_upper_bound >= 0))');
            DB::statement("ALTER TABLE recipe_ingredients ADD CONSTRAINT recipe_ingredients_quantity_shape_check CHECK (
                (quantity_kind = 'exact' AND quantity_value IS NOT NULL AND quantity_upper_bound IS NULL)
                OR (quantity_kind = 'range' AND quantity_value IS NOT NULL AND quantity_upper_bound IS NOT NULL AND quantity_upper_bound >= quantity_value)
                OR (quantity_kind NOT IN ('exact', 'range') AND quantity_value IS NULL AND quantity_upper_bound IS NULL)
            )");
            DB::statement('ALTER TABLE recipe_instructions ADD CONSTRAINT recipe_instructions_order_positive CHECK (source_order > 0)');
            DB::statement('ALTER TABLE recipe_media ADD CONSTRAINT recipe_media_source_check CHECK ((storage_key IS NOT NULL AND external_url IS NULL AND provider_reference IS NULL) OR (storage_key IS NULL AND external_url IS NOT NULL AND provider_reference IS NULL) OR (storage_key IS NULL AND external_url IS NULL AND provider_reference IS NOT NULL))');
            DB::statement('ALTER TABLE recipe_media ADD CONSTRAINT recipe_media_order_positive CHECK (sort_order >= 0)');
            DB::statement('ALTER TABLE recipe_validation_reviews ADD CONSTRAINT recipe_reviews_reviewed_at_check CHECK ((status = \'pending\' AND reviewed_at IS NULL) OR (status <> \'pending\' AND reviewed_at IS NOT NULL))');
        }
    }

    public function down(): void
    {
        foreach (['recipe_validation_reviews', 'recipe_media', 'recipe_instructions', 'recipe_ingredients', 'recipe_sources', 'recipes'] as $table) {
            if (DB::table($table)->exists()) {
                throw new LogicException('Cannot roll back the recipe catalog schema while recipe data or review history exists.');
            }
        }

        Schema::dropIfExists('recipe_validation_reviews');
        Schema::dropIfExists('recipe_media');
        Schema::dropIfExists('recipe_instructions');
        Schema::dropIfExists('recipe_ingredients');
        Schema::dropIfExists('recipe_sources');
        Schema::dropIfExists('recipes');
    }
};

```

### api/database/migrations/2026_12_09_120002_create_admin_activity_logs_table.php
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('action', 100);
            $table->string('target_type', 100);
            $table->string('target_id', 100)->nullable();
            $table->string('request_id', 100)->nullable();
            $table->json('context')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['actor_id', 'created_at'], 'admin_activity_actor_time_index');
            $table->index(['target_type', 'target_id', 'created_at'], 'admin_activity_target_time_index');
            $table->index('request_id');
        });
    }

    public function down(): void
    {
        $hasAssignedAccountState = DB::table('users')
            ->where('role', '<>', 'customer')
            ->orWhere('account_status', '<>', 'active')
            ->orWhereNotNull('suspended_at')
            ->orWhereNotNull('deletion_requested_at')
            ->orWhereNotNull('scheduled_deletion_at')
            ->exists();
        $hasRecipeData = false;

        foreach (['recipe_validation_reviews', 'recipe_media', 'recipe_instructions', 'recipe_ingredients', 'recipe_sources', 'recipes'] as $table) {
            $hasRecipeData = $hasRecipeData || DB::table($table)->exists();
        }

        if (
            DB::table('admin_activity_logs')->exists()
            || DB::table('role_permissions')->exists()
            || $hasAssignedAccountState
            || $hasRecipeData
        ) {
            throw new LogicException('Cannot roll back the Step 2 schema while application, account, permission, or audit data exists.');
        }

        Schema::dropIfExists('admin_activity_logs');
    }
};

```

### api/tests/Feature/DatabaseMigrationRollbackTest.php
```php
<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DatabaseMigrationRollbackTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'database.connections.schema_rollback_test' => [
                'driver' => 'sqlite',
                'database' => ':memory:',
                'prefix' => '',
                'foreign_key_constraints' => true,
            ],
        ]);

        DB::purge('schema_rollback_test');
    }

    protected function tearDown(): void
    {
        DB::purge('schema_rollback_test');

        parent::tearDown();
    }

    public function test_empty_step_two_schema_rolls_back_without_removing_m1_authentication(): void
    {
        $this->migrateFresh();

        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('recipes'));
        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('recipe_categories'));

        $this->assertSame(0, Artisan::call('migrate:rollback', [
            '--database' => 'schema_rollback_test',
            '--step' => 3,
            '--force' => true,
        ]));

        $schema = Schema::connection('schema_rollback_test');
        $this->assertFalse($schema->hasTable('recipes'));
        $this->assertFalse($schema->hasTable('recipe_categories'));
        $this->assertTrue($schema->hasTable('users'));
        $this->assertTrue($schema->hasColumn('users', 'role'));
    }

    public function test_rollback_refuses_to_drop_recipe_data(): void
    {
        $this->migrateFresh();

        $connection = DB::connection('schema_rollback_test');
        $categoryId = $connection->table('recipe_categories')->where('slug', 'brinjal')->value('id');
        $connection->table('recipes')->insert([
            'source_title' => 'Rollback protection fixture',
            'source_category_label' => 'Brinjal',
            'category_id' => $categoryId,
            'yield_basis' => 'unknown',
            'preparation_time_basis' => 'unknown',
            'cooking_time_basis' => 'unknown',
            'total_time_basis' => 'unknown',
            'validation_status' => 'unreviewed',
            'publication_status' => 'draft',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        try {
            Artisan::call('migrate:rollback', [
                '--database' => 'schema_rollback_test',
                '--step' => 3,
                '--force' => true,
            ]);
            $this->fail('Rollback succeeded despite existing recipe data.');
        } catch (\LogicException $exception) {
            $this->assertStringContainsString('application, account, permission, or audit data exists', $exception->getMessage());
        }

        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('recipes'));
        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('admin_activity_logs'));
        $this->assertSame(1, $connection->table('recipes')->count());
    }

    private function migrateFresh(): void
    {
        $this->assertSame(0, Artisan::call('migrate:fresh', [
            '--database' => 'schema_rollback_test',
            '--force' => true,
        ]));
    }
}

```

### api/tests/Feature/DatabaseSchemaTest.php
```php
<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\MeasurementUnit;
use App\Models\Permission;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\RecipeIngredient;
use App\Models\RecipeInstruction;
use App\Models\RecipeSource;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_reference_data_matches_the_approved_categories_and_role_baseline(): void
    {
        $this->assertSame(
            ['Brinjal', 'Chicken', 'Jackfruit', 'Parippu', 'Potato', 'Pumpkin'],
            RecipeCategory::query()->orderBy('sort_order')->pluck('name')->all(),
        );

        $this->assertSame(
            ['customer', 'super_admin', 'content_admin', 'support_admin'],
            Role::query()->orderByRaw("CASE key WHEN 'customer' THEN 1 WHEN 'super_admin' THEN 2 WHEN 'content_admin' THEN 3 ELSE 4 END")
                ->pluck('key')
                ->all(),
        );
        $this->assertDatabaseCount('permissions', 0);
    }

    public function test_users_keep_the_customer_default_and_role_relation(): void
    {
        $user = User::factory()->create();
        $user->refresh();

        $this->assertSame('customer', $user->role);
        $this->assertSame('customer', $user->assignedRole->key);
        $this->assertSame('active', $user->account_status);
    }

    public function test_recipe_requires_one_valid_category_and_source_identity(): void
    {
        $category = RecipeCategory::query()->firstOrFail();

        $recipe = Recipe::query()->create([
            'source_title' => 'Original source title',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);

        $this->assertSame($category->id, $recipe->category->id);

        $this->expectException(QueryException::class);
        Recipe::query()->create([
            'source_title' => 'Invalid category',
            'source_category_label' => 'Unknown',
            'category_id' => 999999,
        ]);
    }

    public function test_recipe_source_title_is_required_while_public_fields_can_remain_unset(): void
    {
        $recipe = $this->createRecipe();
        $this->assertNull($recipe->display_title);
        $this->assertNull($recipe->display_description);

        $this->expectException(QueryException::class);
        Recipe::query()->create([
            'source_title' => null,
            'source_category_label' => 'Brinjal',
            'category_id' => RecipeCategory::query()->where('slug', 'brinjal')->value('id'),
        ]);
    }

    public function test_source_quantity_and_provenance_text_are_preserved_verbatim(): void
    {
        $recipe = $this->createRecipe();
        $source = RecipeSource::query()->create([
            'recipe_id' => $recipe->id,
            'source_id' => 'SRC-007',
            'source_title' => 'Original page title',
            'source_url' => 'https://example.test/recipes/source-007',
            'source_workbook' => 'Master.xlsx',
            'source_sheet' => 'All_Recipes_ML_Dataset',
            'source_row' => 14,
            'source_reference' => 'Workbook row 14; quantity text 1-2 cups',
        ]);
        $line = RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Green gram',
            'original_quantity_text' => '1-2 cups',
            'original_unit_text' => 'dry measure',
            'quantity_kind' => 'unparsed',
        ]);

        $this->assertSame('SRC-007', $recipe->sources->firstOrFail()->source_id);
        $this->assertSame('SRC-007', $source->source_id);
        $this->assertSame('https://example.test/recipes/source-007', $source->source_url);
        $this->assertSame('1-2 cups', $line->original_quantity_text);
        $this->assertSame('dry measure', $line->original_unit_text);
        $this->assertNull($line->quantity_value);
        $this->assertNull($line->quantity_upper_bound);
        $this->assertNull($line->parsed_unit_id);
    }

    public function test_supported_quantity_ranges_keep_both_values_and_their_parsed_unit(): void
    {
        $unit = MeasurementUnit::query()->create([
            'code' => 'cup',
            'label' => 'cup',
            'dimension' => 'volume',
        ]);
        $line = RecipeIngredient::query()->create([
            'recipe_id' => $this->createRecipe()->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Rice',
            'original_quantity_text' => '1-2 cups',
            'original_unit_text' => 'cups',
            'quantity_kind' => 'range',
            'quantity_value' => 1,
            'quantity_upper_bound' => 2,
            'parsed_unit_id' => $unit->id,
        ]);

        $this->assertSame('range', $line->quantity_kind);
        $this->assertSame('1.0000', $line->quantity_value);
        $this->assertSame('2.0000', $line->quantity_upper_bound);
        $this->assertSame('cup', $line->parsedUnit->code);
    }

    public function test_ingredient_normalized_names_are_unique(): void
    {
        Ingredient::query()->create([
            'canonical_name' => 'Green gram',
            'normalized_name' => 'green gram',
        ]);

        $this->expectException(QueryException::class);
        Ingredient::query()->create([
            'canonical_name' => 'Green Gram',
            'normalized_name' => 'green gram',
        ]);
    }

    public function test_recipe_instruction_order_is_unique(): void
    {
        $recipe = $this->createRecipe();

        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Salt',
            'original_quantity_text' => 'to taste',
            'quantity_kind' => 'qualitative',
        ]);
        RecipeInstruction::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_text' => 'Mix the ingredients.',
        ]);

        $this->expectException(QueryException::class);
        RecipeInstruction::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_text' => 'Duplicate step order.',
        ]);
    }

    public function test_recipe_child_rows_cascade_when_recipe_is_deleted(): void
    {
        $recipe = $this->createRecipe();
        $ingredientLine = RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Salt',
            'original_quantity_text' => 'to taste',
            'quantity_kind' => 'qualitative',
        ]);
        $instruction = RecipeInstruction::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_text' => 'Mix the ingredients.',
        ]);

        $recipe->delete();

        $this->assertDatabaseMissing('recipe_ingredients', ['id' => $ingredientLine->id]);
        $this->assertDatabaseMissing('recipe_instructions', ['id' => $instruction->id]);
    }

    public function test_referenced_categories_ingredients_and_sources_cannot_be_deleted(): void
    {
        $recipe = $this->createRecipe();
        $category = $recipe->category;
        $source = RecipeSource::query()->create([
            'recipe_id' => $recipe->id,
            'source_title' => 'Source record',
        ]);
        $ingredient = Ingredient::query()->create([
            'canonical_name' => 'Lentils',
            'normalized_name' => 'lentils',
        ]);
        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'ingredient_id' => $ingredient->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Lentils',
            'original_quantity_text' => '1 cup',
            'quantity_kind' => 'unparsed',
        ]);

        foreach ([$category, $ingredient] as $record) {
            try {
                $record->delete();
                $this->fail('A referenced record was deleted despite its restrict constraint.');
            } catch (QueryException) {
                $this->assertTrue(true);
            }
        }

        try {
            $recipe->delete();
            $this->fail('A recipe with retained source provenance was deleted.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }
    }

    public function test_role_permission_links_cascade_and_audit_actor_is_retained_as_null(): void
    {
        $role = Role::query()->where('key', 'content_admin')->firstOrFail();
        $permission = Permission::query()->create(['key' => 'recipes.review']);
        $role->permissions()->attach($permission->id);

        $permission->delete();
        $this->assertDatabaseCount('role_permissions', 0);

        $user = User::factory()->create();
        $logId = DB::table('admin_activity_logs')->insertGetId([
            'actor_id' => $user->id,
            'action' => 'customer.export',
            'target_type' => 'user',
            'target_id' => 'sample-target',
            'context' => json_encode(['reason' => 'test'], JSON_THROW_ON_ERROR),
        ]);

        $user->delete();

        $this->assertDatabaseHas('admin_activity_logs', ['id' => $logId, 'actor_id' => null]);
    }

    private function createRecipe(): Recipe
    {
        return Recipe::query()->create([
            'source_title' => 'Test source title',
            'source_category_label' => 'Brinjal',
            'category_id' => RecipeCategory::query()->where('slug', 'brinjal')->value('id'),
        ]);
    }
}

```

### docs/project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md

> **Historical snapshot, not recreated as a file.** Verification results for this worktree are in "Implementation status" at the top of this bundle. Section 5 of this report does not apply to this worktree.

```markdown
# RasaLanka 2.0 â€” Step 2 Database Implementation Report

**Status:** Implementation and verification complete; owner review pending. No Step 3 work started.
**Repository:** `SahanNimnaka/Rasa_Lanka`, branch `main`
**M1 baseline:** `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`
**Database:** PostgreSQL 18.7 development database via `pgsql_migrator`

## 1. Outcome and scope

Step 2's database architecture, additive migrations, Eloquent models/relationships, constraints, and focused regression tests are implemented. The migrations were applied to the configured PostgreSQL 18.7 database at `127.0.0.1:5433`; they were not run against PostgreSQL 19.

The design implements the approved six-category taxonomy, exactly one required category FK per recipe, stable recipe/source provenance fields, quantity-safe ingredient rows, validation/publication states, media references, admin role/permission foundations, and rollback protection. Existing M1 Sanctum/session authentication tables and behavior remain intact.

**No recipe workbook rows were imported.** PostgreSQL currently contains six category reference rows and four baseline role rows; recipes, sources, recipe ingredients, instructions, media, validation reviews, canonical ingredients, units, permissions, permission grants, and audit records all have zero rows.

## 2. Final architecture and constraints

All new internal primary keys are generated `bigint` values. Laravel runtime (`rasalanka_app`) and migrator (`rasalanka_migrator`) remain separate; migrations ran only via the migrator connection. Existing default privileges provide the runtime account table DML and the runtime account successfully read all new tables.

| Area | Implemented tables and key decisions |
|---|---|
| Customer/admin identities | Existing `users` model/table extended with `account_status`, suspension/deletion schedule timestamps, and a restrictive FK from the existing string `users.role` to `roles.key`. Existing M1 role default remains `customer`; `role` is not mass assignable. Current M1 auth does not yet enforce status transitions. |
| Roles and permissions | `roles`, `permissions`, `role_permissions`. Seeded role keys: `customer`, `super_admin`, `content_admin`, `support_admin`. The permission catalog and role grants remain empty because the exact action matrix is unresolved; access must remain deny-by-default until approved grants and authorization policies exist. |
| Categories, ingredients and units | `recipe_categories` has exactly the six seeded names in approved order: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Each recipe uses one non-null `category_id`. `ingredients` and `measurement_units` are empty; no aliases, mappings, or unit conversions were inferred. |
| Recipes and sources | `recipes` separates source wording from nullable display content and stores source identity, one category, origin label, yield/time source text and evidence bases, review state, and publication state. `recipe_sources` preserves source ID/title/URL and workbook/sheet/row references. Source references restrict physical recipe deletion. |
| Recipe ingredients and instructions | `recipe_ingredients` stores exact original quantity/unit text, source line identity/order, nullable canonical ingredient and parsed unit, and nullable supported numeric value/range. PostgreSQL checks quantity shape and non-negative values. `recipe_instructions` retains ordered source text and optional display text. |
| Media and validation | `recipe_media` stores image/video references, metadata, ordering and lifecycle state; bytes remain outside PostgreSQL. `recipe_validation_reviews` separates expert, nutrition, rights and owner review records. Both preserve history through restrictive recipe-delete behavior. |
| Audit | `admin_activity_logs` records an optional actor, action, target, request ID, safe JSON context and timestamp; deleting an actor preserves the log with a null actor reference. |

Foreign-key behavior is deliberate: role assignments and recipe categories restrict deletion; role-permission links cascade; recipe ingredient/instruction children cascade with a hard recipe deletion; ingredient/unit references restrict deletion; recipe source/media/review references restrict recipe deletion; reviewer/creator/audit actor references become null where history should remain.

Detailed column/type/index information is in [DATABASE_DESIGN.md](../database/DATABASE_DESIGN.md). Source-field rules are in [RECIPE_DATA_DICTIONARY_AND_MAPPING.md](../database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md).

## 3. Migrations and models

Three additive migrations were created:

1. `api/database/migrations/2026_12_09_120000_create_reference_and_access_tables.php`
2. `api/database/migrations/2026_12_09_120001_create_recipe_catalog_tables.php`
3. `api/database/migrations/2026_12_09_120002_create_admin_activity_logs_table.php`

Twelve Eloquent models were added: `Role`, `Permission`, `RecipeCategory`, `MeasurementUnit`, `Ingredient`, `Recipe`, `RecipeSource`, `RecipeIngredient`, `RecipeInstruction`, `RecipeMedia`, `RecipeValidationReview`, and `AdminActivityLog`. `User` was extended with the role, reviewer, and audit relationships plus lifecycle date casts; its M1 mass-assignment and password-hashing rules were preserved.

Rollback guards refuse to drop Step 2 tables when protected recipe, audit, permission, assigned-role, or account-lifecycle data exists. The empty-schema rollback preserves M1's `users.role` column and its authentication tables.

## 4. Verification results

| Check | Result |
|---|---|
| Full Laravel backend suite | **PASS** â€” 43 tests, 221 assertions, including all M1 authentication tests and 13 new database tests |
| Pint | **PASS** â€” `vendor/bin/pint --test` |
| Composer manifest | **PASS** â€” `composer validate --no-check-publish` |
| PostgreSQL migrations | **PASS** â€” all 3 migrations ran via `pgsql_migrator`; all 8 migration records show `Ran` |
| Live PostgreSQL constraints | **PASS** â€” rolled-back synthetic verification accepted a supported range and preserved its original text; rejected an invalid range and invalid category FK; restricted recipe deletion while provenance existed; cascaded owned instruction rows; left zero rows |
| Migration rollback | **PASS** â€” SQLite tests verify empty rollback preserves M1 and populated rollback refuses data loss. PostgreSQL's empty Step 2 schema was also rolled back and reapplied safely while correcting migration timestamps. |
| Runtime/migrator separation | **PASS** â€” runtime `pgsql` read all 13 new tables; schema changes were applied only with `pgsql_migrator` |
| PostgreSQL 18.7 schema state | **PASS** â€” 23 total tables: 10 existing baseline tables plus 13 Step 2 tables; 6 canonical categories; 4 roles; 0 recipes, source records, ingredient records, instructions, media, review records, permission rows, or audit rows |
| PostgreSQL 19 | **Not targeted** â€” no connection or migration command used PostgreSQL 19 |
| Recipe workbooks | **PASS** â€” authoritative source hash `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`; separate v4 review workbook hash `8bec448322776145afe342e06d62ba574c56df1f5866c2b2494ed5187f0a98b8`; both unchanged |
| Frontend checks | Not run; no frontend files changed |

Local PHP does not enable its already-installed `pdo_sqlite`/`sqlite3` extensions by default. The suite was run directly through PHPUnit with those local extensions enabled for that process; no dependency was installed. An initial default `php artisan test` attempt could not find the SQLite driver.

## 5. Documentation and roadmap updated

- [DATABASE_DESIGN.md](../database/DATABASE_DESIGN.md) now reflects the implemented schema and actual relationships/deletion rules.
- [RECIPE_DATA_DICTIONARY_AND_MAPPING.md](../database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md) maps current source fields to actual columns while retaining import restrictions.
- [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) records M1 delivery, Step 2 implementation, remaining dependencies, and the Step 3 stop gate.
- [DECISION_REGISTER.md](DECISION_REGISTER.md), [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md), [PROJECT_STRUCTURE.md](../architecture/PROJECT_STRUCTURE.md), [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md), [PHASE_3_COMPLETION_CHECKLIST.md](PHASE_3_COMPLETION_CHECKLIST.md), [PHASE_3_TECHNICAL_READINESS_REPORT.md](PHASE_3_TECHNICAL_READINESS_REPORT.md), [M1_COMPLETION_REPORT.md](M1_COMPLETION_REPORT.md), and [BACKGROUND_SETUP_FINAL_REPORT.md](BACKGROUND_SETUP_FINAL_REPORT.md) now distinguish the delivered M1 baseline from the uncommitted Step 2 state.
- The Phase 2 reports and decision register record that Step 2 authorized an empty schema only; recipe data approval, correction, import, and release remain blocked.

## 6. Deferred behavior and remaining limitations

- No recipe import, workbook edit, source correction, category mapping, content release, API, or admin UI was performed.
- `Dhal` to `Parippu` remains gated by R-13. The canonical `Parippu` category seed does not resolve that mapping.
- No recipe has expert/nutrition validation or publication approval; source identity, quantity conflicts, time/yield evidence, content rights, and correction decisions remain open.
- The exact role-to-permission matrix is not approved; permissions and role grants remain empty. Admin authorization policies are not implemented.
- Admin MFA is required by the approved baseline, but factor choice, recovery-code handling, recovery operator and lifecycle are unresolved. MFA storage tables are deferred rather than guessed.
- Customer email verification/password reset, account suspension/deletion/export flows, and authentication enforcement of `account_status` remain unimplemented.
- Pantry, favourites, recognition results, recommendations, cooking history, unit conversions, serving calculations, and media processing remain deferred.
- Hosting, production credentials, email/media providers, privacy/legal ownership, backup/restore operations, cost approval, and branch-protection limitations remain as recorded in the roadmap.
- Step 2 is not remotely CI-verified: the M1 CI run passed before these local changes. No files were staged, committed, or pushed.

## 7. Owner action and stop

**Owner action required now:** review this report and the uncommitted Step 2 worktree, then decide whether to accept Step 2. Separately authorize and define Step 3 before any further implementation. No additional content/data approval is needed to review this schema-only milestone.

**Step 2 implementation and verification criteria are met locally.** This report does not imply owner acceptance or authorize Step 3. Stop for owner review.

```

## Part C — Independent review report

```markdown
# RasaLanka 2.0 â€” Step 2 Independent Owner-Review Preparation Report

**Scope:** Read-only review of uncommitted Step 2 work in `D:\Rasa_Lanka` (branch `main`, baseline `bef449b`). No files modified, no DB changes, no Step 3.

## Summary verdict

Overall: **PASS with conditions**. Schema, models, constraints and rollback guards are coherent and internally consistent. Two medium-severity findings and several low-severity notes recorded below. No blocking contradictions found.

## PASS/FAIL matrix

| # | Area | Result |
|---|---|---|
| 1 | Database design & entity relationships | PASS |
| 2 | All three migrations & rollback safety | PASS |
| 3 | All 12 Eloquent models & relationships | PASS |
| 4 | Category & role constraints | PASS |
| 5 | Recipe ingredient quantity & source preservation | PASS |
| 6 | DB permissions & migration/runtime role separation | PASS |
| 7 | Both DB test files | PASS |
| 8 | Compliance with Step 2 restrictions | PASS |

## Findings

### F1 (Medium) â€” `Role` model `#[Fillable(['label'])]` omits `key`/`is_admin`
- File: `api/app/Models/Role.php:9-10`
- `key` and `is_admin` are seeded directly via DB but not mass-assignable. Acceptable for seed-only rows, but any future admin tooling creating roles via Eloquent would be unable to set `key`/`is_admin`. Recommended: include `'key'`, `'is_admin'` in Fillable or document that roles are seed-only.

### F2 (Medium) â€” `RecipeCategory` model `#[Fillable(['description','sort_order'])]` omits `slug`/`name`
- File: `api/app/Models/RecipeCategory.php:9`
- Categories are seeded; model cannot create full category rows. Consistent with seed-only policy but limits future management. Document seed-only or expand Fillable.

### F3 (Low) â€” `RecipeMedia` has no Eloquent relationship back to `User` creator beyond `creator()`; no `recipes()` inverse on `Ingredient`/`MeasurementUnit`/`User` for review lists
- Files: `api/app/Models/Ingredient.php`, `MeasurementUnit.php`
- Not required by Step 2; harmless. Could add `hasMany` for completeness.

### F4 (Low) â€” PG-only CHECK constraints are not enforced under SQLite test runtime
- Files: migrations `2026_12_09_120001...:132-147`, tests `DatabaseSchemaTest.php`
- Tests run on SQLite; PG CHECK constraints only validated on PG 18.7. Mitigation documented in implementation report. Acceptable.

### F5 (Low) â€” `admin_activity_logs` has no `updated_at`; `AdminActivityLog::$timestamps=false` with manual `created_at` useCurrent â€” consistent.

### F6 (Info) â€” `Recipe::instructions()` and `media()` eager-order by source/sort order; `ingredients()` not ordered. Minor inconsistency; recommend `->orderBy('source_order')` for deterministic reads.

### F7 (Info) â€” `down()` of migration 1 throws if `users.role` non-customer data exists; correct rollback safety.

## Recommended corrections

1. Expand Fillable on `Role` and `RecipeCategory` or formally mark seed-only (docs).
2. Add `orderBy('source_order')` to `Recipe::ingredients()`.
3. Consider adding inverse relations on `Ingredient`/`MeasurementUnit` for admin tooling (deferred OK).
4. Keep PG CHECK constraints; ensure CI runs PG-backed constraint tests before release.

## Compliance with Step 2 restrictions

- No recipe workbook rows imported: confirmed (0 recipe rows).
- No API/UI/Step 3 work: confirmed.
- No files staged/committed/pushed: confirmed (git status shows untracked only).
- Migrator/runtime separation maintained per implementation report.

## Files reviewed (18 new)

12 models + 3 migrations + 2 tests + implementation report. Full diff and contents provided separately for owner review.

---
*Independent review prepared; stop for owner review. No Step 3 started.*

```

## Part D — Medium findings disposition

- F1 (Medium): Role Fillable omits key/is_admin — documented as intentional seed-only; not corrected.
- F2 (Medium): RecipeCategory Fillable omits slug/name — documented as intentional seed-only; not corrected.
