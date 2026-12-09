# Deliverable 3 — Ingredient Quantity Evidence

**Status:** Evidence complete; **no quantity was changed, invented, converted or approved.**
**Date:** 2026-12-08
**Authoritative source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75…d6ff4`)
**Row-level evidence of record:** `data/recipes/reports/RECIPE_DATA_ISSUE_REGISTER.xlsx` (211 issues + 744-row accounting) and `REMAINING_46_INGREDIENT_QUANTITY_DETAILED_REVIEW.md`
**Scope:** 744 ingredient rows across 47 active recipes.

---

## 1. Inventory of the 744 source quantity strings

| Quantity class | Rows | Handling in this phase |
|---|---:|---|
| Plain numeric / fraction text | 625 | Retain exact source text; per-person fields remain provisional and unapproved |
| Numeric range | 50 | Retain both endpoints and units; do **not** choose an endpoint or midpoint |
| Number + size/length descriptor (e.g. “2 medium”, “1 inch”) | 26 | Retain number and descriptor together; add a size-descriptor field only at import |
| `to taste` | 24 | Legitimate qualitative instruction; exclude from scaling; do not invent a number |
| `unspecified` | 13 | 11 recovered for CHI-004; 2 remain unresolved (BRI-002 curry leaves, JAC-004 ginger) |
| `as needed` | 6 | Legitimate qualitative instruction; frying oil excluded from scaling |
| **Total** | **744** | |

**131 ingredient rows carry a row-level issue.** The issue register contains 211 issues:

| Area | Issues |
|---|---:|
| 1 Missing / qualitative quantity | 83 |
| 2 Quantity range | 49 |
| 3 Yield / time | 31 |
| 4 Portion factors | 6 |
| 5 Identity / source | 42 |
| **Total** | **211** |

| Disposition | Issues |
|---|---:|
| Verified | 27 |
| Proposed | 111 |
| Expert validation required | 37 |
| Unresolved | 3 |
| Not applicable (legitimate qualitative / informational) | 33 |

Of the 211, **189 are tied to active recipes**; 22 are cross-cutting identity/source items or belong to removed records.

---

## 2. Recipes with the most row-level issues

These are review-priority records, not necessarily the worst data: a high count can reflect many ranges or many legitimate “to taste” rows.

| Recipe | Issues | Areas represented |
|---|---:|---|
| PUM-007 | 16 | 1, 2, 5 |
| CHI-004 | 13 | 1 |
| BRI-007 | 11 | 1, 2, 3 |
| BRI-001 | 10 | 1, 2, 3, 5 |
| JAC-007 | 9 | 2, 3 |
| POT-003 | 9 | 1, 2, 3, 5 |
| JAC-003 | 7 | 1, 2 |
| POT-007 | 6 | 1, 3, 5 |
| BRI-005 | 5 | 1, 2, 3 |
| BRI-002 | 5 | 1, 3, 5 |
| CHI-003 | 5 | 1, 2, 3 |
| CHI-007 | 5 | 1, 3, 5 |
| BRI-009 | 5 | 1, 2, 5 |
| BRI-003 | 5 | 1, 3, 5 |
| CHI-001 | 5 | 1, 3, 5 |

The complete per-row evidence is in `RECIPE_DATA_ISSUE_REGISTER.xlsx` (`Issue_Register` and `Ingredient_Row_Accounting`). Nothing in that register is approved.

---

## 3. Named issue evidence (all re-checked live on 2026-12-08)

### 3.1 CHI-004 — 11 quantities recovered; one method-only onion remains

The live Hungry Lankan card supplies every one of the 11 quantities previously marked `unspecified`. The values are recipe facts, not estimates. They are preserved in the separate approved v3 artifact and are **not** merged into the authoritative master.

| Ingredient ID | Ingredient | Master value | Live source wording | Proposed value | Status |
|---|---|---|---|---|---|
| CHI-004-ING-006 | Garlic | unspecified | “6 cloves of garlic” | 6 cloves | Source fact; v3 |
| CHI-004-ING-007 | Ginger | unspecified | “1 thumb size piece of ginger” | 1 thumb-sized piece | Source fact; v3 |
| CHI-004-ING-008 | Cloves | unspecified | “4 cloves” | 4 whole | Source fact; v3 |
| CHI-004-ING-009 | Cardamom | unspecified | “4 cardamom” | 4 pods (unit ambiguous) | Source fact; v3 |
| CHI-004-ING-010 | Black peppercorns | unspecified | “2 tsp black peppercorns” | 2 tsp | Source fact; v3 |
| CHI-004-ING-011 | Cinnamon | unspecified | “1/8 tsp cinnamon powder” | 1/8 tsp | Source fact; v3 |
| CHI-004-ING-012 | Vinegar | unspecified | “2 tsp vinegar” | 2 tsp | Source fact; v3 |
| CHI-004-ING-013 | Sugar | unspecified | “1/2 tsp sugar” | 1/2 tsp | Source fact; v3 |
| CHI-004-ING-015 | Curry leaves | unspecified | “2 sprigs of curry leaves” | 2 sprigs | Source fact; v3 |
| CHI-004-ING-016 | Pandan | unspecified | “1 small Pandan leaf” | 1 small leaf | Source fact; v3 |
| CHI-004-ING-017 | Lemongrass | unspecified | “1 lemongrass” (list); about 4-inch tender part vs 3-inch method | 1 stalk | Source fact; v3 |

**Still unresolved:** the method adds “finely chopped onions” that are absent from the ingredient list. The master has no onion row. Do not add a row or invent an amount without an owner decision (P2-04; the unresolved-quantity disposition is P2-07). Salt remains `to taste`.

**Artifact status:** `Sri_Lankan_Recipes_Master_Final_CHI004_Approved_v3.xlsx` preserves the 11 corrections and removes the unvalidated v2 age formulas. It is a recipe-specific approved artifact, **not** a replacement for, or merge into, the authoritative master (P2-04).

### 3.2 CHI-008 — salt and pepper representation / source edition

| Master row | Master value | Live current card | Earlier SBS edition | Finding |
|---|---|---|---|---|
| CHI-008-ING-003 | Salt and black pepper — `to taste` | “salt and black pepper, to taste” | Salt and ½ tsp black pepper recorded separately | The current edition combines them; the earlier edition separates them. |

The cited URL now redirects to The Cook Up edition. Keep the combined master row until the owner selects the authoritative edition. If the earlier edition is chosen, a recipe expert should document whether a source-supported split (salt `to taste`; ½ tsp pepper) is warranted. Do not split silently.

### 3.3 JAC-004 — salt list-vs-method and method-only ginger

| Item | Master | Live source | Finding | Proposed disposition |
|---|---|---|---|---|
| Salt (ING-015) | `to taste` | List: “salt to your taste”. Method: about ½ tsp with the spices, then about ¼ tsp, roughly ¾ tsp total for one can | The list gives no fixed amount; the method does | Keep `to taste`; record the method’s ~¾ tsp as method evidence, not as a canonical amount |
| Ginger (ING-004) | `unspecified` | Not in the ingredient list; method names ginger with no amount | The master carries a method-only row | Owner decides whether to keep the row; an expert may supply a typical amount marked **expert-supplied**, never source-stated |

The 12-hour slow-cook time is source-stated and is not a quantity issue. See deliverable 4.

### 3.4 POT-007 — oil and curry leaves list-vs-method

| Item | Master (ingredient list) | Live method | Difference | Proposed disposition |
|---|---|---|---|---|
| Coconut oil (ING-002) | 6 tbsp | “oil (4 tablespoons)”, plus “a few tablespoons” later to fry | List 6 tbsp vs method 4 tbsp + extra | Keep 6 tbsp; record both; recipe expert chooses a planning value |
| Curry leaves (ING-003) | 4–5 leaves | “curry leaves (5 to 8 leaves)” | List 4–5 vs method 5–8 | Keep the list range; record method range; expert confirms |

Neither value is changed. The recipe-level total time also differs (source 80 vs master 65); see deliverable 4.

### 3.5 PUM-007 — teaspoon vs tablespoon conflict across the spice rows

The visible ingredient prose and the recipe card on the same page use different units:

| Row | Master / recipe card | Visible ingredient prose | Difference |
|---|---|---|---|
| Basmati rice (ING-002) | 2 tsp | 2 tbsp | 3× |
| Mustard seeds (ING-004) | 1 tsp | 1 tbsp | 3× |
| Coriander seeds (ING-005) | 2 tsp | 2 tbsp | 3× |
| Cumin seeds (ING-006) | 1 tsp | 1 tbsp | 3× |
| Black pepper (ING-009) | 3 tsp | 3 tbsp | 3× |
| Oil (ING-010) | 2 tsp | 2 tbsp | 3× |
| Grated coconut (ING-018) | 2 tsp | 2 tbsp | 3× |
| Curry powder (ING-019) | 2 tsp | 2 tbsp | 3× |
| Chilli powder (ING-020) | 1 tsp | 1 tbsp | 3× |
| Green chilli (ING-016) | 2 tsp | 2 tbsp | 3× |

The master follows the recipe card (tsp). Keep the card values and record the prose values; a recipe expert must decide which statement represents the intended dish. This is a **unit/scale conflict**, not a rounding difference.

### 3.6 DHA-004 — salt and water

| Item | Master | Live source | Finding | Proposed disposition |
|---|---|---|---|---|
| Salt (ING-012) | 1 tsp | Card: “1 teaspoon of Salt” | The card is unambiguous. The prior master issue log records a body-text ½ tsp variant; the current live prose says “season with salt, taste and adjust” rather than a fixed ½ tsp. | Keep 1 tsp; record the prior ½ tsp variant; expert confirms |
| Water (ING-009) | ½–1 cup | Card: ½ cup, “increase to 1 cup if … not enough” | The master range is source-supported as a consistency adjustment | Keep the range; no conflict |

### 3.7 BRI-002 — curry leaves without an amount

The live page lists “Curry leaves” with no quantity. The master row is `unspecified`. This is a genuine source gap, not a transcription loss.

- Keep `unspecified`.
- Exclude from scaling.
- A recipe expert may supply a typical amount, recorded as **expert-supplied**, never as source-stated.
- Status: **Unresolved** (ISS-007).

### 3.8 Other quantity classes

**50 ranges.** All are retained with both endpoints and units. No midpoint was calculated. Seven are main-ingredient ranges (BRI-005 eggplant, BRI-007 brinjal, PUM-001 pumpkin, PUM-007 pumpkin, JAC-003 jackfruit pods, JAC-007 polos, JAC-008 jackfruit). An expert must set any single planning value. PUM-001 is a conversion artefact: the source amount is 1 lb, expressed as 450–500 g by the publisher; it is not a cooking choice.

**26 size/length descriptors.** Values such as “2 medium”, “1 large”, “2 inch piece” are retained. Adding a size-descriptor field at import is proposed but not approved. No size word is converted to a weight.

**24 `to taste` and 6 `as needed`.** These are legitimate cooking instructions (salt, pepper, tempering oil, frying oil). They are not missing data and are not converted to numbers.

---

## 4. The 3 unresolved quantity items

| Issue | Recipe | Item | Why unresolved | Required decision |
|---|---|---|---|---|
| ISS-007 | BRI-002 | Curry leaves | Source gives no amount | Recipe expert supplies a typical amount marked expert-supplied, or the row stays excluded from scaling |
| ISS-066 | JAC-004 | Ginger | Not in the ingredient list; method names it without an amount | Owner decides whether to keep the method-only row; expert may supply an amount |
| ISS-083 | CHI-004 | Onion (no row) | Method uses chopped onion; list omits it | Owner decides whether to add a method-only row; no amount is invented |

These three are the only `Unresolved` items in the register. Every other quantity has a verified, proposed or not-applicable disposition.

---

## 5. Preservation rules applied

- Exact original quantity wording, original unit and source reference are retained.
- No numeric value is invented; no range endpoint or midpoint is selected; no unsupported unit conversion is made.
- `to taste` and `as needed` remain qualitative.
- `unspecified` is kept where the source truly gives no amount.
- Derived per-person fields in the master remain **provisional** and are not used for customer-facing calculations.
- CHI-004 v3 remains separate; the master hash is unchanged.

---

## 6. Decisions required

| ID | Decision | Owner / expert | Affected |
|---|---|---|---|
| P2-04 | Accept or reject CHI-004 v3 as a future master version | Project owner | CHI-004 |
| P2-05 | Choose the authoritative CHI-008 edition and salt/pepper representation | Owner + recipe expert | CHI-008 |
| P2-06 | Keep or remove the JAC-004 method-only ginger row; decide salt recording | Owner + recipe expert | JAC-004 |
| P2-07 | Dispose of the unresolved `unspecified` and grouped qualitative items (BRI-002 curry leaves; DHA-006 grouped garnish; 24 “to taste” / 6 “as needed” are legitimate) | Recipe expert; owner for new rows | BRI-002, DHA-006, qualitative rows |
| P2-06 | JAC-004 salt/ginger and the CHI-004 method-only onion are routed via their own decisions | Owner + recipe expert; CHI-004 onion under P2-04 | JAC-004, CHI-004 |
| P2-08 | Resolve POT-007 oil/curry leaves, PUM-007 tsp/tbsp and DHA-004 salt | Recipe expert + owner | POT-007, PUM-007, DHA-004 |
| P2-09 | Set planning values for 50 ranges and handle 26 size descriptors | Recipe expert; owner for value changes | Multiple |

See `05_DECISION_AND_EXPERT_REVIEW_REGISTER.md`. No quantity change is authorised by this deliverable.
