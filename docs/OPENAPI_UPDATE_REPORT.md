# RasaLanka 2.0 — Phase 2, Milestone 8: OpenAPI Specification Update

**Repository:** `D:\Rasa_Lanka`  
**Branch:** `main` at `525889d`  
**Date:** 2026-12-11  
**Status:** Complete — proceeding to Milestone 9

---

## 1. Summary

Updated `docs/api/openapi.yaml` from v0.1.0-m1 to v0.2.0-m2, documenting all endpoints implemented in Milestones 1-6:

- Customer email verification, resend, password reset (Brevo SMTP)
- Customer profile update (`PATCH /api/v1/me`)
- Customer pantry API (`GET/POST/PATCH/DELETE /api/v1/me/ingredients`)
- Customer ingredient image upload (`POST/DELETE /api/v1/me/ingredient-images`)
- Recipe recommendations (`POST /api/v1/recommendations`)
- Public recipe media (`GET /api/v1/recipes/{recipe}/media`)

---

## 2. Changes to `docs/api/openapi.yaml`

### Info section

| Field | Before | After |
|-------|--------|-------|
| `version` | `0.1.0-m1` | `0.2.0-m2` |
| `summary` | "Versioned customer authentication and catalog read contract" | "Versioned customer authentication and catalog contract" |

Description updated to reflect implemented features (profile update, pantry, ingredient images, recommendations, public media).

### Tags

Added `Customer` tag:
```yaml
- name: Customer
  description: Customer-facing features (pantry, profile, recommendations, ingredient images)
```

### Paths added/modified

| Path | Method | Description |
|------|--------|-------------|
| `/api/v1/me` | PATCH | Update customer profile (name/email, email change triggers re-verification) |
| `/api/v1/me/ingredients` | GET | List paginated pantry entries |
| `/api/v1/me/ingredients` | POST | Create/update pantry entry |
| `/api/v1/me/ingredients/{entry_id}` | PATCH | Update pantry entry |
| `/api/v1/me/ingredients/{entry_id}` | DELETE | Delete pantry entry |
| `/api/v1/me/ingredient-images` | POST | Upload ingredient image (JPG/PNG, max 5MB) |
| `/api/v1/me/ingredient-images/{image_id}` | DELETE | Delete ingredient image |
| `/api/v1/recommendations` | POST | Recipe recommendations ranked by pantry match |

### Schemas added

| Schema | Description |
|--------|-------------|
| `UpdateProfileRequest` | name + email validation rules |
| `PantryEntryRequest` | ingredient_id, quantity, unit for creating pantry entry |
| `PantryEntryUpdateRequest` | optional quantity/unit for updating |
| `PantryEntry` | pantry entry with embedded ingredient info |
| `PantryEntryItemResponse` | single pantry entry response wrapper |
| `PantryEntryCollectionResponse` | paginated pantry entries response |
| `IngredientImageUploadRequest` | multipart file upload |
| `IngredientImage` | image metadata with URL and expiry |
| `IngredientImageItemResponse` | single image response wrapper |
| `RecommendationRequest` | optional desired_servings |
| `RecommendationItem` | recipe with match metadata |
| `RecommendationListResponse` | paginated recommendations response |

### Responses reused

Existing response references used where applicable: `Unauthenticated`, `Forbidden`, `CsrfMismatch`, `ValidationError`, `RateLimited`, `NotFound`, `NullItemResponse`, `UserItemResponse`, `Meta`, `PaginationLinks`, `RecipeSummary`.

---

## 3. Verification

- YAML structure follows existing patterns in the file (indentation, `$ref` usage, response references)
- All new paths use existing response component references
- All new schemas follow existing naming conventions (PascalCase, `Request`/`Response`/`ItemResponse`/`CollectionResponse` suffixes)
- Tags section updated with new `Customer` tag

**Note:** Full YAML validation requires a YAML parser (not available in this environment). The edits follow existing file patterns closely.

---

## 4. Remaining Limitations

- OpenAPI spec does not yet document admin-only settings, audit log, category management, ingredient management, or MFA enrolment endpoints (admin API surface)
- Example values not provided for request/response bodies
- No webhook or event documentation

---

**Proceeding to Milestone 9: Recipe cover images.**