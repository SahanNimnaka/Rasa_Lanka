# RasaLanka 2.0 — Recipe Master Data Audit

**Audit status:** Complete; expert and owner review remain required
**Scope:** Read-only inspection of the approved master workbook only
**Active recipe source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`

## 1. Executive summary

The approved workbook contains **47 active recipes and 744 ingredient rows**. Those totals agree with the workbook's `Quality_Audit` sheet and with an independent count of the active data rows. There are 47 distinct recipe IDs and 47 distinct recipe titles. All six approved main-ingredient categories are represented, with no active Rice or Fish main category.

The active table is structurally complete: its 744 ingredient rows have populated values in all 37 columns, no missing recipe or ingredient IDs, no duplicate recipe titles, no repeated ingredient name within a recipe under a case-insensitive exact-name comparison, and no zero or negative source quantities. Each recipe has exactly one row marked as its main ingredient. These checks do not amount to culinary or expert approval.

The dataset is **not ready for production import**. All 47 recipes remain subject to adult-portion/expert validation. In addition, 43 ingredient rows have nonnumeric quantities (`to taste`, `as needed`, or `unspecified`), 50 rows contain quantity ranges, and these occur across 36 recipes. Five yields and eight recipe time records are estimated. Three source yield ranges are represented by numeric midpoints. Unit and ingredient names also need an approved normalization layer. Optional Maldive fish occurs in six otherwise in-scope recipes and needs an explicit product, dietary, and allergen decision.

The workbook was inspected as an Excel Open XML workbook, including its workbook sheet metadata and all six worksheets. All sheets are visible; there are no hidden sheets. The workbook was not edited. Formula cells were counted and checked for stored Excel error values, but formulas were not recalculated in Excel during this audit.

## 2. Source workbook details

| Property | Value |
|---|---|
| Workbook | `Sri_Lankan_Recipes_Master_Final.xlsx` |
| Path | `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` |
| Size | 201,658 bytes |
| SHA-256 at audit start | `8C563C75CF6AD11D06607405F7689D3863AE12631D5133B5F34538CC131D6FF4` |
| Active worksheet | `All_Recipes_ML_Dataset` |
| Other sources used | None |

No older category workbook or `Sri_Lankan_Recipes_All_Ingredients.xlsx` was used as an active source. The workbook includes 5,104 formula cells across the active dataset, main-ingredient review, and time-average sheets. No cells stored as Excel formula-error values were found. Formula correctness and recalculation freshness were not independently verified.

## 3. Worksheet inventory and relationships

| Worksheet | Visibility / used range | Structure and purpose |
|---|---|---|
| `All_Recipes_ML_Dataset` | Visible; `A1:AK745` | 37-column ingredient-grain table. Each of the 744 ingredient rows repeats its parent recipe ID, title, category, yield, time, and instruction metadata. It also stores source quantity/unit, provenance, quality notes, calculated portions, and approval fields. This is the active recipe and ingredient source. |
| `Main_Ingredient_Review` | Visible; `A1:N48` | 47 recipe-level review rows with source yield/quantity, calculated per-person quantity, adult/age-band serving calculations, explanations, and review status. Statuses are 40 `Calculated` and 7 `Calculated (range)`; these are calculated states, not approvals. |
| `Quality_Audit` | Visible; `A1:I10` | Workbook-reported overall counts and six-category counts, plus the estimation policy. Its headline figures (47 recipes, 744 rows, 37 columns) match this audit. |
| `Time_Average` | Visible; `A1:F68` | Recipe-level preparation/cooking times and a second table of 16 dish-group averages. Recipe records identify time basis as `Source` or `Estimated`; group averages use source-stated times where available and document a fallback where none are available. |
| `Portion_Factors` | Visible; `A1:D12` | Four age-band factors and source/method notes. The sheet explicitly labels the factors provisional and not expert-approved. |
| `Removed_Recipes` | Visible; `A1:F15` | 12 removed recipe records, plus a blank separator and a note about retaining small amounts of rice as an ingredient in four other recipes. It records IDs, names, categories, source details, and removal reasons. |

### Active worksheet columns

The active dataset has these 37 fields:

`Recipe_ID`, `Recipe_Name`, `Main_Ingredient`, `Recipe_Type`, `Cooking_Variation`, `Region`, `Recipe_Description`, `Preparation_Time_Min`, `Cooking_Time_Min`, `Total_Time_Min`, `Source_Yield_People`, `Cooking_Method_Paragraph`, `Cooking_Steps_Ordered`, `Ingredient_ID`, `Ingredient_Name`, `Ingredient_Category`, `Is_Main_Ingredient`, `Original_Quantity`, `Original_Unit`, `Quantity_Per_Person_Calculated`, `Per_Person_Unit`, `Approved_Quantity_Per_Person`, `Approved_Unit`, `Ingredient_Preparation`, `Required_or_Optional`, `Ingredient_Notes`, `Source_ID`, `Source_Title`, `Source_URL`, `Data_Quality_Status`, `Dish_Group`, `Dish_Group_Avg_Prep_Min`, `Dish_Group_Avg_Cook_Min`, `Qty_Per_Adult_Portion_13_59`, `Qty_Per_Elderly_Portion_60plus`, `Qty_Per_Kid_Portion_5_12`, and `Qty_Per_Small_Kid_Portion_1_4`.

The recipe ID links ingredient rows to recipe-level review and timing records. `Source_ID`, `Source_Title`, and `Source_URL` capture provenance. Calculated and age-band quantities are derived fields; the workbook's quality notes say expert approval is pending.

## 4. Recipe and ingredient-row statistics

| Measure | Audit count |
|---|---:|
| Active recipes | 47 |
| Ingredient rows | 744 |
| Unique recipe IDs | 47 |
| Unique recipe titles | 47 |
| Unique ingredient-row IDs | 744 |
| Distinct ingredient-name strings | 180 |
| Distinct original unit strings, including the em-dash placeholder | 38 |
| Active rows with any blank among the 37 columns | 0 |
| Active rows with missing recipe IDs or ingredient IDs | 0 |
| Duplicate recipe-title groups | 0 |
| Duplicate same-name ingredient rows within a recipe | 0 |
| Zero or negative source quantities | 0 |
| Main-ingredient flags per recipe | Exactly 1 for each of 47 recipes |

The workbook's `Quality_Audit` reports zero blank cells after completion. The active table was also checked directly for blank values across all 37 fields; none were found. Repeated recipe IDs across ingredient rows are expected parent-child references, not duplicate recipes.

## 5. Six-category breakdown

“Incomplete” here means a missing active recipe/ingredient identifier, title, main classification, source quantity/unit field, instruction field, yield, or time field. Estimated and ambiguous values are reported separately and are not counted as missing.

| Main ingredient | Recipe count | Ingredient rows | Incomplete records | Issues |
|---|---:|---:|---:|---|
| Brinjal | 10 | 149 | 0 | 4 recipes with estimated times; 1 estimated yield |
| Dhal (Parippu) | 7 | 106 | 0 | 1 recipe with estimated time; 1 estimated yield |
| Chicken | 7 | 134 | 0 | 2 estimated yields |
| Potato | 8 | 100 | 0 | 1 estimated yield |
| Pumpkin | 7 | 117 | 0 | None flagged for estimated time/yield |
| Jackfruit | 8 | 138 | 0 | 3 recipes with estimated times |
| **Total** | **47** | **744** | **0** | **8 estimated times; 5 estimated yields** |

All six categories are present. The active `Main_Ingredient` values are exactly `Brinjal`, `Dhal`, `Chicken`, `Potato`, `Pumpkin`, and `Jackfruit`. There is no separate active `Jack` or `Polos` category. All eight jackfruit recipes are classified under `Jackfruit`; six recipe titles contain “Polos,” and the dish-group labels include “Polos curry.” Map those labels to Jackfruit in a separate canonicalization layer while preserving the source titles and labels.

The workbook uses `Dhal` as its category label, while recipe titles include “Parippu.” Apply the approved Dhal/Parippu equivalence outside the source records. Do not introduce a separate Parippu category.

Rice is not an active main category. The removed sheet contains nine Rice-main recipes. Its note identifies rice retained as an ingredient in `CHI-004`, `PUM-002`, `PUM-003`, and `PUM-007`; this is consistent with excluding Rice as a main category while preserving original recipes. The other three removed recipe records are one each for Brinjal, Dhal, and Chicken, with source/cuisine exclusion reasons recorded in the sheet.

Fish is not an active main category. However, six active recipes include optional Maldive fish ingredient rows: `BRI-001`, `BRI-004`, `DHA-005`, `POT-004`, `POT-006`, and `JAC-004`. Confirm whether those optional ingredients remain in the customer dataset and how dietary/allergen information should be presented.

## 6. Recipe ID and title validation

- All 744 active ingredient rows have a recipe ID and ingredient ID.
- The 47 unique recipe IDs correspond to 47 unique recipe titles.
- All 744 ingredient IDs are unique.
- The same recipe title does not appear under multiple recipe IDs in the active table.
- Each recipe has one `Is_Main_Ingredient = Yes` row. Its ingredient name is consistent with its broad category, including source variants such as `Eggplant / brinjal`, `Red lentils`, and `Green jackfruit (canned)`.
- No duplicate ingredient-name row was found within a recipe using trimmed, case-insensitive exact-name comparison. Semantic duplicates or aliases still require editorial review.

## 7. Ingredient quantity and unit validation

No source quantity or unit cells are blank, and no source quantity is zero or negative. However, populated does not mean numeric or suitable for arithmetic:

- **43 ingredient rows** have nonnumeric quantities: 24 `to taste`, 6 `as needed`, and 13 `unspecified`.
- **50 ingredient rows** use quantity ranges.
- These issue types affect **93 ingredient rows across 36 recipes**. The source data should remain unchanged; define how these values are represented and scaled before import.
- **43 rows** use an em dash (`—`) in `Original_Unit`, rather than a normalized unit.
- The 38 original unit strings include singular/plural forms (`clove`/`cloves`, `leaf`/`leaves`, `piece`/`pieces`, `sprig`/`sprigs`), size descriptors (`small`, `medium`, `large`), and units such as `g`, `kg`, `ml`, `L`, `cup`, `tbsp`, and `tsp`.
- Some source quantities combine a number and descriptor, such as `2 medium`, while a separate unit field says `whole`. Define parsing and canonical-unit rules without rewriting source values.
- Ingredient names have 180 distinct source strings. Examples requiring alias review include `Brinjal` / `Eggplant / brinjal`, `Green chilli` / `Green chillies`, `Dried red chilli` / `Dried red chillies`, and `Green jackfruit (canned)` / `Green jackfruit (tinned)`. These may represent spelling, preparation, or product distinctions; do not merge automatically.

There are six optional Maldive fish rows noted above. Although Fish is not a main category, these rows may affect dietary filters, allergen display, and recipe suitability.

## 8. Instructions and cooking information

All 47 recipes have populated `Cooking_Method_Paragraph` and `Cooking_Steps_Ordered` fields. Preparation, cooking, and total-time cells are also populated for all recipes, and timing values are consistent across ingredient rows for the same recipe. The total-time field equals preparation plus cooking time for the 47 recipe-level records.

The time sheet classifies **39 recipes as source-timed** and **8 as estimated**. Estimated-time recipe IDs are `BRI-001`, `BRI-002`, `BRI-003`, `BRI-007`, `DHA-006`, `JAC-005`, `JAC-007`, and `JAC-008`. These estimates must remain visibly distinguished from source-stated values.

`JAC-004` records 720 cooking minutes (12 hours). Its title indicates slow cooking, but confirm whether this value refers only to active cooking or includes soaking/other elapsed time before exposing it as a customer-facing cook time.

## 9. Serving and yield validation

Every active recipe has a numeric `Source_Yield_People` value, and that value is consistent across its ingredient rows. The workbook lists values from 1 to 8 people, including fractional values such as 2.5, 3.5, and 4.5.

Five yield values are explicitly estimated because the source does not state a yield:

| Recipe ID | Recipe | Workbook yield |
|---|---|---:|
| `BRI-005` | Wambatu Moju – Sri Lankan Brinjal Pickle (Tamarind Style) | 4 |
| `DHA-003` | Sri Lankan Parippu Curry with Tomato Tempering | 4 |
| `CHI-001` | Sri Lankan Chicken Curry (Roasted Curry Powder) | 4 |
| `CHI-007` | Sri Lankan Chicken Curry with Coconut Milk and Lemongrass | 6 |
| `POT-005` | Deviled Potatoes – Sri Lankan Potato Fry | 4 |

Three other source descriptions state yield ranges that are represented in the numeric field by their midpoint: `BRI-001` says 2–3 and stores 2.5; `BRI-006` says 3–4 and stores 3.5; `BRI-007` says 4–5 and stores 4.5. These are interpretations and should be explicitly reviewed; they are separate from the five estimated yields.

The review sheet has 40 `Calculated` and 7 `Calculated (range)` records. The workbook's `Portion_Factors` sheet describes adult-equivalent factors of 1.00, 0.80, 0.77, and 0.46 for adults 13–59, elderly 60+, children 5–12, and small children 1–4. It labels them **research-based, provisional, and not expert-approved**, and states that factors are applied equally to every ingredient, including salt and spices. These calculations are not approved customer serving scaling. Validate yields, units, ingredient-specific scaling behavior, and rounding with recipe/nutrition experts before use.

## 10. Data-quality issues and manual review

### Quantified findings

| Finding | Count | Review action |
|---|---:|---|
| Recipe records with pending expert-approved adult portions | 47 | Expert validation required for every active recipe |
| Nonnumeric quantity rows | 43 | Decide how qualitative amounts are represented and displayed |
| Quantity-range rows | 50 | Decide whether to preserve, scale, or request user selection of a range |
| Recipes containing nonnumeric or ranged quantities | 36 | Review affected ingredient records |
| Estimated recipe yields | 5 | Approve or revise the assumed serving count |
| Source yield ranges encoded as midpoint values | 3 | Confirm midpoint interpretation or preserve source range |
| Estimated recipe times | 8 | Validate estimates and retain provenance/status |
| Optional Maldive fish rows | 6 | Confirm product inclusion and dietary/allergen treatment |
| Recipe/ingredient IDs, required fields, duplicate titles, negative/zero quantities, formula errors | 0 found | No structural issue found in these checks |

The 47 recipe-level portion reviews overlap with the yield/time/quantity findings; do not sum those counts as if they were distinct recipes. Source authenticity and culinary correctness were not independently verified against external sites in this workbook-only audit.

## 11. Recommendations before database import

1. Keep the workbook values immutable as source/provenance data; store normalization in explicit mapping fields or tables.
2. Use exactly six main categories. Normalize `Dhal` to the approved Dhal/Parippu category and all Jack/Polos references to Jackfruit without changing original labels or recipe titles.
3. Approve handling for the 43 qualitative quantities, 50 ranges, 43 em-dash units, mixed quantity/unit text, and ingredient aliases. A database representation must preserve the original string and distinguish numeric values from ranges and qualitative amounts.
4. Have experts validate all 47 adult portions, the five assumed yields, the three yield midpoints, and the eight time estimates. Review the 720-minute `JAC-004` time.
5. Decide whether optional Maldive fish ingredients remain and define dietary/allergen labeling.
6. Confirm the 12 removed recipe records and the retained rice-as-ingredient cases before defining import filters.
7. Recalculate workbook formulas in a trusted spreadsheet application and recheck derived values before treating formulas as final. This audit found no stored formula-error cells but did not recalculate them.
8. After approvals, import through a dry-run validation that checks parent recipe IDs, one main ingredient per recipe, source provenance, quantity type/unit, and rejected/excluded records. Do not import estimated or pending values as approved values.

## 12. Final readiness assessment

**Database design:** The workbook is sufficiently structured to inform an initial schema, provided the design supports recipe-to-many-ingredient rows, source provenance, category normalization, qualitative/ranged quantities, estimated values, approval status, and audit history.

**Database import:** **Not ready.** The 47 active recipes remain pending expert portion validation; quantities and units require explicit handling; five yields, three midpoint interpretations, and eight times need review; and the optional fish decision remains open. Do not import until those decisions are recorded and the approved values are distinguished from source, estimated, and calculated values.

**Decisions requiring owner/expert approval:**

- Approve or revise the five estimated yields and the three yield-range midpoints.
- Validate adult-serving quantities and the provisional age-based portion factors.
- Resolve the 43 qualitative quantities and 50 ranged quantities for user-facing scaling behavior.
- Confirm the 720-minute JAC-004 cook time.
- Decide on optional Maldive fish ingredients and dietary/allergen behavior.
- Approve canonical ingredient/unit aliases and the removed-recipe/import treatment while preserving source data.
