# Recipe Data Dictionary and Source-to-Database Mapping Proposal

**Status:** Evidence-based source mapping; the empty PostgreSQL schema is implemented under the separately authorized Step 2 milestone. No workbook correction, recipe import, expert/nutrition approval, or recipe publication is authorized.
**Prepared:** 2026-12-09

## Authority and scope

The preserved source workbook is [`Sri_Lankan_Recipes_Master_Final.xlsx`](../../data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx), SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`. This hash was independently recomputed during this review and matches the Phase 2 reports.

The Phase 2 review workbook [`Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx`](../../data/recipes/Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx) is a separate, versioned review artifact (SHA-256 `8BEC448322776145AFE342E06D62BA574C56DF1F5866C2B2494ED5187F0A98B8`). It is not a replacement for the preserved source or an approved import dataset. Its Phase 2 approval is limited to existing-dataset preservation and structural validation: 47 active recipes, 744 ingredient rows, zero recipes approved for release, and no corrections applied.

The preserved workbook contains `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors`, and `Removed_Recipes`. V4 adds `Phase2_Release_Status`. The flattened active dataset repeats recipe-level values on ingredient rows; the 47-recipe/744-row count is not permission to normalize or import it. The older `Master__Data_Dictionary.json` export describes a different normalized 59-recipe workbook and must not be used as the current source schema.

## Database authorization boundary

The owner separately authorized a quantity-safe schema, migrations, Eloquent models, relationships, and database tests in Step 2. The schema contains no recipe or ingredient records. It does not authorize loading either workbook, editing source values, applying the pending `Dhal` → `Parippu` mapping, publishing content, or treating structural validation as expert/nutrition validation. See [DATABASE_DESIGN.md](DATABASE_DESIGN.md) and [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](../project-management/STEP_2_DATABASE_IMPLEMENTATION_REPORT.md).

## Source field dictionary and mapping

The following inventory records the current flattened dataset fields and their implemented destination/handling. A mapped field is not an import instruction or evidence that the source value is approved for customer display.

| Source field | Meaning / source treatment | Proposed target and handling |
|---|---|---|
| `Recipe_ID` | Existing recipe identity in the workbook | `recipes.source_recipe_id`; preserve verbatim. Do not merge, rename, or renumber. |
| `Recipe_Name` | Source/workbook recipe title | `recipes.source_title`; public title only after content review and publication-rights check. |
| `Main_Ingredient` | Source category/main-ingredient label (includes `Dhal`) | Preserve as `recipes.source_category_label`; `recipes.category_id` references one fixed category only after the mapping gate. `Dhal` → `Parippu` remains blocked pending R-13. |
| `Recipe_Type` | Recipe type label | `recipes.recipe_type_source`; preserve source wording and validate before publication. |
| `Cooking_Variation` | Variation description | `recipes.cooking_variation_source`; preserve source wording. |
| `Region` | Region/origin text | `recipes.region_source`; do not infer or strengthen an authenticity claim. |
| `Recipe_Description` | Recipe description; some content is paraphrased | `recipes.source_description`; `display_description` remains separate pending attribution/rights and content review. |
| `Preparation_Time_Min` | Preparation-time value; may be estimated or derived | Preserve source wording in `source_preparation_time_text`; nullable parsed `preparation_minutes` and `preparation_time_basis`. Do not assume it is source-stated. |
| `Cooking_Time_Min` | Cook-time value; may be estimated or derived | Preserve in `source_cooking_time_text`; nullable `cooking_minutes` and `cooking_time_basis`. Do not assume it is source-stated. |
| `Total_Time_Min` | Workbook total, sometimes a sum rather than source total | Preserve source wording in `source_total_time_text`; nullable parsed `total_minutes` and `total_time_basis`. Do not treat a workbook sum as source-stated total or infer passive time. |
| `Source_Yield_People` | Numeric yield used in the workbook | Preserve exact source wording in `source_yield_text`; `base_servings` is nullable and only populated with supported evidence and `yield_basis`. Do not scale using an unapproved basis. |
| `Cooking_Method_Paragraph` | Method paragraph; source text may be paraphrased | Preserve as `recipes.source_method_text` with source/reference and authorship/rights metadata. Do not infer step boundaries. |
| `Cooking_Steps_Ordered` | Ordered-step representation in the flattened source | Map to `recipe_instructions.source_text` only if original boundaries/order are preserved and the transformation is reviewed; `source_order` preserves order. |
| `Ingredient_ID` | Source ingredient-line identifier; all 744 active IDs are unique | `recipe_ingredients.source_line_id`; not a canonical ingredient identity. Do not use it as `ingredients.id` without an approved crosswalk. |
| `Ingredient_Name` | Ingredient label associated with a source row | Preserve in `source_ingredient_name`; canonical ingredient FK only after alias/identity review. |
| `Ingredient_Category` | Source/classification label for an ingredient | Preserve as `recipe_ingredients.source_ingredient_category`; not a customer recipe category. |
| `Is_Main_Ingredient` | Main/secondary/other annotation | Preserve as nullable `source_is_main_ingredient`; it does not determine the recipe's canonical customer category by itself. |
| `Original_Quantity` | Exact source quantity text | `recipe_ingredients.original_quantity_text`; authoritative evidence. Keep ranges, descriptors, `to taste`, `as needed`, and `unspecified` intact. Numeric fields remain null unless interpretation is evidence-supported. |
| `Original_Unit` | Exact source unit text | `recipe_ingredients.original_unit_text`; `parsed_unit_id` is optional and does not replace source text. Do not convert or normalize without evidence. |
| `Quantity_Per_Person_Calculated` | Workbook-derived value; may be numeric or text | Exclude from release/import calculations. Recompute only under an approved yield/unit/scaling policy. |
| `Per_Person_Unit` | Unit attached to a derived per-person value | Exclude with the derived value until reviewed and approved. |
| `Approved_Quantity_Per_Person` | Approval placeholder/value field | Do not map as approved data. The authoritative master has no approved customer-serving quantity set. |
| `Approved_Unit` | Approval unit field | Do not map as approved data. |
| `Ingredient_Preparation` | Preparation note for an ingredient | `recipe_ingredients.preparation_note`; preserve as source-associated text. |
| `Required_or_Optional` | Required/optional designation | Preserve exact label in `source_required_label`; do not normalize unless source meaning is unambiguous. |
| `Ingredient_Notes` | Source or review note | Store source notes in `recipe_ingredients.source_notes`; do not expose review-only content as customer copy. |
| `Source_ID` | Source record identifier | `recipe_sources.source_id`; preserve source identity without assuming it is globally unique. |
| `Source_Title` | Cited page title | `recipe_sources.source_title`; independently verify current source before release. |
| `Source_URL` | Cited source URL | `recipe_sources.source_url`; preserve exactly and retain access/recapture status in provenance. |
| `Data_Quality_Status` | Workbook quality flag | Keep in review evidence; it is not a publication approval and is not copied into a public recipe field. |
| `Dish_Group` | Analysis/reporting group | Derived reporting attribute, not a canonical public category. |
| `Dish_Group_Avg_Prep_Min` | Aggregated group average | Exclude from recipe records; derived statistic, not a source fact. |
| `Dish_Group_Avg_Cook_Min` | Aggregated group average | Exclude from recipe records; derived statistic, not a source fact. |
| `Qty_Per_Adult_Portion_13_59` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |
| `Qty_Per_Elderly_Portion_60plus` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |
| `Qty_Per_Kid_Portion_5_12` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |
| `Qty_Per_Small_Kid_Portion_1_4` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |

## Implemented schema entities and mapping gates

| Conceptual entity | Candidate source | Mapping rule / unresolved dependency |
|---|---|---|
| `recipes` | Recipe-level fields repeated on ingredient rows | Deduplicate only by preserved recipe ID after a separately approved row-level import mapping. Keep source title/category and nullable public display fields distinct. |
| `recipe_categories` | `Main_Ingredient` and approved taxonomy decision | Six seeded customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. `Dhal`-to-`Parippu` display mapping waits for R-13; no source text edit is approved. |
| `recipe_ingredients` | One source row per recipe ingredient | Retain source line identity, original name/quantity/unit, quantity kind, optional parsed values/unit, source ordering, preparation, source optionality label, and evidence. Do not assume source ingredient IDs are canonical IDs. |
| `ingredients` | No approved canonical crosswalk in the active workbook | The table is empty. Create/use canonical ingredients only after name/alias reconciliation and owner approval. Do not infer equivalence from similar text. |
| `recipe_instructions` | Method paragraph and ordered cooking-step field | Keep original/source wording and source boundaries; do not split paragraphs or invent steps. Review paraphrase and publication rights. |
| `recipe_sources` | `Source_ID`, `Source_Title`, `Source_URL` plus evidence ledger | Keep source URL/title and workbook/sheet/row locator, access status, content-match notes, and rights/attribution review in provenance. A blocked or proxy-captured source remains explicitly qualified. |
| `recipe_validation_reviews` | Phase 2 issue, expert, owner, and correction registers | Keep review decisions and evidence separate from public content. A structural pass or owner preservation sign-off is not expert/nutrition release approval. |

The normalized legacy workbook fields `Source_Yield_Text`, `Yield_Basis`, `Prep_Time_Basis`, `Cook_Time_Basis`, `Source_Stated_Total_Min`, and `Passive_Time_Min` are not proven fields in the current flattened source. The schema provides `source_yield_text`, `yield_basis`, source time text, nullable parsed minutes, and time-basis fields; populate them only from cited evidence and review decisions. It does not create passive-time or guessed values.

## Quantity, unit, yield, serving, and time rules

- DATA-11/P3-10 requires exact source quantity/unit text and source references to remain available. Parse a number or unit only when the evidence supports it. Parsed numeric values are nullable and do not replace original text.
- The source has 50 ranges, 26 size/length descriptors, 24 `to taste`, 6 `as needed`, and 13 `unspecified` quantity values. Do not choose range endpoints/midpoints, convert descriptors to weights, or treat legitimate qualitative instructions as numeric omissions.
- The existing workbook contains derived per-person and age-based values. Those values are not approved for customer calculations; the 651 provisional age formulas identified in the review must remain hidden/unused.
- Phase 2 classified 34 yields as source-stated, 5 as assumed, 7 as interpreted, and 1 as conflicting. A number in `Source_Yield_People` is not sufficient evidence to mark it approved.
- Preserve source-stated prep/cook/total times separately from derived active/passive timing. Eight time discrepancies remain; JAC-004's 12-hour slow-cook is source-stated and needs unattended-time presentation, not averaging as ordinary active cook time.
- Serving calculations require a reviewed base yield, a source-supported quantity, compatible dimensions/units, and an approved display/rounding policy. Do not claim quantity sufficiency when units are incomparable. Do not implement age-based portions.

## Recipe validation register

The complete current record-level register is [`APPROVED_RECIPE_INVENTORY.md`](../../data/recipes/reports/APPROVED_RECIPE_INVENTORY.md): 47 active recipe rows, source category, ingredient-row count, yield/time summary, source status, open content gates, and approval status. It currently records **0 approved for release and 47 not approved**.

The full issue-level register is [`RECIPE_DATA_ISSUE_REGISTER.xlsx`](../../data/recipes/reports/RECIPE_DATA_ISSUE_REGISTER.xlsx): 211 issue entries and 744-row accounting, including 131 ingredient rows with at least one issue. The authoritative Phase 2 roll-up is [`FINAL_RECIPE_DATA_VALIDATION_REPORT.md`](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md). Its verdict remains structural integrity pass; content correctness not established; approval readiness fail; recipe import not ready. Step 2 schema implementation does not change those content gates.

Additional release gates:

- Recipe-expert review: 0 of 12 required questions answered (R-12 is not required after P2-05 Alternative A).
- Nutrition review: 0 of 3 answered.
- Correction register: 36 proposed entries; 0 authorized for application and 0 applied. CHI-004 v3 remains separate; its 11 source-supported quantities have not been merged into the authoritative master.
- P2-16 recapture for DHA-007/PUM-003 is documented as completed and accepted for the bounded evidence scope; DHA-007's direct-origin availability remains qualified. No recipe data was changed.
- No recipe is expert-validated or nutrition-validated, no public content is approved, and no recipe import is authorized.

## Explicitly not authorized

This mapping does not authorize workbook edits, quantity corrections, category mapping application, identity merges/additions, import scripts, recipe data seeders, recipe APIs, or public recipe release. Any future import or correction batch requires external expert/nutrition evidence where applicable, owner decisions, content-rights review, and separate explicit authorization. The current schema migrations seed only fixed taxonomy and role reference rows.
