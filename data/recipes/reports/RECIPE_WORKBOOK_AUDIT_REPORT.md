# RasaLanka 2.0 — Recipe Workbook Audit Report

**Status:** Read-only audit completed; no workbook was modified and no data was imported.
**Audit date:** 2026-12-08
**Method:** Inspected workbook package/XML content and cached spreadsheet values. No packages were installed. Source URLs were not independently checked online, and formulas were not recalculated in Excel during this audit.

> **Historical snapshot:** This report covers the earlier set of ten workbooks and the 59-recipe normalized master. Its source inventory and taxonomy statements are not current. The controlled Phase 2 source is the 47-recipe/744-row source-copy workbook; see `PHASE_2_FINAL_COMPLETION_REPORT.md`, `FINAL_RECIPE_DATA_VALIDATION_REPORT.md`, and `PHASE_2_DECISION_REGISTER.md`. The approved customer taxonomy is Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. No content is approved for release or import.

## Executive summary

Ten workbooks were found and inspected: eight category-specific workbooks, one normalized master workbook, and one flattened all-ingredients workbook. They contain 44 worksheets in total.

The workbooks are **not ready for import**:

1. The eight category workbooks contain 20 unique recipe IDs and 337 ingredient rows. The two consolidated workbooks agree with each other at 59 recipe IDs and 889 ingredient rows, but those two data sets do not reconcile.
2. The master workbook has a seven-category taxonomy (Brinjal, Dhal, Chicken, Potato, Rice, Pumpkin, Jackfruit including Polos) and excludes Fish. The earlier product baseline had six categories. The owner resolved the public taxonomy on 2026-12-08: Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, Fish; Dhal maps to Parippu and Fish remains distinct.
3. Of the 20 category-workbook recipe IDs, 14 occur in the master; 11 of those 14 have different recipe-title text. Six category-workbook IDs are not in the master: three Fish, two Parippu, and one Polos. No source-to-master mapping should be inferred from IDs, titles, or category names alone.
4. The master workbook documents unresolved source, time, yield, quantity, unit, instruction, and expert-validation issues. Its provisional age-based portion calculations are not suitable for customer serving scaling.

No recipe content has been imported, approved, or rewritten as part of this audit.

## Workbook inventory

The category-specific files are in `C:\Users\User\Documents\FYP\Recipe - 3`; `Sri_Lankan_Recipes_Master_Final.xlsx` is in that folder, and the flattened workbook is `C:\Users\User\Documents\FYP\Sri_Lankan_Recipes_All_Ingredients.xlsx`. Ingredient-name counts below are distinct raw labels within each workbook, before cross-workbook normalization.

| Actual workbook filename | Worksheets | Unique recipes | Recipe-ingredient rows | Distinct ingredient labels |
|---|---:|---:|---:|---:|
| `Brinjal_Recipes_Final_Completed.xlsx` | 3 | 3 | 54 | 32 |
| `Chicken_Recipes_Final_Completed.xlsx` | 3 | 2 | 40 | 36 |
| `Fish_Recipes_Final_Completed.xlsx` | 3 | 3 | 47 | 32 |
| `Jackfruit_Recipes_Final_Completed.xlsx` | 3 | 2 | 46 | 41 |
| `Parippu_Recipes_Final_Completed.xlsx` | 3 | 2 | 33 | 26 |
| `Polos_Recipes_Final_Completed.xlsx` | 3 | 1 | 15 | 15 |
| `Potato_Recipes_Final_Completed.xlsx` | 4 | 5 | 66 | 41 |
| `Pumpkin_Recipes_Final_Completed.xlsx` | 3 | 2 | 36 | 25 |
| `Sri_Lankan_Recipes_Master_Final.xlsx` | 14 | 59 | 889 | 125 canonical ingredients |
| `Sri_Lankan_Recipes_All_Ingredients.xlsx` | 5 | 59 | 889 flattened rows | 216 distinct raw labels |

The original brief listed seven category workbooks. The actual Chicken, Jackfruit, and Parippu filenames do not have the `(1)` suffixes shown in that list. A Fish workbook is an additional input, not one of those seven. Both consolidated workbooks are additional inputs.

## Worksheet and schema review

Each category workbook has a `*_ML_Dataset` sheet with the same 30-column layout, a `Main_Ingredient_Review` sheet, and a `Quality_Audit` sheet. The Potato workbook also includes `Data_Review`. The main data is one row per recipe ingredient, with recipe-level fields repeated across those rows.

Exact worksheet names:

| Workbook | Worksheet names |
|---|---|
| Brinjal | `Brinjal_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| Chicken | `Chicken_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| Fish | `Fish_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| Jackfruit | `Jackfruit_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| Parippu | `Parippu_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| Polos | `Polos_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| Potato | `Potato_ML_Dataset`, `Data_Review`, `Main_Ingredient_Review`, `Quality_Audit` |
| Pumpkin | `Pumpkin_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit` |
| `Sri_Lankan_Recipes_Master_Final.xlsx` | `README`, `Recipes`, `Recipe_Ingredients`, `Ingredients`, `Recipe_Instructions`, `Recipe_Sources`, `Categories`, `Time_Summary`, `Portion_Factors`, `Age_Portion_Provisional`, `Issues_Log`, `Quality_Audit`, `Lookup_Values`, `Data_Dictionary` |
| `Sri_Lankan_Recipes_All_Ingredients.xlsx` | `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors` |

The master workbook is normalized into `Recipes`, `Recipe_Ingredients`, `Ingredients`, `Recipe_Instructions`, `Recipe_Sources`, `Categories`, time and portion worksheets, `Issues_Log`, `Quality_Audit`, `Lookup_Values`, and `Data_Dictionary`. It contains:

- 59 recipe records, 889 recipe-ingredient records, 125 canonical ingredients, 388 instruction records, and 59 source records.
- Explicit source quantity text, quantity type/range fields, source yield text/basis, validation status, and recipe/ingredient identity fields.
- Seven main categories as described above; the workbook says this structure was applied with Fish excluded. The owner-approved product taxonomy is now eight categories, with source Dhal mapped to Parippu and Fish added as a distinct category.

The flattened workbook contains 889 ingredient rows and 37 columns, with recipe, source, calculated quantity, dish-group, time-average, and age-portion fields. It is not a normalized replacement for the master workbook.

## Cross-workbook identity and taxonomy reconciliation

| Comparison | Result |
|---|---|
| Master vs. All Ingredients | Same 59 recipe IDs and same recipe-title text for all 59. |
| Eight category workbooks combined | 20 distinct IDs and 20 distinct normalized titles; no repeated IDs or titles within that collection. |
| Category IDs also in master | 14. |
| Category IDs absent from master | 6: three Fish IDs, two Parippu IDs, and one Polos ID. |
| Master IDs absent from category workbooks | 45. |
| Shared IDs with different title text | 11 of 14. Examples include `JAC-001`, `JAC-002`, both Chicken IDs, four of five Potato IDs, and both Pumpkin IDs. |

The 11 shared-ID title differences are:

| Recipe ID | Category workbook title | Master workbook title |
|---|---|---|
| `POT-005` | Potato Tempered (Pulse Recipe) | Deviled Potatoes – Sri Lankan Potato Fry |
| `PUM-002` | Wattakka Kalu Pol Maluwa | Sri Lankan Pumpkin Curry with Mustard Coconut Milk |
| `JAC-002` | Kos Ata Kalu Pol Maluwa – Jackfruit Seed Curry | Polos Curry (Sri Lankan Jackfruit Coconut Curry) |
| `JAC-001` | Kiri Kos Maluwa – Mature Jackfruit Curry | Sri Lankan Jackfruit Curry – Polos Curry |
| `PUM-001` | Wattakka Maluwa – Coconut Milk and Roasted Coconut Paste | Sri Lankan Pumpkin Curry with Coconut Milk |
| `CHI-001` | Sri Lankan Kukul Mas Curry – Embassy Recipe | Sri Lankan Chicken Curry (Roasted Curry Powder) |
| `POT-001` | Ala Kiri Hodi (Creamy Coconut-Milk Potato Curry) | Creamy Sri Lankan Potato Curry (Ala Curry) |
| `POT-004` | Devilled Potatoes (Ala Thel Dala – SBS Version) | Sri Lankan Potato Fry (Ala Thel Dala) |
| `POT-003` | Ala Thel Dala (Sri Lankan Potato Fry) | Sri Lankan Potato Curry with Coconut Milk (Ala Kiri Hodi, Tempered) |
| `POT-002` | Ala Hodi (Everyday Potato Curry) | Sri Lankan Creamy Potato Curry (Ala Kiri Hodi) |
| `CHI-002` | Kukul Mas Curry – Roasted Spice Version | Sri Lankan Chicken Curry with Tomato and Coconut Milk |

The category files use `PAR-*` for Parippu and `POL-*` for Polos; the master uses `DHA-*` for Dhal and `JAC-*` plus a jackfruit-type field. This is not a documented one-to-one mapping. In particular, do not assume that Dhal means Parippu, that a Polos record is the same recipe as a master Jackfruit record, or that a shared ID with a changed title is the same recipe. Compare source references, ingredient lists, quantities, and instructions and obtain owner approval before any mapping.

The taxonomy conflict and owner decision are:

- **Earlier product baseline:** Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin.
- **Master workbook:** Brinjal, Dhal, Chicken, Potato, Rice, Pumpkin, Jackfruit (Polos included); Fish excluded.
- **Approved product taxonomy (owner confirmation, 2026-12-08):** Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, Fish. Dhal source records map to the Parippu customer category. Fish is a distinct category and is not merged.

The public category list is resolved. Recipe-level source mapping is not: category workbooks still use different IDs/titles, the master excludes Fish, and Dhal/Parippu recipe identity equivalence has not been established. Do not merge recipe records or infer identity from the category mapping.

## Quantities, servings, and calculations

- In the category workbooks, `Original_Quantity` and `Original_Unit` are text. Across 337 rows, `Quantity_Per_Person_Calculated` is numeric in 178 rows and text in 159 rows; free-text entries include values that cannot be scaled as ordinary numeric amounts.
- `Approved_Quantity_Per_Person` is populated with a text marker, not expert-approved quantities. The Potato `Data_Review` explicitly records 66 rows still requiring expert-approved quantity and unit values. Its “4 servings” value for `POT-005` conflicts with method text stating that the source gives no yield.
- The master provides more structured quantity and yield fields, but its `Quality_Audit` flags six estimated yields and nine interpreted yields (for example, ranges or alternate serving descriptions). Seven source-stated total-time values differ from the workbook totals; nine recipes have estimated/derived preparation times and 12 have estimated/derived cooking times.
- The master’s `Issues_Log` contains 27 entries: 20 open and 7 resolved. Examples include a source total of 30 minutes versus a 45-minute supplied split, unquantified ingredients, conflicting source quantities, and an ingredient used in the method but absent from the source ingredient list.
- The master’s `Age_Portion_Provisional` applies daily energy ratios uniformly to ingredients, including salt, spices, and oil. Its own issue log says this is not a validated recipe-scaling rule. Do not use or display it in the customer product.
- Both consolidated workbooks contain formulas (24,469 combined). Their embedded audits report no formula-error values, but this read-only audit did not force spreadsheet recalculation. Formula logic and cached results should be reviewed before relying on derived values.

Serving scaling should use only an owner-approved base yield and a reviewed recipe amount/unit. Preserve the source text for ranges, “to taste,” “as needed,” and unquantified ingredients; do not manufacture numeric conversions.

## Ingredients, instructions, provenance, and validation

- The master’s own audit reports no duplicate recipe IDs/names, missing required recipe/ingredient/instruction fields, broken recipe/ingredient references, recipes without ingredients/instructions/sources, or invalid non-positive numeric quantities/yields. This is a structural audit, not proof that recipe facts are accurate.
- A separate comparison found 22 repeated `(recipe, canonical ingredient)` pairs in the master’s recipe-ingredient rows, despite distinct relationship IDs. These may represent different stages or accidental repetitions; review their role, preparation, and source context rather than deleting or combining them automatically.
- The master records 192 ingredient-name variants mapped to canonical ingredients while retaining source wording. The flattened workbook has 216 distinct raw labels. Review synonym mappings, especially where a label may describe a different ingredient rather than a spelling variant.
- The master marks instruction summaries for 56 recipes and ingredient wording for 21 recipes as paraphrased, and states that recipe, quantity, and source content has not been checked by a food or nutrition expert. It also flags recipe authenticity/source concerns. Obtain expert/source review and confirm publication rights/attribution before presenting content to users.
- Source records/URLs are present in the consolidated master, but URL accessibility, content match, authenticity, licensing, and permission to publish were not independently verified in this audit.
- Category workbook audit sheets report zero blank cells after completion, but that is not equivalent to source verification or expert approval. The Potato workbook’s separate review identifies unresolved serving, time, and quantity issues.

## Recommendations and import blockers

1. Use the approved eight-category customer taxonomy; resolve how admins may change categories and whether recipes may have multiple category assignments.
2. Select the authoritative source set (category workbooks, consolidated master, or an owner-approved mapped combination). The consolidated workbooks agree with each other but do not reconcile with the category workbooks.
3. Produce an owner-reviewed row-level mapping for all 59 master recipes and 20 category-workbook recipes, resolving the 11 shared-ID title differences and six category-only IDs. Preserve source identity/provenance.
4. Resolve open time, yield, quantity, unit, and source issues. Have qualified reviewers approve recipe content and scaling inputs; do not use provisional age-based factors.
5. Confirm content publication rights, attribution, source validity, and approved paraphrase/original-content policy.
6. Only after these decisions, approve an import mapping and exception report. No import script, migration, or recipe data should be created before then.

## Audit limits

This audit inspected workbook structure and stored values only. It did not modify files, import data, validate all formula calculations by recalculation, verify external URLs, adjudicate recipe authenticity, or certify legal rights or food/nutrition accuracy.
