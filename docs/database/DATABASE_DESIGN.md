# RasaLanka 2.0 — Proposed Database Design

**Status:** Conceptual design only. P3-10/P3-12 approve the quantity-safe and API/database design principles; no recipe/catalog/pantry domain schema or migrations have been created. The M1 customer-role migration is the only RasaLanka-specific migration. Detailed schema and import remain separately gated by Phase 2 evidence and owner authorization.

> **Approved quantity baseline (DATA-11/P3-10):** Preserve exact original quantity wording, original units and source references; create nullable parsed values only where evidence supports them; preserve ranges and qualitative values; never invent amounts, select range endpoints automatically, or convert unsupported units. The field-level mapping in [RECIPE_DATA_DICTIONARY_AND_MAPPING.md](RECIPE_DATA_DICTIONARY_AND_MAPPING.md) is a proposal, not an import authorization or migration specification.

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
| `categories` | Exactly six owner-approved customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos recipes belong under Jackfruit while retaining their recipe identity/source lineage. Do not add Rice or Fish categories absent a new requirement. Admins may edit display order/descriptive display details only; canonical names cannot be changed. |
| `recipes` | Recipe identity and content: title, description, source/origin family, exactly one main category by owner decision, base servings, preparation/cook duration if supplied, status/published timestamps, audit timestamps. Store Jack/Polos origin separately while both are categorized under Jackfruit. Future schema shape remains unapproved. |
| `recipe_categories` | Many-to-many alternative is superseded by the owner's one-main-category-per-recipe decision. Do not implement this pivot for the approved category rule; a future direct category reference is a conceptual option, not a frozen schema. |
| `recipe_ingredients` | Recipe-to-source-ingredient-line relation with original quantity/unit text, quantity kind, optional nullable parsed numeric bounds/unit, evidence reference, preparation, optionality, and source order. Never require a numeric amount for qualitative, unspecified, range, size, or length text. Canonical ingredient linkage remains unresolved where the evidence does not establish equivalence. |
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
categories ──< recipes                               (conceptual one-category assignment; schema not frozen)
users ──< role/user-role >── roles ──< permissions
```

## Category and identity rules

- The approved customer-facing category list is exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin.
- Jack and Polos recipes map to Jackfruit. Preserve their source labels, recipe IDs, and source/origin identity separately; do not create Jack or Polos categories or rewrite recipe identities.
- Older eight-category statements listing Rice and Fish are superseded by the user's 2026-12-08 confirmation; no new requirement for those categories was found.
- Owner decision: each recipe has exactly one main category. Admins may edit display order and descriptive display details only; they cannot create, delete, or rename canonical categories. This is a requirements direction, not approval of migrations or an API contract.
- Workbook filenames are provenance clues, not proof of actual recipe/category mappings. Inspect their contents and confirm mapping before importing.

## Quantity and scaling model

For a recipe ingredient amount `a` defined for `b` base servings and customer-selected servings `s`, display the calculated amount `a × s / b`. Preserve the stored base amount. Require `b > 0`; amount values must be non-negative/positive according to ingredient semantics. Define decimal precision, rounding, fraction display, unit conversion, and behavior for ranges/free-text amounts based on the completed workbook audit and approved source values.

Customer pantry quantities are separate from recipe ingredient requirements. Recommendation matching should compare ingredients canonically; quantity sufficiency can only be claimed when units/dimensions are compatible. Otherwise show ingredient presence without asserting sufficient quantity.

## Approved quantity-safe design position

- Preserve `original_quantity_text`, `original_unit_text`, source reference and quantity kind for every recipe ingredient.
- Use nullable parsed numeric/unit fields only for supported evidence; retain lower and upper range values only when both are source-supported.
- Never reduce ranges to a midpoint or invent missing amounts.
- Keep qualitative and unspecified values nonnumeric.
- Do not approve age/portion factors for customer-facing use.
- Exact table/column constraints and migrations remain subject to a separate schema and import authorization after the open Phase 2 evidence gates; do not create them as part of this background setup.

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
2. **Category assignment/admin direction is recorded.** Owner selected exactly one main category per recipe and display order/descriptive display edits only; canonical names are fixed. Reflect this direction in future design, but do not freeze a database schema or API contract before the remaining data/product review.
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

Use the six-category set and one-main-category-per-recipe direction; preserve Jack/Polos origin separately; keep `recipe_videos` one-to-many; do not add recipe-image structures until media requirements are decided. DATA-11 preservation principles are approved, but final quantity schema design is deferred to Phase 2. These are conceptual directions, not migrations or schema approval.

### Workbook audit implications

Historical workbook-audit snapshot: it recorded an earlier eight-category direction, now superseded. Current approved customer-facing categories are exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, and Pumpkin; Jack and Polos belong under Jackfruit. The reported workbook counts and identity conflicts refer to that historical source set and must not be treated as current v3 counts. Do not finalize recipe identity mapping, serving constraints, or import assumptions until the current source set is approved and row-level mappings are reconciled. See [RECIPE_WORKBOOK_AUDIT_REPORT.md](../../data/recipes/reports/RECIPE_WORKBOOK_AUDIT_REPORT.md).
