# CHI-004 Approved Change Log

**Date of update:** 2026-12-08
**Recipe:** CHI-004 – Chicken Curry with Roasted Coconut (Kalu Pol), source yield 6
**Approval:** Owner (Daemon) approved all 13 CHI-004 decisions on 2026-12-08. The file `CHI-004_QUANTITY_APPROVAL_REVIEW_checked.xlsx` was **not found** in `D:\Rasa_Lanka`, so the approved decisions table in the owner's instruction message was used as the approval record.
**Source:** https://hungrylankan.com/recipes/chicken-curry-with-roasted-coconut/

## Files

| Item | Value |
|---|---|
| Original master | `D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx` |
| Original SHA-256 (verified before editing; matched the expected value) | `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` |
| Original master after this task | Unchanged (same size 201,658 bytes and modified time) |
| Output workbook | `D:\Rasa_Lanka\data\recipes\Sri_Lankan_Recipes_Master_Final_CHI004_Approved_v1.xlsx` |
| Output SHA-256 | `549c074ccab2dede91aff7cb86cb8e3c00b63b3f5db5aa6afb0d1ad723096db5` |
| Output size | 202,183 bytes |

## Method

The output is a byte-for-byte copy of the original package except for one part, `xl/worksheets/sheet1.xml` (`All_Recipes_ML_Dataset`). Rows were located by `Ingredient_ID`, not by row number. Only the cell values listed below were replaced; cell styles, formulas, cached formula values, filters, frozen panes and all other worksheets are untouched.

## Changes to the 11 recoverable quantities

Per-person values follow the workbook convention: source quantity ÷ source yield (6), rounded to 3 decimals, with Per_Person_Unit equal to Original_Unit. No age-based portion factor was applied.

| # | Ingredient_ID | Ingredient | Old Original_Quantity | Old Original_Unit | New Original_Quantity | New Original_Unit | Old Quantity_Per_Person_Calculated | New per-person value |
|---|---|---|---|---|---|---|---|---|
| 1 | CHI-004-ING-006 | Garlic | unspecified | — | 6 | cloves | Not quantified in source | 1 cloves |
| 2 | CHI-004-ING-007 | Ginger | unspecified | — | 1 | thumb-sized piece | Not quantified in source | 0.167 thumb-sized piece |
| 3 | CHI-004-ING-008 | Cloves | unspecified | — | 4 | cloves | Not quantified in source | 0.667 cloves |
| 4 | CHI-004-ING-009 | Cardamom | unspecified | — | 4 | No separate unit specified | Not quantified in source | 0.667 No separate unit specified |
| 5 | CHI-004-ING-010 | Black peppercorns | unspecified | — | 2 | tsp | Not quantified in source | 0.333 tsp |
| 6 | CHI-004-ING-011 | Cinnamon | unspecified | — | 1/8 | tsp | Not quantified in source | 0.021 tsp |
| 7 | CHI-004-ING-012 | Vinegar | unspecified | — | 2 | tsp | Not quantified in source | 0.333 tsp |
| 8 | CHI-004-ING-013 | Sugar | unspecified | — | 1/2 | tsp | Not quantified in source | 0.083 tsp |
| 9 | CHI-004-ING-015 | Curry leaves | unspecified | — | 2 | sprigs | Not quantified in source | 0.333 sprigs |
| 10 | CHI-004-ING-016 | Pandan | unspecified | — | 1 | small leaf | Not quantified in source | 0.167 small leaf |
| 11 | CHI-004-ING-017 | Lemongrass | unspecified | — | 1 lemongrass | No separate unit specified | Not quantified in source | 0.167 No separate unit specified |

For each of these 11 rows:
- `Per_Person_Unit` changed from `—` to the new unit.
- `Ingredient_Notes` changed from `Source does not quantify` to the source wording plus: "Quantity recovered from the source recipe card (hungrylankan.com) and approved by the owner on 2026-12-08 (CHI-004 quantity approval review)."
- `Data_Quality_Status` changed from "Source quantity is not numeric (to taste / as needed / unspecified); no per-person quantity calculated; …" to "Per-person quantity calculated by dividing the source quantity by the source yield; Quantity recovered from the source recipe card … approved by the owner on 2026-12-08 …; Times as stated in source; Adult-portion validation and expert-approved quantity pending; no expert approval was fabricated."

## Wording qualifications

- **Cardamom (CHI-004-ING-009):** quantity `4`, unit `No separate unit specified`. Note: `Source wording: "4 cardamom"; separate unit not specified.` "Pods" was not asserted. Data_Quality_Status adds "source unit not specified".
- **Lemongrass (CHI-004-ING-017):** quantity `1 lemongrass`, unit `No separate unit specified`. Note records that the ingredient list describes approximately 4 inches of the tender part (lightly crushed), that the method mentions a 3-inch piece, and that this discrepancy is not resolved. Data_Quality_Status records the unresolved size discrepancy. (The 3-inch method wording is recorded as stated in the owner's approval.)
- **Ginger (CHI-004-ING-007):** unit `thumb-sized piece`, as approved.
- **Cinnamon (CHI-004-ING-011):** the note records that the source form is cinnamon powder (a stick can substitute).

## Salt decision (CHI-004-ING-014)

- `Original_Quantity` stays `to taste`; per-person value stays `To taste`.
- Only `Ingredient_Notes` changed, from "No additional note stated in source." to: "Source ingredient list gives salt to taste. The method mentions approximately 1/2 tsp salt for roasting the chilli powder only; this is not the total recipe quantity."

## Onion discrepancy (unresolved)

The source method uses finely chopped onions ("add your chicken, the curry paste, Curry leaves, Pandan leaves, finely chopped onions"), but the source ingredient list does not include onion or give an amount. **No onion row was added and no quantity was invented.** This remains an unresolved source discrepancy.

## Fields not changed

- `Approved_Quantity_Per_Person` (still `Pending expert validation`) and `Approved_Unit` (still `N/A`) on all rows.
- `Source_Yield_People`, prep, cook and total times, descriptions and cooking instructions.
- `Portion_Factors`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Removed_Recipes` sheets.
- All other recipes and all other CHI-004 rows.
- **Age-based portion columns (`Qty_Per_Adult_Portion_13_59`, `Qty_Per_Elderly_Portion_60plus`, `Qty_Per_Kid_Portion_5_12`, `Qty_Per_Small_Kid_Portion_1_4`) for the 11 rows still contain the text "Not quantified in source".** They were left unchanged because the instruction excluded age-based portion factors. This text is now out of date and needs a decision (see "Open item").

**No expert-approved portion values were introduced.**

## Validation results

| Check | Result |
|---|---|
| Original SHA-256 matched expected value before editing | Pass |
| All 11 approved source quantities recorded correctly | Pass (re-opened output and read every CHI-004 row) |
| Salt remains `to taste` | Pass |
| Onion not added | Pass (744 ingredient rows; no onion row in CHI-004) |
| Cardamom and lemongrass notes preserve source ambiguity | Pass |
| No other recipe records changed | Pass: full cell-by-cell comparison of all 6 sheets found 67 changed cells, all in 12 CHI-004 rows (ING-006 to ING-017) |
| Changed cells by column | Original_Quantity 11, Original_Unit 11, Quantity_Per_Person_Calculated 11, Per_Person_Unit 11, Data_Quality_Status 11, Ingredient_Notes 12 |
| All six worksheets present, same order and visibility | Pass |
| Formulas preserved | Pass (5,104 formulas in both files; cached values identical) |
| Formatting preserved | Pass (no cell style changed) |
| Filters and frozen panes preserved | Pass |
| Package structure | Pass (same parts in the same order; only `sheet1.xml` differs) |
| Output re-opened and verified | Pass (openpyxl, with formulas and with cached values) |

## Open item

The four age-based portion columns for the 11 updated rows still read "Not quantified in source". The workbook's convention for numeric rows is a formula (`=T×Portion_Factors!$D$n`). Two options for your decision:
1. Add those formulas to the 11 rows so they match every other numeric row (values stay provisional, not expert-approved).
2. Leave them uncalculated until the portion factors are expert-validated, and change the text to say so.
