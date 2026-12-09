# CHI-004 Approved Change Log – v3

**Date:** 2026-12-08
**Purpose:** Finalise the approved CHI-004 source-quantity corrections while removing unvalidated age-based portion formulas introduced in v2.

## Decision applied

The 44 age-based formulas added in v2 were removed from the 11 quantity-corrected CHI-004 ingredient records. Those cells were restored to their original text value, `Not quantified in source`.

Reason: the age-based portion factors and their application to individual ingredients have not received expert validation. Keeping these formulas would imply a degree of serving-level precision that has not yet been established.

## Files and integrity

| Item | SHA-256 |
|---|---|
| Original authoritative master | `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` |
| v2 input | `adfbad761a45ab3b6abec0c71fedf0f7af5ea58d65c2c501cf6a80294a93e19f` |
| v3 output | `549c074ccab2dede91aff7cb86cb8e3c00b63b3f5db5aa6afb0d1ad723096db5` |

The original master was not modified. The v3 file has the same SHA-256 as the previously documented v1 output, meaning v3 restores the workbook to the validated state before the v2-only formula addition.

## Exact scope of v2 → v3 changes

Only 44 cells changed, all in `All_Recipes_ML_Dataset`:

- Rows 303–310 and 312–314.
- Columns AH:AK:
  - `Qty_Per_Adult_Portion_13_59`
  - `Qty_Per_Elderly_Portion_60plus`
  - `Qty_Per_Kid_Portion_5_12`
  - `Qty_Per_Small_Kid_Portion_1_4`

All 44 cells now contain `Not quantified in source`.

No other cells changed between v2 and v3.

## Preserved decisions

- All 11 owner-approved source quantities remain in place.
- Cardamom remains quantity `4` with no asserted unit; source wording ambiguity is retained.
- Lemongrass remains `1 lemongrass`; the source's approximately 4-inch ingredient-list description and 3-inch method discrepancy remain documented.
- Salt remains `to taste`.
- Onion has not been added as an ingredient row; its omission from the ingredient list remains an unresolved source discrepancy.
- `Approved_Quantity_Per_Person` and `Approved_Unit` remain pending expert validation.
- The `Portion_Factors` worksheet and its provisional factors were not changed.
- Recipe yields, cooking times, preparation times, descriptions, instructions, and all other recipes were not changed.

## Validation

| Check | Result |
|---|---|
| v2 → v3 logical cell comparison | Pass: exactly 44 changed cells |
| All 44 target cells restored to `Not quantified in source` | Pass |
| Formula count | Reduced from 5,148 to 5,104 |
| v3 vs original master | 67 changed cells, all within CHI-004 rows for the previously approved source-quantity corrections and their notes/calculated-per-person fields |
| Original master hash | Matches expected hash |
| Six worksheets | Preserved |
| Other recipe records | Unchanged |
| Expert-approved portion values introduced | None |

## Status

**CHI-004 source-quantity corrections are preserved in v3.** Age-based serving calculations remain unpopulated for these 11 rows pending expert validation.

This file is a controlled working version. Do not overwrite the original authoritative master until the project owner has reviewed and accepted v3 as the new master.
