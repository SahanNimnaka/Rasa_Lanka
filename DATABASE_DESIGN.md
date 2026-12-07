# RasaLanka 2.0 — Proposed Database Design

**Status:** Conceptual design only. No schema or migrations have been created. Finalize after workbook audit and product decisions.

## Design principles

- PostgreSQL is authoritative for structured application data; store image/video bytes outside the relational database.
- Use primary keys (UUID recommended for externally exposed IDs), foreign keys, `NOT NULL`, uniqueness, and check constraints deliberately.
- Keep catalogue source identity separate from customer-facing category taxonomy.
- Normalize many-to-many and ordered child relationships; maintain auditability and transaction boundaries.
- Use explicit archive/publish lifecycle behavior; do not expose unpublished records through public queries.
- Avoid storing derived serving-scaled values; derive them from base amounts and selected servings.

## Proposed entities

| Table | Purpose and key relationships |
|---|---|
| `users` | Customer/admin identity; unique normalized email, password hash, status, profile fields, verification timestamps, created/updated timestamps. Admins are users assigned roles. Soft-delete policy TBD. |
| `roles`, `permissions`, role/permission pivots | RBAC. Prefer package-compatible table names if Spatie is selected. Enforce server-side role and permission checks. |
| `ingredients` | Canonical ingredient dictionary: unique normalized name, display name, optional description, status and timestamps. Do not store recipe-specific quantities here. |
| `ingredient_aliases` (optional) | Maps spelling/language variants to canonical ingredient IDs, subject to workbook review and approval. |
| `measurement_units` (recommended) | Controlled unit identity/label and dimension where known; conversion policy must be explicit. Do not convert unlike units without verified conversion data. |
| `categories` | Eight owner-approved customer-facing categories: Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, Fish. Map master-workbook Dhal records to Parippu; keep Fish distinct. Unique slug/name and display order. |
| `recipes` | Recipe identity and content: title, description, source/origin family, base servings, preparation/cook duration if supplied, status/published timestamps, audit timestamps. Store Polos vs Jackfruit identity distinctly (for example `source_family` or source record metadata) even though each maps to the single Jackfruit category. |
| `recipe_categories` | Many-to-many recipe/category association with unique `(recipe_id, category_id)`. Use if recipes can belong to multiple categories; otherwise a direct FK is simpler. Proposed flexible choice; confirm after workbook review. |
| `recipe_ingredients` | Recipe-to-ingredient join with required base amount (`NUMERIC`), optional unit FK, optional preparation notes, and ordering. Unique recipe/ingredient where duplicate lines are not semantically valid; confirm with source data. |
| `recipe_instructions` | Ordered instruction rows: recipe FK, step number, instruction text, optional duration/media note. Unique `(recipe_id, step_number)`. |
| `recipe_videos` | One recipe to many video records. Fields: recipe FK, title, description, thumbnail storage key, video storage key or approved external URL, MIME type, size, duration if known, `sort_order`, publish status/timestamps, and created/updated metadata. Multiple videos per recipe are explicitly supported. |
| `user_ingredients` | Customer pantry rows: user FK, ingredient FK, optional numeric amount/unit, optional note, created/updated. Unique `(user_id, ingredient_id)` if only one aggregate row per ingredient; alternative multiple lots requires a product decision. |
| `favorites` (optional) | User/recipe association, unique `(user_id, recipe_id)`, timestamps. Include only if favourites are approved. |
| `admin_activity_logs` | Actor user FK, action, target type/ID, timestamp, request/correlation ID, and minimal before/after summary. Exclude credentials and unnecessary PII. Define retention and immutability requirements. |
| `media_uploads` (optional common metadata) | Upload lifecycle/owner, opaque storage key, media type, byte size, checksum, state and expiry. Useful for temporary recognition images or resumable upload finalization. Avoid duplicating `recipe_videos` metadata unnecessarily. |

## Key relationship sketch

```text
users ──< user_ingredients >── ingredients
users ──< favorites >───────── recipes             (optional)
users ──< admin_activity_logs
recipes ──< recipe_ingredients >── ingredients
recipes ──< recipe_instructions
recipes ──< recipe_videos                              (one-to-many, required)
recipes ──< recipe_categories >── categories           (proposed many-to-many)
users ──< role/user-role >── roles ──< permissions
```

## Category and identity rules

- Seed the eight customer-facing categories from the approved list.
- Map source-workbook Dhal category records to customer-facing Parippu; preserve their original source labels and recipe identities.
- Include Rice and Fish as distinct customer-facing categories; Fish is not merged into another category.
- Polos does not become a separate customer category. Store recipe identity/origin as Polos and link the recipe to category Jackfruit.
- Jackfruit recipes remain distinguishable from Polos recipes, even when displayed in the same category.
- Workbook filenames are provenance clues, not proof of actual recipe/category mappings. Inspect their contents and confirm mapping before importing.

## Quantity and scaling model

For a recipe ingredient amount `a` defined for `b` base servings and customer-selected servings `s`, display the calculated amount `a × s / b`. Preserve the stored base amount. Require `b > 0`; amount values must be non-negative/positive according to ingredient semantics. Define decimal precision, rounding, fraction display, unit conversion, and behavior for ranges/free-text amounts based on the completed workbook audit and approved source values.

Customer pantry quantities are separate from recipe ingredient requirements. Recommendation matching should compare ingredients canonically; quantity sufficiency can only be claimed when units/dimensions are compatible. Otherwise show ingredient presence without asserting sufficient quantity.

## Constraints and indexes

Recommended baseline (exact migrations deferred):

- Unique normalized user email; unique category slug, ingredient normalized name, and role/permission names.
- Foreign keys with intentional delete behavior: prevent accidental cascades for referenced catalogue/audit data; soft archive where history matters.
- Check constraints for positive recipe base servings, non-negative ordering, valid positive quantities where required, and legal status values.
- Unique `(recipe_id, step_number)` and `(recipe_id, sort_order)` as suitable; allow order ties only if product rules permit.
- Index foreign keys and common access paths: published recipe/status + category joins; normalized ingredient lookup; `(recipe_id, sort_order)` for instructions/videos; `(user_id, ingredient_id)` pantry; audit `(actor_id, created_at)` and target/time.
- Use PostgreSQL text search/trigram only if query quality requirements warrant it; define ranking/locale behavior before selecting an index strategy.
- Do not add indexes without matching query patterns; validate critical plans with realistic imported data later.

## Transactions, lifecycle, and data integrity

- Saving recipe content and child ingredients/instructions/category links should be atomic.
- Upload bytes and DB metadata cannot share a distributed transaction. Use explicit upload states (`pending`, `ready`, `failed`, `deleted`), finalize only after storage verification, and clean abandoned objects.
- A published recipe should not reference unavailable video media as if playable. Replacements should be staged, validated, then atomically switched.
- Unpublishing a recipe hides it from public listing/recommendation/detail endpoints; admins retain access.
- Deletion/retention behavior for customer accounts, pantry entries, media, and audit rows requires a documented policy.

## Backup, restore, and privacy

- Restrict database network access to application/operations networks; use TLS where supported and least-privilege DB credentials.
- Encrypt backups at rest, restrict access, set retention, and periodically test restore to an isolated environment.
- Confirm RPO/RTO, backup frequency, region/data-residency needs, retention and deletion obligations before production.
- Keep temporary customer recognition uploads separate from catalogue media and expire/delete them according to an approved policy.

## Review findings — proposed model clarifications (unapproved)

The existing conceptual model includes the required core links, including the explicit one-to-many `recipes` → `recipe_videos` relation. The following omissions/ambiguities should be resolved before schema approval:

1. **Recipe images are missing.** The `recipes` entity does not identify a cover image, and there is no image relation. If recipe images are confirmed, model them with a `recipe_media`/`recipe_images` relation (or a single cover key only if exactly one image is required) including storage key, media type, alt text, display order if multiple, status, and timestamps. Do not mix customer recognition uploads with catalog media.
2. **Category cardinality remains open.** The owner approved eight fixed customer-facing categories and the Dhal-to-Parippu mapping; admin category CRUD is also requested. Clarify whether admins may add/delete/rename categories and whether recipes may have multiple categories. Recommended baseline is one `category_id` per recipe and a protected eight-row category set. Keep the pivot only if multi-category recipes are approved.
3. **Recipe identity/provenance needs durable fields.** Store an explicit source identity such as `recipe_origin` (`jackfruit` vs `polos`) separate from the public category, plus source workbook/sheet/row or stable source identifier after workbook audit. Do not rely solely on filename or title.
4. **Ingredient amount representation is too narrow.** A mandatory numeric quantity cannot faithfully represent ranges, “to taste”, unquantified ingredients, or workbook text. The audit found text and numeric per-person values and unresolved quantities. Consider nullable numeric amount plus a safe `amount_text`/quantity-kind field; preserve original source text for audit. Never parse guesses into numeric data.
5. **Unit normalization is incomplete.** Define unit dimension, alias and conversion policy before quantity sufficiency checks. An amount should not be compared across incompatible units. Keep numeric precision sufficient for fractions and scaling.
6. **User/pantry lifecycle is open.** Unique `(user_id, ingredient_id)` encodes one aggregate pantry row; if users need multiple lots/expiration/notes, use separate pantry item records. Product choice required.
7. **Recipe publication model:** specify draft/published/unpublished/archived states, `published_at`, `unpublished_at` or equivalent audit history, and who changed state. If unpublishing is reversible, avoid treating it as deletion.
8. **Media model and metadata:** one-to-many video relation is correct. Add `created_by`/`updated_by` where needed, stable provider/object identifier, upload state, approval/publication timestamps, and replacement history or cleanup status. A single thumbnail key is insufficient if video thumbnail replacement/history matters.
9. **Audit integrity:** reference actor user with `ON DELETE SET NULL` or retain a safe immutable actor snapshot if accounts can be deleted. Define target polymorphic reference without unsafe dynamic joins, retention and index strategy. Consider storing diffs only for specifically audited fields.
10. **Timestamps and ownership:** state consistent `created_at`/`updated_at` on mutable records and lifecycle timestamps where needed; pivots need timestamps only where association events are meaningful. Record creator/updater for admin-managed catalog entities if audit requirements need it.
11. **Foreign-key/delete semantics:** the existing generic “avoid cascades” is not enough. Define per relation: recipe child rows may cascade on a hard delete only after archival/retention policy; ingredients referenced by recipes should be deactivated rather than deleted; users and audit records require retention-aware behavior.
12. **Indexes should match list/search queries.** Confirm pagination ordering and category filter query shape, then use composite indexes such as `(status, published_at, id)` as appropriate; test with real workbook-derived data. Avoid an arbitrary index on every status field.

### Recommendation for the approval baseline

Use canonical category table plus one category FK unless multi-category assignment is approved; preserve Jackfruit/Polos origin in a separate recipe field; add recipe image metadata if image display is confirmed; keep `recipe_videos` one-to-many; represent units and free-form source amounts without fabricated conversions. These are design proposals, not migrations or schema changes.

### Workbook audit implications

The owner approved eight customer-facing categories: Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, and Fish; Dhal maps to Parippu and Fish remains distinct. The two consolidated workbooks contain 59 recipes each and agree on recipe IDs/titles, while the eight category workbooks contain 20 unique recipes; only 14 IDs overlap, and 11 shared IDs have different titles. Do not finalize recipe identity mapping, serving constraints, or import assumptions until the owner approves the source set and row-level mappings. See [RECIPE_WORKBOOK_AUDIT_REPORT.md](./RECIPE_WORKBOOK_AUDIT_REPORT.md).
