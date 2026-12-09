# RasaLanka 2.0 – Recipe Data Quality Resolution Report

**Date:** 2026-12-08
**Status:** Investigation complete. **Proposals only.** No workbook was modified, no record was deleted, merged or renamed, and nothing was approved or imported.
**Authoritative workbook:** `D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx`
SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`, 201,658 bytes, unchanged after this task (same size and modified time).

> **Disposition update (2026-12-09):** The report's proposals were not applied. The owner later approved preservation/structural validation only; the current Phase 2 decision register governs dispositions. In particular, P2-04 keeps CHI-004 v3 separate from the authoritative master. The report's “fixable” language is evidence for review, not authorization.

**Companion files (same folder):**
- `RECIPE_DATA_ISSUE_REGISTER.xlsx`: every issue with original value, proposed value, evidence, confidence, approval need and status (211 rows), plus a 744-row ingredient accounting sheet
- `RECIPE_SOURCE_VERIFICATION.xlsx`: ID, name, category and source comparisons across all available workbooks
- `PORTION_CALCULATION_VALIDATION_REPORT.md`: Task 4 in full

---

## 1. Executive summary

| Area | Issues | Verified | Proposed | Expert validation required | Unresolved | Not applicable |
|---|---:|---:|---:|---:|---:|---:|
| 1 Missing / qualitative quantities | 83 | 1 | 37 | 12 | 3 | 30 |
| 2 Quantity ranges | 49 (+1 in area 1) | 12 | 31 | 6 | 0 | 0 |
| 3 Yields and times | 31 | 2 | 17 | 12 | 0 | 0 |
| 4 Portion factors | 6 | 0 | 0 | 6 | 0 | 0 |
| 5 Identity and source | 42 | 12 | 26 | 1 | 0 | 3 |
| **Total** | **211** | **27** | **111** | **37** | **3** | **33** |

**Most important findings**

1. **CHI-004 is fixable from its source.** The 11 "unspecified" amounts (garlic, ginger, cloves, cardamom, peppercorns, cinnamon, vinegar, sugar, curry leaves, pandan, lemongrass) are all stated on the original Hungry Lankan recipe card. The earlier build lost them through an incomplete page retrieval. Proposed values are in section 3.2.
2. **BRI-003 total time is wrong.** The MAGGI source gives a total of 30 minutes (steps add to 30). The master shows 45 (15 + 30). The original Brinjal category workbook also says 30.
3. **JAC-008 cannot be fully verified.** The source card itself says prep 25 and total 25 with no cook time, but its own method boils for about 15 minutes. Three options are set out for an expert.
4. **JAC-004 (720/730 min) is correct.** The source states cook 12 hrs and total 12 hrs 10 mins. It should be flagged as an unattended slow-cooker recipe, not changed.
5. **BRI-003 yield is source-stated** ("4 portions"). Only its documentation was missing.
6. **All 5 assumed yields are confirmed as genuinely missing in the sources**, and **6 of the 7 interpreted yields were confirmed** as ranges or main/side choices on the source pages. None can be made "verified" without an expert choice.
7. **The portion factors are correctly calculated** from FAO/WHO/UNU 2004 and ICMR-NIN 2020, but applying one energy ratio to every ingredient is not validated. All 6 portion items need an expert.
8. **No active recipe is missing, duplicated or mis-categorised.** All 47 recipes and 744 rows are identical across the current master, `Sri_Lankan_Recipes_All_Ingredients.xlsx` and the cloud `by_ingredient` workbooks. 12 in-scope category-workbook recipes are **not** in the master (9 ID collisions + 3 related variations).
9. **The current master dropped provenance fields** that the previous master had (time basis, source-stated total, yield text and basis, issues log). Most "unverified" values were already documented there.

**Nothing is marked approved.** Every "Proposed" item needs your approval, and every "Expert validation required" item needs a named expert.

---

## 2. Evidence and method

### 2.1 Evidence used (by hierarchy)

| Level | Evidence | Availability |
|---|---|---|
| L1 | Current master workbook (D:) | Read directly; hash verified |
| L2 | Eight category workbooks `C:\Users\User\Documents\FYP\Recipe - 3\*_Recipes_Final_Completed.xlsx` | **Originals not opened.** Read through JSON exports in `D:\Rasa_Lanka\research\datasets\workbook-exports\`. Original hashes are recorded in `research\provenance\originals_sha256_before.txt` |
| L2 | `Sri_Lankan_Recipes_All_Ingredients.xlsx` | Cloud copy; SHA-256 `2343c557…` matches the hash recorded for the C: original |
| L2 | Cloud `fyp/dataset/by_ingredient/*_Recipes_Dataset.xlsx` (7) | Read directly |
| L2/L4 | Previous master `Sri_Lankan_Recipes_Master_Final.xlsx` (384,756 bytes, SHA-256 `07cc17f2…`) incl. Issues_Log, Recipe_Sources, Recipes time/yield basis | JSON exports on D: and cloud copy |
| L3 | Original recipe web pages | **18 of 47 re-checked on 2026-12-08** (listed below). The other 29 rely on the source check recorded in the previous master (accessed 2026-12-07) |
| L4 | `RECIPE_RECONCILIATION_REPORT.md`, `RECIPE_IDENTITY_MAPPING.xlsx`, `RECIPE_WORKBOOK_AUDIT_REPORT.md`, `RECIPE_MASTER_DATA_AUDIT(_V2).md`, `RECIPE_AUDIT_DOCUMENTATION_REVIEW.md` | Read directly |
| L5 | FAO/WHO/UNU 2004; ICMR-NIN 2020; WHO 2012 sodium guideline | Read online |

**Source pages re-checked today:** BRI-002, BRI-003, BRI-005, BRI-006, DHA-003, DHA-006, CHI-001, CHI-004, CHI-007, POT-005, POT-007, POT-008, PUM-001, PUM-007, JAC-004, JAC-006, JAC-007, JAC-008.

**Limitation:** pages were read with an automated fetch that summarises the page (a few came from a stored copy). Values marked "Proposed" from these pages are high-confidence, but you should confirm them against the live page before accepting them.

### 2.2 Lineage finding

The current master is exactly `Sri_Lankan_Recipes_All_Ingredients.xlsx` minus the 12 recipes in `Removed_Recipes`. For the 47 active recipes, every field of every one of the 744 ingredient rows is identical in the current master, All_Ingredients and the cloud by_ingredient workbooks. The only differences are the dish-group average columns, which changed because recipes were removed. The previous master holds the same values, plus provenance fields that the current master does not carry.

---

## 3. Task 1 – Missing and qualitative quantities

### 3.1 Inventory (all 744 rows accounted for)

| Quantity type | Rows | Handling proposed | Status |
|---|---:|---|---|
| Numeric | 625 | No row-level issue (per-person values provisional) | – |
| To taste | 24 | Keep "to taste"; store as `TO_TASTE`, exclude from scaling | Not applicable (24) |
| As needed | 6 | Keep; store as `AS_NEEDED`; frying oil excluded from scaling | Not applicable (6) |
| Unspecified | 13 | CHI-004 ×11 → source values; BRI-002 curry leaves and JAC-004 ginger stay unresolved | Proposed (11), Unresolved (2) |
| Number + size/length text (e.g. `2 medium`, `1 inch`) | 26 | Keep text; add a size-descriptor field at import | Proposed (26) |
| Range | 50 | See Task 2 | – |
| **Total** | **744** | | |

Additional quantity issues found: POT-007 oil (6 tbsp list vs 4 tbsp method), POT-007 curry leaves (4–5 list vs 5–8 method), PUM-007 tbsp/tsp conflict (10 rows), DHA-004 salt (1 tsp card vs ½ tsp body), CHI-004 onion used in method but missing from the ingredient list.

### 3.2 CHI-004 – proposed corrections (source: hungrylankan.com, re-checked 2026-12-08)

| Ingredient ID | Ingredient | Original | Proposed | Source wording |
|---|---|---|---|---|
| CHI-004-ING-006 | Garlic | unspecified | 6 cloves | "6 garlic cloves" |
| CHI-004-ING-007 | Ginger | unspecified | 1 piece (thumb-sized) | "1 thumb-sized piece of ginger" |
| CHI-004-ING-008 | Cloves | unspecified | 4 whole | "4 cloves" |
| CHI-004-ING-009 | Cardamom | unspecified | 4 pods | "4 cardamom pods" |
| CHI-004-ING-010 | Black peppercorns | unspecified | 2 tsp | "2 tsp black peppercorns" |
| CHI-004-ING-011 | Cinnamon | unspecified | 1/8 tsp (powder) | "1/8 tsp cinnamon powder (a cinnamon stick can substitute)" |
| CHI-004-ING-012 | Vinegar | unspecified | 2 tsp | "2 tsp vinegar" |
| CHI-004-ING-013 | Sugar | unspecified | 1/2 tsp | "1/2 tsp sugar" |
| CHI-004-ING-015 | Curry leaves | unspecified | 2 sprigs | "2 sprigs curry leaves" |
| CHI-004-ING-016 | Pandan | unspecified | 1 small leaf | "1 small pandan leaf, broken into pieces" |
| CHI-004-ING-017 | Lemongrass | unspecified | 1 stalk | "1 lemongrass stalk, lightly crushed (about 4 inches of the tender part)" |

Confidence: High. Expert approval: not needed (source fact). Owner approval: needed. Status: **Proposed**. The source yield (6), prep 10, cook 1 hr and total 1 hr 10 also match the master. Salt stays "to taste". The source method uses chopped onion that is not in its ingredient list; this is logged as **Unresolved**.

### 3.3 Items that cannot be verified

| Recipe | Ingredient | Original | Evidence | Recommended action | Status |
|---|---|---|---|---|---|
| BRI-002 | Curry leaves | unspecified | Source lists "Curry leaves" with no amount (re-checked) | Expert supplies a typical amount, recorded as expert-supplied | Unresolved |
| JAC-004 | Ginger | unspecified | Not in the source ingredient list; method mentions ginger without an amount (re-checked) | Owner decides whether to keep a method-only row; expert may supply an amount | Unresolved |
| CHI-004 | Onion (no row) | – | Source method uses chopped onion; ingredient list omits it | Owner decides whether to add a method-only row | Unresolved |
| POT-007 | Coconut oil | 6 tbsp | List "6 tablespoons"; method "4 tablespoons" plus "a few tablespoons" | Expert chooses planning value; keep both in notes | Expert validation required |
| PUM-007 | 10 spice/curry rows | tsp | Source ingredient list gives tbsp, recipe card gives tsp | Expert chooses; a 3× difference | Expert validation required |
| DHA-004 | Salt | 1 tsp | Previous master ISS-011: card 1 tsp, body ½ tsp | Expert confirms | Expert validation required |

"To taste" and "as needed" rows are **not** converted to numbers. Salt to taste, pepper to taste and frying oil are genuine cooking instructions and are kept.

---

## 4. Task 2 – Quantity ranges

All 50 ranges were reviewed (49 in area 2; POT-007 curry leaves is in area 1 because of its list/method conflict). **No midpoint was calculated.**

| Classification | Rows | Recommendation | Status |
|---|---:|---|---|
| Main-ingredient ranges | 7 | Retain range (min/max); expert sets a single planning value for portion and shopping calculations | Expert validation required (6); Proposed (PUM-001) |
| Frying-oil ranges (BRI-008, BRI-009) | 2 | Retain; exclude from per-person scaling | Proposed |
| Minor ingredients (chillies, curry leaves, cloves, garlic, oil for tempering, vinegar, sugar, salt, water) | 41 | Retain range as genuine cooking variation; store min/max | Verified (12, source re-checked); Proposed (29, prior source check only) |

**Main-ingredient ranges:**

| Recipe | Ingredient | Range | Source evidence | Note |
|---|---|---|---|---|
| BRI-005 | Eggplant | 4–6 small | Re-checked: "4-6 small eggplants" | Genuine variation |
| BRI-007 | Brinjal | 1–2 large | Previous source check | A 2× spread; affects every portion |
| PUM-001 | Pumpkin | 450–500 g | Re-checked: "1 pound pumpkin 450 to 500g" | **Conversion artefact**, not a cooking choice: the source amount is 1 lb (≈454 g) |
| PUM-007 | Pumpkin | 150–200 g | Re-checked: "150-200 gms" | Low for 4 servings (37.5–50 g each); expert should check realism |
| JAC-003 | Jackfruit pods | 20–25 pods | Previous source check | |
| JAC-007 | Polos | 500–600 g | Re-checked: "500-600 g polos" | Yield is also a range (5–6) |
| JAC-008 | Jackfruit | 200–300 g | Re-checked: "200g to 300g jackfruit" | |

Other notes: BRI-001 "oil for tempering 2–3 tbsp" comes from the source method text, not its ingredient list (previous master ISS-014). DHA-004 "water ½–1 cup" is a consistency adjustment.

---

## 5. Task 3 – Yields and cooking times

### 5.1 Yields

| Recipe | Current | Source evidence | Proposed | Status |
|---|---|---|---|---|
| BRI-003 | 4 (basis undocumented) | Re-checked: "4 portions" | Keep 4; add basis "Source-stated" | **Verified** |
| BRI-005 | 4 (assumed) | Re-checked: no yield stated | Keep as assumed, flagged | Expert validation required |
| DHA-003 | 4 (assumed) | Re-checked: no yield stated | Keep as assumed, flagged | Expert validation required |
| CHI-001 | 4 (assumed) | Re-checked: "Servings" label with no number; 680 g chicken → 170 g/person | Keep as assumed, flagged | Expert validation required |
| CHI-007 | 6 (assumed) | Re-checked: no yield; 3 lb chicken → ≈227 g/person (≈170 g at 8 servings) | Keep as assumed; expert should compare with CHI-001 | Expert validation required |
| POT-005 | 4 (assumed) | Re-checked: card lists "Side Dish", no servings | Keep as assumed, flagged | Expert validation required |
| BRI-001 | 2.5 | Previous check: "2–3 servings" | Keep; add yield text, min/max and basis "Range midpoint" | Proposed |
| BRI-006 | 3.5 | Re-checked: "Servings 3 -4" | As above | Proposed |
| BRI-007 | 4.5 | Previous check: "4–5 servings" | As above | Proposed |
| JAC-006 | 7 | Re-checked: "serves 6-8 people" | As above | Proposed |
| JAC-007 | 5.5 | Re-checked: "Serves 5-6" | As above | Proposed |
| DHA-006 | 4 | Re-checked: "Serves 2 or 4 as a side" | Keep; basis "Side-dish value chosen" | Proposed |
| POT-008 | 3.5 | Re-checked: "Serves: 2" and "Serves 3-4 as a side" | Keep; basis "Side-dish range midpoint" | Proposed |
| CHI-003 | 4 | Previous master: 4 on card, 5 in nutrition panel | Keep 4; note both | Proposed |

The 7 interpreted yields are **not flagged** in the current master. The previous master flagged them in a `Yield_Basis` column. Restoring that flag is the main fix.

### 5.2 Times

| Recipe | Current (prep / cook / total) | Source evidence | Proposed | Status |
|---|---|---|---|---|
| **BRI-003** | 15 / 30 / **45** (all estimated) | Re-checked: total 30 only; steps 5+5+5+5+4+4+2 = 30. Category workbook total also 30 | **Total 30.** Prep/cook unknown, or an estimated split adding to 30 | Proposed |
| **JAC-008** | 25 / 10 (est.) / 35 | Re-checked: card prep 25, total 25, no cook; method boils ~15 min then 1–3 min | Options: (a) card 25/–/25; (b) keep 35 flagged "exceeds source total"; (c) method-based cook ≈16–18, total ≈41–43 | Expert validation required |
| **JAC-004** | 10 / 720 / 730 | Re-checked: prep 10 mins, cook 12 hrs, total 12 hrs 10 mins | No value change; flag as slow-cooker/unattended; exclude from averages or add hands-on time | **Verified** |
| BRI-001, BRI-002, BRI-007 | 15 / 25 / 40 (estimated) | No times in source (BRI-002 re-checked) | Keep, flagged estimated | Expert validation required |
| DHA-006 | 10 / 30 / 40 | Re-checked: "Total time: 40 mins" only | Total verified; split stays estimated | Expert validation required |
| JAC-005 | 15 / 60 / 75 | Previous check: total 1 h 15 min only | Total documented; split estimated | Expert validation required |
| JAC-007 | 20 (est.) / 60 / 80 | Re-checked: no times; method 30 + 30 min | Relabel cook as "Derived from method"; prep stays estimated | Expert validation required |
| CHI-007 | 45 / 30 / 75 | Re-checked: prep 45, total 75; method cooks 20–30 min | Relabel cook basis "Derived (75 − 45)" | Proposed |
| BRI-005, CHI-001, POT-007, DHA-001, POT-003, CHI-008, CHI-006 | Totals exclude marinate/rest/soak/"additional" time | Re-checked for BRI-005 (10 min marinate, total 45), CHI-001 (rest 30, total 85), POT-007 (additional 15, total 80) | Add `Passive_Time_Min` and `Source_Stated_Total_Min`; one time policy for all recipes | Proposed |

No time or yield value was changed.

---

## 6. Task 4 – Portion factors (summary)

Full report: `PORTION_CALCULATION_VALIDATION_REPORT.md`.

- **0.46 and 0.77 are reproduced exactly** from FAO/WHO/UNU 2004 child tables (1,122 and 1,867 kcal), and **1.00 = 2,420 kcal** is reproduced from ICMR-NIN 2020 (moderate man and woman).
- **0.80 for 60+** is a single FAO example ratio (2,450/3,050). It would be 0.83 against men aged 30–59. ICMR-NIN 2020 has no 60+ group.
- Mixing FAO child values with an ICMR adult reference is inconsistent, but the effect is small (ICMR-only values give ≈0.47 and ≈0.74).
- Treating teenagers as adults under-estimates boys aged 13–18 by about 15–35%.
- WHO's sodium guideline supports scaling salt by energy for children. **No evidence supports scaling whole spices, leaves, chilli heat or frying oil the same way.**
- **Expert validation is required for all 6 items.** A 6-step validation framework with test cases is set out in the portion report.

---

## 7. Task 5 – Recipe identity and source verification (summary)

Full mapping: `RECIPE_SOURCE_VERIFICATION.xlsx`.

| Check | Result |
|---|---|
| Active recipes missing from earlier consolidated workbooks | 0 |
| Duplicate recipes inside the current master | 0 (IDs, names, URLs all unique) |
| Category inconsistencies in the current master | 0 |
| Recipe IDs or names changed between All_Ingredients, by_ingredient, previous master and current master | 0 |
| Category-workbook records that duplicate active recipes | 5 (BRI-001, BRI-002, BRI-003 exact; category POT-003 → master POT-004 and category POT-004 → master POT-006 under shifted IDs) |
| Category records with the same ID as a different master recipe | 9 (CHI-001, CHI-002, JAC-001, JAC-002, POT-001, POT-002, POT-005, PUM-001, PUM-002) |
| Category records that are related but distinct recipes | 3 (PAR-001, PAR-002, POL-001) |
| Category records out of scope | 3 (Fish) |
| In-scope recipes in category workbooks but not in the master | **12** (9 collisions + 3 related) |
| Excluded recipes | 12 (9 Rice, BRI-011, DHA-008, CHI-002); none active |
| Documentation error | `Removed_Recipes` note names CHI-004 and PUM-002 as containing rice; the data shows CHI-003, PUM-003, PUM-004, PUM-007 |
| Source URL form | 8 recipes use WordPress `?p=` short links |
| Recipe names differing from source titles | 33 (curated descriptive names; source titles are preserved) |

**Historical conflicts to note:**
- The ID `CHI-002` was used for two different recipes: the GypsyPlate curry (removed for authenticity) and a category-workbook recipe from mutfaq.co. The second also needs an authenticity check before it is considered.
- The earlier "74-recipe canonical list" assumed Rice and Fish were in scope. Under the six-category scope it becomes **47 active + up to 12 candidates = 59**.
- Category `JAC-001` (Kiri Kos Maluwa) and `JAC-002` (Kos Ata Kalu Pol Maluwa) are Kos dishes. If added, the Kos sub-type would grow from 2 to 4 recipes.

Recommendations: retain all 47 master records; link the 5 duplicate category records without merging content; keep IDs unchanged; decide separately whether to add any of the 12 candidates (with new IDs, as the identity mapping proposed); keep Fish and Rice excluded.

---

## 8. Proposed corrections requiring your approval

These are the highest-impact items. The register lists every item.

| # | Recipe | Field | Original | Proposed | Evidence | Confidence | Expert? | Status |
|---|---|---|---|---|---|---|---|---|
| 1 | CHI-004 | 11 ingredient quantities | unspecified | Source values (section 3.2) | Source page, re-checked | High | No | Proposed |
| 2 | BRI-003 | Total_Time_Min | 45 | 30 | Source total; category workbook | High | Yes (split) | Proposed |
| 3 | BRI-003 | Yield basis | none | Source-stated, "4 portions" | Source page | High | No | Verified |
| 4 | 7 recipes | Yield basis flag | not flagged | Interpreted (midpoint / side value) + source yield text | Source pages / previous master | High | Yes | Proposed |
| 5 | 7 recipes | Passive time fields | not recorded | Add passive time + source total | Source pages / previous master | High | No | Proposed |
| 6 | CHI-007, JAC-007 | Cook time basis label | "Times as stated in source" | Derived | Source pages | High | No/Yes | Proposed |
| 7 | PUM-001 | Pumpkin range | 450–500 g | Record as 1 lb with metric range; choose planning value | Source page | High | Yes | Proposed |
| 8 | Removed_Recipes | Rice note | CHI-004, PUM-002 … | CHI-003, PUM-003, PUM-004, PUM-007 | Master data | High | No | Proposed |
| 9 | 26 rows | Quantity text with size words | e.g. "2 medium" | Split number and size descriptor at import | Master data | High | No | Proposed |
| 10 | 50 rows | Ranges | text range | Store min/max; no midpoint | Source pages / previous master | High–Medium | Main ingredients only | Proposed / Verified |

---

## 9. Decisions requiring expert validation

1. Planning values for the 6 main-ingredient ranges (BRI-005, BRI-007, PUM-007, JAC-003, JAC-007, JAC-008).
2. The 5 assumed yields (BRI-005, DHA-003, CHI-001, CHI-007, POT-005), ideally using a consistent main-ingredient amount per person.
3. Estimated times: BRI-001, BRI-002, BRI-007 (no source times); prep/cook splits for BRI-003, DHA-006, JAC-005; prep for JAC-007.
4. JAC-008 time option.
5. POT-007 oil, PUM-007 tsp/tbsp, DHA-004 salt.
6. Typical amounts (if wanted) for BRI-002 curry leaves and JAC-004 ginger.
7. All 6 portion-factor items, including ingredient-type scaling rules.
8. Authenticity of CHI-007 (PBS Food) and, if considered, the mutfaq.co chicken curry.

## 10. Decisions requiring your approval (owner)

1. Accept the CHI-004 source quantities after checking the page.
2. Correct BRI-003 total time to 30.
3. Adopt one time policy (passive time recorded separately).
4. Restore yield and time basis fields (they exist in the previous master) in the next approved workbook version.
5. Whether side-dish yields are the right basis for RasaLanka (rice-and-curry meals).
6. Whether to keep method-only ingredients (JAC-004 ginger, CHI-004 onion).
7. Whether to add any of the 12 in-scope category recipes as new records.
8. Whether JAC-004 (12-hour slow cook) is offered by default.
9. Correction of the `Removed_Recipes` rice note.
10. Display rule for age-based quantities until the factors are validated.

---

## 11. Final review checklist

| Check | Result |
|---|---|
| All 47 active recipes considered | Yes: `Summary_By_Recipe` sheet lists all 47 |
| All 744 ingredient records accounted for | Yes: `Ingredient_Row_Accounting` classifies all 744 (625 numeric, 50 range, 26 number + size, 24 to taste, 13 unspecified, 6 as needed); 131 rows carry a row-level issue |
| All five issue categories investigated | Yes: sections 3–7 |
| No original workbook modified | Yes: master SHA-256 and modified time unchanged; category originals on C: were not opened; only new report files were written |
| Every proposed correction has evidence or is marked unverified | Yes: each register row has an Evidence and Evidence_Level column; items without evidence are "Unresolved" or "Expert validation required" |
| Approval and expert decisions identified | Yes: sections 9–10 and the `Approval_Decisions` sheet (151 rows) |
| Fabricated sources, approvals or findings | None. No value is marked approved |
