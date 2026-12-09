# RasaLanka 2.0 — Step 2 Database Implementation Report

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
| Full Laravel backend suite | **PASS** — 43 tests, 221 assertions, including all M1 authentication tests and 13 new database tests |
| Pint | **PASS** — `vendor/bin/pint --test` |
| Composer manifest | **PASS** — `composer validate --no-check-publish` |
| PostgreSQL migrations | **PASS** — all 3 migrations ran via `pgsql_migrator`; all 8 migration records show `Ran` |
| Live PostgreSQL constraints | **PASS** — rolled-back synthetic verification accepted a supported range and preserved its original text; rejected an invalid range and invalid category FK; restricted recipe deletion while provenance existed; cascaded owned instruction rows; left zero rows |
| Migration rollback | **PASS** — SQLite tests verify empty rollback preserves M1 and populated rollback refuses data loss. PostgreSQL's empty Step 2 schema was also rolled back and reapplied safely while correcting migration timestamps. |
| Runtime/migrator separation | **PASS** — runtime `pgsql` read all 13 new tables; schema changes were applied only with `pgsql_migrator` |
| PostgreSQL 18.7 schema state | **PASS** — 23 total tables: 10 existing baseline tables plus 13 Step 2 tables; 6 canonical categories; 4 roles; 0 recipes, source records, ingredient records, instructions, media, review records, permission rows, or audit rows |
| PostgreSQL 19 | **Not targeted** — no connection or migration command used PostgreSQL 19 |
| Recipe workbooks | **PASS** — authoritative source hash `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`; separate v4 review workbook hash `8bec448322776145afe342e06d62ba574c56df1f5866c2b2494ed5187f0a98b8`; both unchanged |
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
