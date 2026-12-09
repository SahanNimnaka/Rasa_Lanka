# RasaLanka 2.0 — Database Design

**Status:** Step 2 schema implemented locally and applied to the PostgreSQL 18.7 development database. The approved technical baseline is unchanged. No recipe rows, ingredient rows, media, review records, or permission grants have been imported or seeded.
**Last verified:** 2026-12-09
**Implementation report:** [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](../project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md)

> The owner separately authorized database design and migrations in Step 2. This does not authorize workbook edits, source mapping decisions, recipe imports, expert/nutrition approval, publication, or recipe APIs. The source workbooks remain unchanged.

## Database platform and access

- PostgreSQL 18.7 is the local structured-data source of truth. The Laravel runtime uses `pgsql` as `rasalanka_app`; migrations use `pgsql_migrator`. Secrets remain environment-only.
- Step 2 migrations ran only on the configured development endpoint `127.0.0.1:5433` (PostgreSQL 18.7). PostgreSQL 19 was not targeted.
- The runtime account has table DML and can read all new tables; the migrator owns schema changes. The established runtime/migrator separation is preserved.
- Internal primary keys are generated `bigint` IDs. Do not expose them as public identifiers without API review.
- Recipe source text and raw quantity/unit wording are retained separately from nullable normalized values. Media bytes are stored outside PostgreSQL; rows retain opaque references and metadata.

## Implemented tables

All tables use a `bigint` primary key unless a composite key is noted. Mutable records use Laravel `created_at`/`updated_at` timestamps unless stated otherwise.

| Table | Purpose and principal columns | Constraints and relationships |
|---|---|---|
| `users` (extended) | Existing M1 identity: name, unique email, password hash, email verification, remember token, and `role`. Step 2 adds `account_status`, `suspended_at`, `deletion_requested_at`, and `scheduled_deletion_at`. | `role` defaults to `customer` and references `roles.key` with update/delete restricted. Status is `active`, `suspended`, or `pending_deletion`. PostgreSQL enforces lifecycle timestamp consistency. M1 session, password-reset, and Sanctum foundation tables are preserved. |
| `roles` | Stable `key`, display `label`, `is_admin`. | Unique key. Migration seeds `customer`, `super_admin`, `content_admin`, and `support_admin`, matching the approved named-role baseline. Existing user rows remain customer. |
| `permissions` | Unique permission `key` and optional description. | No permission records are seeded; the exact role/action grant matrix remains unapproved. |
| `role_permissions` | Role-to-permission association and `created_at`. | Composite primary key `(role_id, permission_id)`; both foreign keys cascade on delete. |
| `recipe_categories` | Fixed category `slug`, `name`, optional description, and `sort_order`. | Unique slug, name, and sort order. Seeded in order: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Recipe rows reference exactly one non-null category. The model permits edits only to description and order. |
| `measurement_units` | Empty controlled-unit reference: unique `code`, label, optional symbol and dimension. | Parsed ingredient-unit references are nullable and restricted from deletion while in use. No conversion factors or units are seeded; conversion policy is deferred. |
| `ingredients` | Empty canonical ingredient master: canonical/normalized names, optional description, active/inactive status. | Normalized name unique; recipe references restrict deletion. Source ingredient text is stored on the recipe line and is not inferred as a canonical match. |
| `recipes` | Source recipe ID/title/category label; separate nullable display title; one `category_id`; optional origin/type/variation/region/source description; separate display description; source yield text and nullable `base_servings`; source time text and nullable minute values with evidence-basis enums; source method text; validation/publication statuses and lifecycle timestamps. | Category FK restricts deletion/update. Publication defaults to `draft`; validation defaults to `unreviewed`. A category/status/id index supports future listing. PostgreSQL checks positive base servings and non-negative times. |
| `recipe_sources` | Recipe FK, source ID/title/URL, workbook/sheet/row locator, source reference, rights status, verification timestamp, evidence notes. | Recipe deletion/update restricted to retain provenance. Source row, when present, must be positive in PostgreSQL. |
| `recipe_ingredients` | Recipe FK; nullable canonical ingredient FK; source line ID/order/name/category/main-ingredient marker; exact nullable original quantity/unit text; quantity kind; nullable parsed lower/exact value, upper bound and unit FK; preparation, source required/optional label and notes. | Unique `(recipe_id, source_order)`. Recipe deletion cascades owned lines; ingredient/unit deletion is restricted. PostgreSQL checks numeric values are non-negative and that exact/range/qualitative/missing/unparsed shapes are consistent. |
| `recipe_instructions` | Recipe FK, source order, required original instruction text, optional display text. | Unique `(recipe_id, source_order)`; recipe deletion cascades. Text is not split into steps unless source boundaries are supported. |
| `recipe_media` | Recipe FK; image/video type; exactly one storage key, external URL, or provider reference; MIME/size/duration, title/description/alt text, order, lifecycle status, publication timestamp, optional creating user. | Storage key unique. Recipe deletion is restricted until media references are removed; user deletion sets creator null. PostgreSQL checks exactly one locator and non-negative ordering. Store media bytes in object/video storage, never in this table. |
| `recipe_validation_reviews` | Recipe FK, review type (recipe expert, nutrition, content rights, owner), status, optional reviewer user and name snapshot, evidence reference, notes, review timestamp. | Recipe deletion restricted to preserve review history; reviewer deletion sets the user FK null. A resolved review requires `reviewed_at`; pending reviews do not. |
| `admin_activity_logs` | Optional actor FK, action, target type/ID, request ID, minimal JSON context, creation timestamp. | Actor deletion sets actor FK null; indexed by actor/time, target/time, and request ID. Retention and permitted context remain policy concerns. |

## Relationship and deletion policy

```text
users.role ──> roles.key ──< role_permissions >── permissions
recipe_categories ──< recipes ──< recipe_ingredients >── ingredients
                         │              └── measurement_units (optional parsed unit)
                         ├──< recipe_instructions
                         ├──< recipe_sources
                         ├──< recipe_media
                         └──< recipe_validation_reviews
users ──< admin_activity_logs (actor becomes NULL on user deletion)
```

- A recipe has one required category FK, never a category pivot. The category table has exactly the six seeded canonical names; Fish and Rice remain ingredients, not categories. Jack and Polos identity belongs in `origin_label`, not a new category.
- Recipe ingredient and instruction rows are owned children and cascade on recipe deletion. Source, media, review, category, ingredient and unit references restrict deletion where removal could lose provenance, external asset tracking, review history, or catalog consistency. Archive/unpublish records rather than hard-delete them as routine lifecycle behavior.
- `permission_role` rows cascade with their role/permission. User references in audit/review/media attribution use `SET NULL` where history should remain.
- Foreign keys, unique constraints, enum/check constraints, and relationship indexes are declared in migrations. Search/trigram indexes, unit conversion tables, and recommendation indexes are deferred until real queries and approved data exist.

## Quantity, yield, serving, time and provenance

- Preserve exact `source_title`, `source_category_label`, source recipe/ingredient identifiers, source URL/reference, workbook/sheet/row, `original_quantity_text`, and `original_unit_text`.
- Keep original quantity/unit wording authoritative. `quantity_value`, `quantity_upper_bound`, and `parsed_unit_id` are nullable. Exact quantities use one parsed value; a range retains both endpoints; qualitative, missing, ambiguous, and unparsed values remain text-only. PostgreSQL rejects incompatible numeric shapes and negative values. No source amount is altered by these migrations.
- Do not infer a canonical ingredient from a label or spelling. `ingredient_id` stays nullable until a reviewed crosswalk exists. `source_line_id` is not a canonical ingredient ID.
- Keep source yield/time wording and evidence basis separate from nullable parsed servings/minutes. Do not assume workbook times are source-stated or equate total time with preparation plus cooking time. Never use provisional age-based portion factors.
- Customer-serving calculations, numeric rounding/fraction display, unit conversion, yield resolution, passive-time behavior, and confidence/sufficiency claims require evidence and approved application rules; no calculation is implemented here.
- `recipes.validation_status` starts `unreviewed`, publication starts `draft`, and media starts `pending`. Database rows alone do not constitute expert/nutrition validation or publication approval; release policies and authorizations remain mandatory.

## Reference data and unresolved content decisions

- The six category rows and four role names are fixed reference seeds. No recipe, ingredient, unit, permission, review, or media rows are seeded.
- The authoritative workbook remains `Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`); the Phase 2 v4 review workbook remains separate (SHA-256 `8bec448322776145afe342e06d62ba574c56df1f5866c2b2494ed5187f0a98b8`).
- Source uses `Dhal`; owner approval for mapping it to the fixed `Parippu` category remains gated by R-13. No recipe row was inserted, so the category seed does not silently resolve that mapping.
- Current evidence records 47 active recipes, 744 ingredient rows, 0 recipes approved for release, and no applied corrections. The schema does not change those findings.

## Deferred structures and behavior

No separate tables are created yet for customer pantry entries, favourites (optional requirement), recognition/upload results, recommendations, cooking history/progress, user preferences, MFA factors/recovery codes, email delivery, or media-processing jobs. Add them only at the separately authorized feature milestone after requirements, retention, privacy, recovery, and operational policies are settled. In particular, MFA is mandatory for admins in the approved baseline, but factor type and recovery operation remain unresolved; this Step 2 does not invent an MFA storage contract.

The admin app, authorization policies, role permission grants, account verification/reset flows, 30-day deletion workflow, export/deletion service, audit logging behavior, recipe APIs, media upload lifecycle, recipe import, and publication workflow are not implemented by schema creation.

## Migration and rollback safety

The three additive migrations are:

1. `2026_12_09_120000_create_reference_and_access_tables.php`
2. `2026_12_09_120001_create_recipe_catalog_tables.php`
3. `2026_12_09_120002_create_admin_activity_logs_table.php`

Migrations were applied through `pgsql_migrator` on PostgreSQL 18.7. Rollback checks refuse to drop the Step 2 schema when recipe, audit, permission, non-default role, or account-lifecycle data exists. Empty-schema rollback preserves the M1 `users.role` column and its authentication tables. Review the [Step 2 implementation report](../project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md) for test and live-schema evidence.
