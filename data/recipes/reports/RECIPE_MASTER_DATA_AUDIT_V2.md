# RasaLanka Master Recipe Workbook: Data Audit V2

**Audit date:** 2026-12-08
**Audit type:** Read-only. No workbook, database, code or Git changes were made. This report is the only file written.
**Workbook audited:** `D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx`

All counts below were calculated directly from this workbook. No figures were carried over from earlier audits.

---

## 1. Audit summary

| Item | Result |
|---|---|
| Worksheets | 6, all visible (no hidden or very hidden sheets) |
| Active recipes (main sheet) | **47** unique Recipe_IDs |
| Ingredient records (main sheet) | **744** rows, 744 unique Ingredient_IDs |
| Six-category breakdown | Brinjal 10 · Dhal 7 · Chicken 7 · Potato 8 · Pumpkin 7 · Jackfruit 8 (6 Polos, 2 Kos) |
| Out-of-scope categories in active data | **0** records |
| Excluded recipes (Removed_Recipes sheet) | **12** (9 Rice, 1 Brinjal, 1 Dhal, 1 Chicken); none re-appear in active data |
| Duplicate recipe or ingredient IDs | 0 |
| Blank cells in main sheet | 0 (but placeholders such as `—`, `N/A`, `To taste` stand in for missing values) |
| Expert-approved quantities | **0 of 744**. Every row says `Pending expert validation` |
| Portion factors | Marked "Research-based, provisional … Not expert-approved" |
| Recipes with estimated times | 8 |
| Recipes with assumed yields | 5 (plus 7 with interpreted yields that are not flagged as estimates) |

**Conclusion:** The recipe identity, text and source-attribution data is structurally clean and could be imported as raw source data. The quantity and portion layer is **not** ready to be treated as validated: no quantity is expert-approved, portion factors are provisional, and 93 ingredient rows have no single numeric per-person value.

---

## 2. Source workbook verification

| Property | Value |
|---|---|
| Absolute path | `D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx` |
| Exists | Yes (confirmed by directory listing before the audit started) |
| File size | 201,658 bytes (196.9 KiB) |
| Last modified | 2026-12-08 11:05:12 UTC (file system mtime 1796727912593 ms) |
| SHA-256 | `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` |
| Internal document properties | Created and modified 2026-12-08 11:00:24–25 UTC, creator `openpyxl` |
| Formula cached values | Present. Spot checks of computed columns matched recalculation (see section 10) |

The workbook was read from the specified path only. For reference, the same SHA-256 was found on a copy uploaded in the chat. A different file with the same name in the cloud project folder (`fyp/dataset/final/`) has a different hash (`07cc17f2…7157181`) and was **not** used.

Note: the last-modified time is shown in UTC because the PC's local time zone was not verified.

---

## 3. Worksheet inventory

| # | Sheet | Visibility | Used range | Data rows | Purpose |
|---|---|---|---|---|---|
| 1 | All_Recipes_ML_Dataset | visible | A1:AK745 | 744 | One row per ingredient per recipe (37 columns) |
| 2 | Main_Ingredient_Review | visible | A1:N48 | 47 | One row per recipe, main ingredient only, with "Serves" formulas |
| 3 | Quality_Audit | visible | A1:I10 | summary | Self-reported totals and estimation policy |
| 4 | Time_Average | visible | A1:F68 | 47 + 16 | Per-recipe times (rows 2–48) and per-dish-group averages (rows 53–68) |
| 5 | Portion_Factors | visible | A1:D12 | 4 factors + notes | Age-group portion factors and their status |
| 6 | Removed_Recipes | visible | A1:F15 | 12 + note | Excluded recipes with reasons |

- No hidden rows or columns, no data validation rules, no conditional formatting.
- Two hidden built-in names exist only for AutoFilter ranges (`_xlnm._FilterDatabase` on sheets 1 and 2). No other defined names.
- Formula columns: main sheet J (Total_Time), AF–AG (dish-group averages), AH–AK (age-group portions, 651 rows each); Main_Ingredient_Review K–N; Time_Average summary B–F. No formula error values (`#N/A`, `#REF!`, etc.) were found.

**Main sheet columns (37):** Recipe_ID, Recipe_Name, Main_Ingredient, Recipe_Type, Cooking_Variation, Region, Recipe_Description, Preparation_Time_Min, Cooking_Time_Min, Total_Time_Min, Source_Yield_People, Cooking_Method_Paragraph, Cooking_Steps_Ordered, Ingredient_ID, Ingredient_Name, Ingredient_Category, Is_Main_Ingredient, Original_Quantity, Original_Unit, Quantity_Per_Person_Calculated, Per_Person_Unit, Approved_Quantity_Per_Person, Approved_Unit, Ingredient_Preparation, Required_or_Optional, Ingredient_Notes, Source_ID, Source_Title, Source_URL, Data_Quality_Status, Dish_Group, Dish_Group_Avg_Prep_Min, Dish_Group_Avg_Cook_Min, Qty_Per_Adult_Portion_13_59, Qty_Per_Elderly_Portion_60plus, Qty_Per_Kid_Portion_5_12, Qty_Per_Small_Kid_Portion_1_4.

---

## 4. Recipe and ingredient statistics

| Metric | Value |
|---|---|
| Ingredient rows | 744 |
| Unique Recipe_IDs | 47 |
| Unique Ingredient_IDs | 744 (no duplicates) |
| Rows with Is_Main_Ingredient = Yes | 47 (exactly one per recipe) |
| Distinct ingredient names | 180 |
| Required / Optional | 718 / 26 |
| Region | `Sri Lankan` on all 744 rows |
| Duplicate recipe names | 0 |
| Duplicate source URLs | 0 (47 distinct sources across 19 domains) |
| Source_ID = Recipe_ID | True for all rows |

**Identifier checks**

- Every Recipe_ID matches `XXX-NNN`; every Ingredient_ID matches `<Recipe_ID>-ING-NNN` and belongs to its recipe.
- Ingredient numbering is sequential from 001 with no gaps in all 47 recipes.
- The ID prefix matches Main_Ingredient for every recipe (BRI, DHA, CHI, POT, PUM, JAC).
- Recipe-level fields (name, type, times, yield, method, source, dish group) are identical on every ingredient row of the same recipe. Only Data_Quality_Status varies between rows, which is expected because it carries ingredient-level notes.
- ID gaps: BRI-011, DHA-008 and CHI-002 are missing from the active sequence. All three are accounted for in Removed_Recipes.

**Missing names:** 0 blank Recipe_Name values, 0 blank Ingredient_Name values.

**Ingredient categories (Ingredient_Category):** Spice 254, Aromatic 136, Herb 76, Liquid 65, Main ingredient 47, Seasoning 47, Fat 43, Acid 26, Vegetable 12, Condiment 9, Sweetener 8, Coconut 8, Animal-derived ingredient 6, Grain 4, Garnish 2, Binder 1.

---

## 5. Six-category breakdown

| Category | Recipes | Recipe IDs | Ingredient rows | Ingredients per recipe (min–max, avg) | Optional rows |
|---|---|---|---|---|---|
| Brinjal | 10 | BRI-001 to BRI-010 | 149 | 10–20, 14.9 | 7 |
| Dhal (Parippu) | 7 | DHA-001 to DHA-007 | 106 | 12–20, 15.1 | 5 |
| Chicken | 7 | CHI-001, CHI-003 to CHI-008 | 134 | 16–23, 19.1 | 2 |
| Potato | 8 | POT-001 to POT-008 | 100 | 9–15, 12.5 | 8 |
| Pumpkin | 7 | PUM-001 to PUM-007 | 117 | 15–23, 16.7 | 0 |
| Jackfruit | 8 | JAC-001 to JAC-008 | 138 | 12–22, 17.2 | 4 |
| **Total** | **47** | | **744** | | **26** |

These match the self-reported figures on the Quality_Audit sheet (47 recipes, 744 rows, and the same per-category recipe and row counts).

**Dhal / Parippu:** all seven use the label `Dhal`. The main ingredient is red lentils in every case (`Red lentils` ×6, `Red split lentils` ×1). Several names use "Parippu" (DHA-001, DHA-003, DHA-004, DHA-006, DHA-007); these are the same category.

**Jackfruit (Polos and Kos):**

| Sub-type | Recipes |
|---|---|
| Polos (young jackfruit), 6 | JAC-001, JAC-002, JAC-004, JAC-005, JAC-006, JAC-007 |
| Kos (mature unripe jackfruit), 2 | JAC-003 Kiri Kos, JAC-008 Kos Mallum |

Three Polos recipes use canned or tinned jackfruit (JAC-002, JAC-004, JAC-005).

**Dish groups (Dish_Group):** Brinjal moju 5, Brinjal curry 4, Brinjal salad/sambol 1; Dhal curry (tempered) 5, Dhal curry (coconut milk) 2; Red chicken curry 3, Black chicken curry 2, Devilled chicken 2; Potato white curry 3, Tempered/devilled potatoes 5; Pumpkin white 5, Pumpkin kalu pol 2; Polos curry 5, Polos slow-cooked 1, Kiri kos 1, Kos mallum 1.

---

## 6. Out-of-scope category findings

- **Active data:** 0 recipes and 0 ingredient rows have a Main_Ingredient outside the six categories. No `Fish` or `Rice` value appears in Main_Ingredient.
- **Rice:** 9 rice recipes (RIC-001 to RIC-009) appear only in Removed_Recipes, with the reason "Rice removed as a main ingredient on the owner's instruction (2026-12-08)". None remain in the active sheet.
- **Rice as an ingredient (kept, in scope):** 4 rows inside six-category recipes use rice as a spice or thickener: CHI-003-ING-008 Raw rice, PUM-003-ING-015 Toasted rice powder, PUM-004-ING-015 Short-grain rice, PUM-007-ING-002 Basmati rice (for curry powder). BRI-010-ING-006 is Rice wine vinegar.
  - Discrepancy: the Removed_Recipes note says rice was kept in **CHI-004**, PUM-002, PUM-003 and PUM-007. The data shows rice in **CHI-003**, PUM-003, **PUM-004** and PUM-007. CHI-004 and PUM-002 contain no rice row. The note needs correcting.
- **Fish as an ingredient (kept, in scope):** 6 rows of `Maldive fish` (BRI-001, BRI-004, DHA-005, POT-004, POT-006, JAC-004), categorised as "Animal-derived ingredient". All 6 are marked Optional. Fish is not a recipe category anywhere.

---

## 7. Quantity and unit analysis

### 7.1 Original_Quantity types (744 rows)

| Type | Rows | Examples |
|---|---|---|
| Numeric (plain number) | 472 | BRI-001-ING-003 Garlic `2` cloves |
| Numeric fraction | 153 | BRI-001-ING-005 Mustard seeds `1/2` tsp |
| Number with size or length text | 26 | BRI-001-ING-001 Brinjal `2 medium` (unit `whole`); BRI-001-ING-013 Pandan `2 inch` (unit `piece`) |
| Range | 50 | BRI-001-ING-004 Green chilli `3-4`; PUM-001-ING-001 Pumpkin `450-500` g |
| To taste | 24 | Salt in most recipes; CHI-008-ING-003 `Salt and black pepper` |
| As needed | 6 | Frying oil (BRI-001, BRI-004, BRI-007, BRI-010, POT-008); DHA-006-ING-013 garnish |
| Unspecified | 13 | BRI-002-ING-009 Curry leaves; CHI-004 ×11; JAC-004-ING-004 Ginger |
| Blank | 0 | |

All quantities are stored as text, including plain numbers. Ranges use a hyphen in Original_Quantity and an en dash in Quantity_Per_Person_Calculated.

**CHI-004 (Chicken Curry with Roasted Coconut)** is the weakest recipe: 12 of its 18 ingredient rows have no amount (11 `unspecified` + salt `to taste`): garlic, ginger, cloves, cardamom, black peppercorns, cinnamon, vinegar, sugar, curry leaves, pandan, lemongrass.

**JAC-004-ING-004 Ginger** has the note "Used in method but not in source ingredient list".

### 7.2 Quantity_Per_Person_Calculated

| Type | Rows |
|---|---|
| Numeric | 651 |
| Range text (e.g. `1.2–1.6`) | 50 |
| `To taste` | 24 |
| `Not quantified in source` | 13 |
| `As needed` | 6 |

Per category:

| Category | Numeric | Range | Non-quantified |
|---|---|---|---|
| Brinjal | 124 | 13 | 12 |
| Dhal | 96 | 6 | 4 |
| Chicken | 119 | 1 | 14 |
| Potato | 88 | 6 | 6 |
| Pumpkin | 106 | 9 | 2 |
| Jackfruit | 118 | 15 | 5 |

**Arithmetic check:** for all 651 numeric rows, recalculating the leading number of Original_Quantity ÷ Source_Yield_People matched the stored value (0 mismatches).

### 7.3 Units

- 38 distinct Original_Unit values. Most common: tsp 219, tbsp 85, cup 71, whole 66, `—` 43, g 39, cloves 27, piece 23, sprig 21, leaves 20, ml 19.
- `—` is used as the unit on all 43 non-quantified rows. There are no blank units, but `—` means "no unit".
- **Singular/plural variants:** sprig/sprigs, clove/cloves, leaf/leaves, piece/pieces, pod/pods.
- **Size words used as units:** small 13, medium 13, large 12, plus `small leaf`, `medium leaf`, `large clove`, `long`, `thin`.
- **Mixed measurement systems:** metric (g, kg, ml, L, cm) and imperial (oz ×3, lb ×2), e.g. JAC-002-ING-001 `20 oz`, CHI-007-ING-001 `3 lb`, PUM-002-ING-001 `1 lb`.
- **Unusual units:** `can` (CHI-007-ING-015 Tomato paste ½ can), `drops` (POT-002-ING-013 Lime juice 3 drops), `lime` (POT-008-ING-011), `bunch` (PUM-007-ING-017 Pandan), `quill`, `pinch`, `inch` (inside quantity text, with unit `piece` or `stick`).
- **Unit inconsistency between columns:** 2 rows where Per_Person_Unit differs from Original_Unit: BRI-001-ING-001 (`2 medium` / `whole` → `medium`) and BRI-002-ING-001 (`1 large` / `whole` → `large`). In 24 other "number + size" rows, the size word stays in the quantity text and the unit is `whole`, `piece` or `stick`.
- **Ingredient naming variants:** `Shallot` / `Shallots`; `Green chilli` / `Green chillies`; `Brinjal` / `Eggplant / brinjal` for the same main ingredient; many chilli forms (20 distinct names containing "chilli").

### 7.4 Approved quantities

- Approved_Quantity_Per_Person = `Pending expert validation` on **744 of 744** rows.
- Approved_Unit = `N/A` on **744 of 744** rows.
- Every Data_Quality_Status contains "Adult-portion validation and expert-approved quantity pending; no expert approval was fabricated."

---

## 8. Portion and cooking-time analysis

### 8.1 Yields (Source_Yield_People)

| Basis | Recipes |
|---|---|
| Stated in source as a single number | 34 |
| Assumed (flagged `ESTIMATED: source does not state a yield`) | 5: BRI-005 (4), DHA-003 (4), CHI-001 (4), POT-005 (4), CHI-007 (6) |
| Interpreted from a range or main/side choice (not flagged as estimated) | 7: BRI-001 2.5 (2–3), BRI-006 3.5 (3–4), BRI-007 4.5 (4–5), JAC-006 7 (6–8), JAC-007 5.5 (5–6), DHA-006 4 ("2 as a main or 4 as a side"), POT-008 3.5 ("2 as a main or 3–4 as a side") |
| Not documented | 1: BRI-003 (yield 4) has no yield statement in its description and no estimate flag |

BRI-010 (Fried Brinjal Salad) has a source yield of 1, so per-person quantities equal the full recipe.

Fractional yields (2.5, 3.5, 4.5, 5.5) are interpreted midpoints, not source values, and directly change every per-person quantity in those recipes.

### 8.2 Portion factors (Portion_Factors sheet)

| Group | Ages | kcal/day | Factor |
|---|---|---|---|
| Adults (incl. teens) | 13–59 | 2420 | 1.00 |
| Elderly | 60+ | 1936 | 0.80 |
| Kids | 5–12 | 1867 | 0.77 |
| Small kids | 1–4 | 1125 | 0.46 |

- Status, as written in the workbook: "Research-based, provisional (FAO/WHO/UNU 2004; ICMR-NIN 2020). Not expert-approved; factors are applied equally to every ingredient, including salt and spices."
- The per-person quantity is treated as one adult portion (source quantity ÷ source yield).
- Age-group portion columns (AH–AK) are filled on 651 rows only. The 93 rows with ranges or non-quantified values carry the text value instead of a calculated portion.
- Recalculated Kid portion = 0.77 × per-person quantity matched on all 651 rows.
- Main_Ingredient_Review "Serves" columns use ROUNDDOWN(yield ÷ factor). Example: BRI-001 (yield 2.5) serves 2 adults, 3 elderly, 3 kids, 5 small kids.
- Main_Ingredient_Review status: 40 `Calculated`, 7 `Calculated (range)`. **None are marked validated or approved.**

**Portion validation conclusion:** no portion-related field is validated. All are calculated or provisional, and the workbook says so.

### 8.3 Cooking times

| Basis | Recipes |
|---|---|
| Prep and cook stated in source | 39 |
| Prep and cook both estimated | 5: BRI-001, BRI-002, BRI-003, BRI-007, DHA-006 |
| Prep only estimated | 1: JAC-007 |
| Cook only estimated | 1: JAC-008 |
| Split from source total (flagged as estimated) | 1: JAC-005 (source total 1 h 15 min → 15 + 60) |

Estimated time recipes per category: Brinjal 4, Dhal 1, Chicken 0, Potato 0, Pumpkin 0, Jackfruit 3 (8 total; matches Quality_Audit).

- Total_Time_Min = Prep + Cook on all 47 recipes (formula).
- Range: total 13 min (POT-008) to 730 min (JAC-004).

**Time issues found:**

| Recipe | Issue |
|---|---|
| JAC-008 Kos Mallum | Description says source total is 25 minutes, but workbook prep 25 + estimated cook 10 = 35. The method also includes boiling seeds for about 15 minutes. **Contradiction.** |
| JAC-004 Slow-Cooked Polos | Cook 720 min (12-hour slow-cook) excludes a further 20–30 min thickening step in the method. Extreme outlier; kept in its own dish group on purpose. |
| POT-003 | Method steps add up to about 34–45 min (boil 15–20, temper 2, combine 2–3, simmer 15–20) against cook 30. Source-stated, but may be understated. |
| CHI-001, CHI-006, CHI-008 | Marination (30 min to overnight; 30 min–2 h; 3 h) is not counted. CHI-008 says so explicitly. No consistent policy is documented. |
| DHA-001 | 20–30 min lentil soaking is not counted (prep 5, cook 10). |
| JAC-008 Time_Basis | Marked `Estimated` in Time_Average although only cook time is estimated, so the Kos mallum group average falls back to all recipes. |
| BRI-003 | Both times estimated; no time is stated in the method. No internal contradiction found in this workbook, but values are unverified. |

### 8.4 Dish-group averages (Time_Average rows 53–68)

The averages use only source-stated times where any exist in the group, otherwise all recipes. 4 groups contain only one recipe (Brinjal salad/sambol, Kiri kos, Polos slow-cooked, Kos mallum), and Dhal curry (coconut milk) has only one source-timed recipe, so these "averages" are a single recipe's value.

---

## 9. Excluded recipe analysis

Removed_Recipes lists 12 recipes:

| Recipe_ID | Name | Category | Reason (summary) |
|---|---|---|---|
| BRI-011 | Brinjal Sambal – Roasted Aubergine Sambol | Brinjal | Not Sri Lankan: source tags it Indian; baingan-bharta-style dip |
| DHA-008 | Paruppu Vada – Lentil Fritters | Dhal | Labelled Sri Lankan Tamil / South Indian; uses toor dal |
| CHI-002 | Sri Lankan Chicken Curry with Tomato and Coconut Milk | Chicken | US blog adaptation, not authentic |
| RIC-001 to RIC-009 | Kiribath ×3, Kaha Bath ×3, Ghee Rice, Biryani ×2 | Rice | Rice removed as a main ingredient on the owner's instruction (2026-12-08) |

- Each has a source title, URL and reason.
- None of the 12 IDs appear in the active sheet.
- Only recipe-level metadata was retained for removed recipes. Their ingredient rows are not in the workbook, so they cannot be restored from this file alone.
- The three authenticity exclusions are judgement calls made during curation; the workbook gives no record of who approved them.

---

## 10. Cross-sheet consistency checks

| Check | Result |
|---|---|
| Quality_Audit totals (47 recipes, 744 rows, per-category counts) vs main sheet | Match |
| Quality_Audit estimated-time (8) and estimated-yield (5) counts | Match (but the 7 interpreted yields are not counted as estimates) |
| Quality_Audit "Blank_Cells_After_Completion = 0" | True, but only because placeholders fill gaps |
| Main_Ingredient_Review: 47 recipes vs main sheet | All 47 present; name, main ingredient, yield, quantity, unit and per-person value match the main-ingredient row exactly |
| Time_Average per-recipe rows vs main sheet | All 47 match on name, prep, cook and dish group |
| Time_Average Time_Basis vs Data_Quality_Status flags | Consistent (8 Estimated, 39 Source) |
| Dish-group averages in main sheet (AF–AG) vs Time_Average summary | Formula-linked; cached values consistent |
| Per-person quantity = source ÷ yield | 651/651 numeric rows match |
| Portion columns = per-person × factor | 651/651 match |
| Removed_Recipes vs active sheet | No overlap |
| Removed_Recipes rice note vs data | **Mismatch** (see section 6) |
| Recipe_Description yield text vs Source_Yield_People | Consistent where stated; BRI-003 has no statement |
| JAC-008 description total time vs workbook times | **Mismatch** (25 vs 35 min) |

---

## 11. Data-quality findings

**High priority**

1. No expert-approved quantity exists (744/744 pending). Portion factors are provisional and applied equally to salt and spices.
2. CHI-004 has 12 of 18 ingredients without amounts.
3. 50 range quantities have no single per-person value or age-group portion.
4. 7 recipes use interpreted yields (midpoints or side-dish choice) without an estimate flag, plus BRI-003 has an undocumented yield. Every per-person value in these 8 recipes depends on that choice.
5. JAC-008 time contradicts its own description.

**Medium priority**

6. 26 quantities mix numbers and size words (`2 medium`, `1 inch`), and 2 rows change the unit between Original_Unit and Per_Person_Unit.
7. Unit vocabulary is not normalised (38 values, plural variants, imperial units, size words as units).
8. 8 recipes have estimated times; marination and soaking time handling is inconsistent.
9. Removed_Recipes rice note lists the wrong recipes.
10. Data_Quality_Status is a semicolon-joined free-text field combining 14 different flags; it is not machine-readable as is.
11. Key fields are formula-driven (Total_Time, dish-group averages, portions, Serves). An import must use the evaluated values or recompute them.

**Low priority**

12. Ingredient name variants (Shallot/Shallots, Green chilli/Green chillies, Brinjal/Eggplant / brinjal).
13. All quantities stored as text, including plain numbers.
14. Placeholders (`—`, `N/A`, `To taste`, `Not quantified in source`) would load as strings rather than NULL.
15. JAC-004 (730 min) is an extreme outlier for time-based features.

---

## 12. PostgreSQL import readiness assessment

**Overall: not ready for a validated import.** It is ready for a raw/staging import if quantities are kept as source text and all derived values are marked provisional.

### Ready data

- 47 recipes: Recipe_ID, Recipe_Name, Main_Ingredient, Recipe_Type, Cooking_Variation, Region, Dish_Group, Recipe_Description, Cooking_Method_Paragraph, Cooking_Steps_Ordered, Source_ID, Source_Title, Source_URL. All present, unique where expected, consistent across rows.
- 744 ingredient rows: Ingredient_ID, Ingredient_Name, Ingredient_Category, Is_Main_Ingredient, Ingredient_Preparation, Required_or_Optional, Ingredient_Notes, and Original_Quantity / Original_Unit **as raw source text**.
- Source-stated times for 39 recipes and source-stated single-number yields for 34 recipes.
- Keys: Recipe_ID and Ingredient_ID are suitable as primary keys; the recipe→ingredient relationship is clean.

### Data requiring clarification

- 50 range quantities: decide how to store (min/max columns, or a chosen value).
- 26 number + size quantities and the 2 unit-changing rows.
- Unit normalisation, including oz/lb conversion and size words.
- 43 non-quantified rows (`to taste` 24, `as needed` 6, `unspecified` 13): store as NULL with a reason code.
- Interpreted yields for 7 recipes and BRI-003's undocumented yield.
- JAC-008 times; POT-003 cook time; policy on marination and soaking.
- Correct the Removed_Recipes rice note.
- How to represent Data_Quality_Status as structured flags.
- Whether formula outputs are imported as values or recomputed in the database.

### Data requiring expert validation

- All 744 Approved_Quantity_Per_Person values (currently pending).
- All 651 numeric and 50 range per-person quantities (calculated, not approved).
- Portion factors (provisional) and their use on salt, spices and oil.
- 8 recipes with estimated times and 5 with assumed yields.
- The 47 main-ingredient rows in Main_Ingredient_Review (status `Calculated` / `Calculated (range)` only).
- CHI-004's 11 unquantified ingredients and JAC-004's unlisted ginger: check against the source; do not invent amounts.

### Data that should remain excluded

- The 12 recipes in Removed_Recipes (9 Rice, 3 authenticity exclusions). None are in active data.
- Rice and Fish as main-ingredient categories. Rice and Maldive fish as ingredients inside the 47 recipes are in scope and should stay.

---

## 13. Outstanding decisions and recommendations

1. **Expert validation:** have the 47 main-ingredient per-person quantities reviewed first, then the remaining ingredients. Keep Approved_* fields empty until then.
2. **Yield policy:** confirm whether range midpoints (2.5, 3.5, 4.5, 5.5, 7) and "side-dish" yields are acceptable, and add estimate flags for them. Document BRI-003's yield source.
3. **Range policy:** choose min/max storage or a single agreed value.
4. **Non-quantified ingredients:** decide whether `to taste` / `as needed` stay non-numeric in the app. Re-check the CHI-004 source before keeping it as an active recipe.
5. **Units:** agree a controlled unit list and conversion rules before import.
6. **Times:** fix JAC-008, review POT-003, and decide whether marination and soaking count toward prep time.
7. **Portion factors:** get expert sign-off, and decide whether factors should apply to seasonings.
8. **Removed_Recipes note:** correct the list of recipes that keep rice (CHI-003, PUM-003, PUM-004, PUM-007).
9. **Import approach:** load raw source text into staging tables first, keep derived values in separate columns marked provisional, and use the evaluated values of formula columns.

---

*Generated by a read-only audit on 2026-12-08. The workbook was not modified.*
