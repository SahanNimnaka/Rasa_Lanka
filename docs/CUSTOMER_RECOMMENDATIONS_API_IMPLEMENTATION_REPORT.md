# RasaLanka 2.0 — Phase 2, Milestone 6: Recipe Recommendations API

**Repository:** `D:\Rasa_Lanka`  
**Branch:** `main` at `525889d`  
**Date:** 2026-12-11  
**Status:** Complete — proceeding to Milestone 7  
**Owner decision D-06:** Recipe recommendations backend endpoint APPROVED

---

## 1. Summary

Implemented `POST /api/v1/recommendations` — an authenticated endpoint that matches published recipes against the customer's pantry entries and ranks them by how many of their ingredients the customer already has. Includes optional `desired_servings` parameter.

No frontend changes were needed — the existing `RecipeRecommendationsScreen` already performs client-side ranking using local pantry/ingredient data. The new API provides a server-side alternative that can be wired in a future milestone.

---

## 2. Backend Changes

### `api/app/Http/Requests/Customer/RecommendationRequest.php` (new)

Validation request for the recommendations endpoint:

| Field | Rules |
|-------|-------|
| `desired_servings` | sometimes, integer, min:1, max:50 |

### `api/app/Http/Resources/Customer/RecipeRecommendationResource.php` (new)

Resource that annotates a `Recipe` with recommendation metadata:

| Field | Description |
|-------|-------------|
| `id` | Recipe ID |
| `name` | Recipe display title |
| `summary` | Full `RecipeSummaryResource` (nested) |
| `match_percent` | Matched ingredients ÷ total ingredients × 100 (0 if no ingredients) |
| `matched_count` | Number of pantry-matched ingredients |
| `missing_count` | Number of ingredients not in pantry |
| `ingredient_count` | Total recipe ingredient lines |
| `matched_ingredients` | Array of pantry-matched ingredient line details |
| `missing_ingredients` | Array of ingredients not in pantry |

Each ingredient line entry includes: `id`, `name`, `ingredient_id`, `ingredient_name`, `quantity` (kind/value/upper_bound/unit), `required_label`.

### `api/app/Http/Controllers/Api/V1/Customer/RecommendationController.php` (new)

Single-action controller (`__invoke`):

1. Gets all published recipes with `ingredients.ingredient` and `category` eager-loaded
2. For each recipe, compares its ingredient IDs against the authenticated customer's pantry entry ingredient IDs
3. Computes match percentage, matched/missing ingredient lists
4. Sorts results by match percentage descending
5. If `desired_servings` is provided, secondary sort prioritizes recipes with matching base servings
6. Returns `ApiResponse::paginated()` wrapping `RecipeRecommendationResource` collection

### `api/routes/api.php` (modified)

Added import and route in the customer authenticated group:

```php
Route::post('/recommendations', [RecommendationController::class, '__invoke'])->middleware('throttle:recommendations');
```

### `api/app/Providers/AppServiceProvider.php` (modified)

Added `recommendations` rate limiter:

```php
RateLimiter::for('recommendations', function ($request) {
    return [
        Limit::perMinute(30)->by($request->ip()),
        Limit::perMinute(30)->by($request->user()?->id ?: $request->ip()),
    ];
});
```

---

## 3. Endpoint

### POST `/api/v1/recommendations`

**Access:** Authenticated customers only (`auth:sanctum`, `EnforceAbsoluteSessionLifetime`, `customer.suspension`)

**Rate limit:** 30/min per IP, 30/min per user (`recommendations`)

**Request:**
```json
{
  "desired_servings": 4
}
```

`desired_servings` is optional (integer, 1-50).

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Dhal Curry",
      "summary": { ... full RecipeSummaryResource ... },
      "match_percent": 75,
      "matched_count": 3,
      "missing_count": 1,
      "ingredient_count": 4,
      "matched_ingredients": [
        {
          "id": 10,
          "name": "Red lentils",
          "ingredient_id": 5,
          "ingredient_name": "Red lentils",
          "quantity": { "kind": "exact", "value": "1.0000", "upper_bound": null, "unit": { ... } },
          "required_label": "required"
        }
      ],
      "missing_ingredients": [
        {
          "id": 11,
          "name": "Coconut milk",
          "ingredient_id": 8,
          "ingredient_name": "Coconut milk",
          "quantity": { "kind": "exact", "value": "0.5000", "upper_bound": null, "unit": { ... } },
          "required_label": "required"
        }
      ]
    }
  ],
  "meta": { "api_version": "v1" }
}
```

**Errors:**
- 401: Not authenticated
- 403: Customer account suspended
- 422: Validation errors (desired_servings out of range)
- 429: Rate limited

---

## 4. Algorithm

| Step | Description |
|------|-------------|
| 1 | Fetch all published recipes with `ingredients.ingredient` and `category` eager-loaded |
| 2 | Fetch authenticated customer's pantry entry ingredient IDs |
| 3 | For each recipe, partition recipe ingredients into "matched" (ingredient_id in pantry) and "missing" (not in pantry) |
| 4 | Compute `match_percent = matched_count / ingredient_count × 100` |
| 5 | Sort by `match_percent` descending |
| 6 | If `desired_servings` provided, secondary sort prioritizes recipes with `base_servings === desired_servings` |
| 7 | Paginate results |

Quantities are not compared — only ingredient identity (ID match). Per API_DESIGN.md line 70: "Recommendations should not imply quantity sufficiency if units cannot be compared."

---

## 5. Development Checks

| Check | Command | Result |
|-------|---------|--------|
| PHP syntax (5 new/modified PHP files) | `php -l <file>` | PASS — no syntax errors |
| PHPUnit (full suite) | `vendor/bin/phpunit` | 248/250 PASS, 2 pre-existing failures (see below) |
| Laravel Pint | `vendor/bin/pint --test` | PASS |
| Composer validate | `composer validate --no-check-publish` | valid |

### Pre-existing Test Issues

Both failures are in `DatabaseMigrationRollbackTest` and are caused by migration batch count shifts (pantry_entries + ingredient_images migrations added batches 14 and 15). Documented in Milestones 2 and 5. Unrelated to Milestone 6.

---

## 6. Remaining Limitations

1. **No quantity matching:** Only ingredient identity is compared, not quantities or units (by design per API_DESIGN.md).
2. **No unit conversion:** Ingredients with different units but same canonical ID count as matched.
3. **Frontend not yet wired:** The existing `RecipeRecommendationsScreen` does client-side ranking. It can be updated to call this API in a future milestone.
4. **No fuzzy matching:** Only exact `ingredient_id` matches count. Recipes using ingredient lines without a linked canonical ingredient won't match pantry entries.

---

## 7. Restrictions Confirmation

- AI model: Not touched
- Comprehensive testing: Not performed (deferred per objective)
- Uncommitted changes under `apps/customer/`: Preserved (16 files untouched)
- Untracked files: Preserved (`package-lock.json`, `CookingFlowContext.test.tsx`)
- No destructive database operations or migrations executed
- No unnecessary packages installed
- No unrelated frontend functionality modified
- No commit or push performed
- No branch switches or Git history changes

---

**Proceeding to Milestone 7: Admin UI pages.**