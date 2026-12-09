# Recipe Data Dictionary and Source-to-Database Mapping Proposal

**Status:** Evidence-based proposal only. The source workbook is preserved; no recipe correction, import, domain migration, or recipe approval is authorized.
**Prepared:** 2026-12-09

## Authority and scope

The preserved source workbook is [`Sri_Lankan_Recipes_Master_Final.xlsx`](../../data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx), SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`. This hash was independently recomputed during this review and matches the Phase 2 reports.

The Phase 2 review workbook [`Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx`](../../data/recipes/Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx) is a separate, versioned review artifact (SHA-256 `8BEC448322776145AFE342E06D62BA574C56DF1F5866C2B2494ED5187F0A98B8`). It is not a replacement for the preserved source or an approved import dataset. Its Phase 2 approval is limited to existing-dataset preservation and structural validation: 47 active recipes, 744 ingredient rows, zero recipes approved for release, and no corrections applied.

The preserved workbook contains `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors`, and `Removed_Recipes`. V4 adds `Phase2_Release_Status`. The flattened active dataset repeats recipe-level values on ingredient rows; the 47-recipe/744-row count is not permission to normalize or import it. The older `Master__Data_Dictionary.json` export describes a different normalized 59-recipe workbook and must not be used as the current source schema.

## Source field dictionary and proposed mapping

The following inventory records the current flattened dataset fields and their proposed destination/handling. Target names are conceptual; they are not approved PostgreSQL column names.

| Source field | Meaning / source treatment | Proposed target and handling |
|---|---|---|
| `Recipe_ID` | Existing recipe identity in the workbook | `recipes.source_recipe_id`; preserve verbatim. Do not merge, rename, or renumber. |
| `Recipe_Name` | Source/workbook recipe title | `recipes.source_title`; public title only after content review and publication-rights check. |
| `Main_Ingredient` | Source category/main-ingredient label (includes `Dhal`) | Preserve as `source_category_text`; proposed foreign key to one fixed category only after the mapping gate. `Dhal` → `Parippu` remains blocked pending R-13. |
| `Recipe_Type` | Recipe type label | Candidate descriptive metadata; preserve source wording and validate before publication. |
| `Cooking_Variation` | Variation description | Candidate descriptive metadata; preserve provenance and validate before publication. |
| `Region` | Region/origin text | Candidate origin metadata; do not infer or strengthen an authenticity claim. |
| `Recipe_Description` | Recipe description; some content is paraphrased | Candidate description with source/attribution and rights review; do not republish without approval. |
| `Preparation_Time_Min` | Preparation-time value; may be estimated or derived | Candidate `prep_minutes` plus a required basis/evidence field from the time reconciliation. Do not assume it is source-stated. |
| `Cooking_Time_Min` | Cook-time value; may be estimated or derived | Candidate `cook_minutes` plus basis/evidence. Preserve passive time separately where supported. |
| `Total_Time_Min` | Workbook total, sometimes a sum rather than source total | Do not treat as source-stated total. Reconcile with `Source_Stated_Total_Min`, passive time, and basis from the Phase 2 evidence before any mapping. |
| `Source_Yield_People` | Numeric yield used in the workbook | Candidate yield only with source text, basis (`source-stated`, `assumed`, `interpreted`, or conflict), and evidence reference. Do not scale using an unapproved basis. |
| `Cooking_Method_Paragraph` | Method paragraph; source text may be paraphrased | Preserve source/reference and authorship/rights metadata. Do not infer step boundaries. |
| `Cooking_Steps_Ordered` | Ordered-step representation in the flattened source | Candidate instruction content. Convert to child rows only if source boundaries/order are preserved and the transformation is reviewed. |
| `Ingredient_ID` | Source ingredient-line identifier; all 744 active IDs are unique | `recipe_ingredients.source_line_id`; not a canonical ingredient identity. Do not use it as `ingredients.id` without an approved crosswalk. |
| `Ingredient_Name` | Ingredient label associated with a source row | Preserve in `source_ingredient_name`; canonical ingredient FK only after alias/identity review. |
| `Ingredient_Category` | Source/classification label for an ingredient | Preserve as source classification; not a customer recipe category. |
| `Is_Main_Ingredient` | Main/secondary/other annotation | Preserve as source annotation; does not determine the recipe's canonical customer category by itself. |
| `Original_Quantity` | Exact source quantity text | `recipe_ingredients.original_quantity_text`; authoritative evidence. Keep ranges, descriptors, `to taste`, `as needed`, and `unspecified` intact. |
| `Original_Unit` | Exact source unit text | `recipe_ingredients.original_unit_text`; do not convert or normalize without evidence. |
| `Quantity_Per_Person_Calculated` | Workbook-derived value; may be numeric or text | Exclude from release/import calculations. Recompute only under an approved yield/unit/scaling policy. |
| `Per_Person_Unit` | Unit attached to a derived per-person value | Exclude with the derived value until reviewed and approved. |
| `Approved_Quantity_Per_Person` | Approval placeholder/value field | Do not map as approved data. The authoritative master has no approved customer-serving quantity set. |
| `Approved_Unit` | Approval unit field | Do not map as approved data. |
| `Ingredient_Preparation` | Preparation note for an ingredient | Candidate `preparation_note`; preserve as source-associated text. |
| `Required_or_Optional` | Required/optional designation | Candidate enum only where the source clearly supports it; preserve original label/evidence. |
| `Ingredient_Notes` | Source or review note | Separate source notes from reviewer notes in a future schema; do not expose review-only content as customer copy. |
| `Source_ID` | Source record identifier | Candidate FK to a source/provenance record; preserve source identity. |
| `Source_Title` | Cited page title | `recipe_sources.source_title`; independently verify current source before release. |
| `Source_URL` | Cited source URL | `recipe_sources.source_url`; preserve exactly and retain access/recapture status in provenance. |
| `Data_Quality_Status` | Workbook quality flag | Internal review metadata only; not a publication approval. |
| `Dish_Group` | Analysis/reporting group | Derived reporting attribute, not a canonical public category. |
| `Dish_Group_Avg_Prep_Min` | Aggregated group average | Exclude from recipe records; derived statistic, not a source fact. |
| `Dish_Group_Avg_Cook_Min` | Aggregated group average | Exclude from recipe records; derived statistic, not a source fact. |
| `Qty_Per_Adult_Portion_13_59` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |
| `Qty_Per_Elderly_Portion_60plus` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |
| `Qty_Per_Kid_Portion_5_12` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |
| `Qty_Per_Small_Kid_Portion_1_4` | Provisional age-based calculation | Exclude from application data and customer display pending qualified nutrition review and explicit approval. |

## Proposed conceptual entities

| Conceptual entity | Candidate source | Mapping rule / unresolved dependency |
|---|---|---|
| `recipes` | Recipe-level fields repeated on ingredient rows | Deduplicate only by the preserved recipe ID after an approved row-level import mapping. Keep source title/category and public display fields distinct. |
| `categories` | `Main_Ingredient` and approved taxonomy decision | Exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Category names are fixed. Dhal-to-Parippu display mapping waits for R-13; no source text edit is approved. |
| `recipe_ingredients` | One source row per recipe ingredient | Retain source line identity, original name/quantity/unit, quantity kind, optional parsed fields, source ordering, preparation, optionality, and evidence. Do not assume source ingredient IDs are canonical IDs. |
| `ingredients` | No approved canonical crosswalk in the active workbook | Create/use canonical ingredients only after name/alias reconciliation and owner approval. Do not infer equivalence from similar text. |
| `recipe_instructions` | Method paragraph and ordered cooking-step field | Keep original/source wording and source boundaries; do not split paragraphs or invent steps. Review paraphrase and publication rights. |
| `recipe_sources` | `Source_ID`, `Source_Title`, `Source_URL` plus evidence ledger | Keep source URL/title and retrieval/access status, access date/method, content-match notes, and rights/attribution review in provenance. A blocked or proxy-captured source remains explicitly qualified. |
| Review/provenance register | Phase 2 issue, expert, owner, and correction registers | Keep review decisions and evidence outside public recipe content. Never treat a structural pass or owner preservation sign-off as expert/nutrition release approval. |

The separately documented normalized legacy workbook fields `Source_Yield_Text`, `Yield_Basis`, `Prep_Time_Basis`, `Cook_Time_Basis`, `Source_Stated_Total_Min`, and `Passive_Time_Min` are useful candidate fields, not fields proven present in the current flattened source. Populate only from the cited evidence ledger and review decisions; never backfill by guess.

## Quantity, unit, yield, serving, and time rules

- DATA-11/P3-10 requires exact source quantity/unit text and source references to remain available. Parse a number or unit only when the evidence supports it. Parsed numeric values are nullable and do not replace original text.
- The source has 50 ranges, 26 size/length descriptors, 24 `to taste`, 6 `as needed`, and 13 `unspecified` quantity values. Do not choose range endpoints/midpoints, convert descriptors to weights, or treat legitimate qualitative instructions as numeric omissions.
- The existing workbook contains derived per-person and age-based values. Those values are not approved for customer calculations; the 651 provisional age formulas identified in the review must remain hidden/unused.
- Phase 2 classified 34 yields as source-stated, 5 as assumed, 7 as interpreted, and 1 as conflicting. A number in `Source_Yield_People` is not sufficient evidence to mark it approved.
- Preserve source-stated prep/cook/total times separately from derived active/passive timing. Eight time discrepancies remain; JAC-004's 12-hour slow-cook is source-stated and needs unattended-time presentation, not averaging as ordinary active cook time.
- Serving calculations require a reviewed base yield, a source-supported quantity, compatible dimensions/units, and an approved display/rounding policy. Do not claim quantity sufficiency when units are incomparable. Do not implement age-based portions.

## Recipe validation register

The complete current record-level register is [`APPROVED_RECIPE_INVENTORY.md`](../../data/recipes/reports/APPROVED_RECIPE_INVENTORY.md): 47 active recipe rows, source category, ingredient-row count, yield/time summary, source status, open content gates, and approval status. It currently records **0 approved for release and 47 not approved**.

The full issue-level register is [`RECIPE_DATA_ISSUE_REGISTER.xlsx`](../../data/recipes/reports/RECIPE_DATA_ISSUE_REGISTER.xlsx): 211 issue entries and 744-row accounting, including 131 ingredient rows with at least one issue. The authoritative Phase 2 roll-up is [`FINAL_RECIPE_DATA_VALIDATION_REPORT.md`](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md). Its verdict is structural integrity pass; content correctness not established; approval readiness fail; import/schema not ready.

Additional release gates:

- Recipe-expert review: 0 of 12 required questions answered (R-12 is not required after P2-05 Alternative A).
- Nutrition review: 0 of 3 answered.
- Correction register: 36 proposed entries; 0 authorized for application and 0 applied. CHI-004 v3 remains separate; its 11 source-supported quantities have not been merged into the authoritative master.
- P2-16 recapture for DHA-007/PUM-003 is documented as completed and accepted for the bounded evidence scope; DHA-007's direct-origin availability remains qualified. No recipe data was changed.
- No recipe is expert-validated or nutrition-validated, no public content is approved, and no recipe import/schema work is authorized.

## Explicitly not authorized

This proposal does not authorize workbook edits, quantity corrections, category mapping application, identity merges/additions, schema/migrations, import scripts, seed data, recipe-domain features, or public recipe release. Revisit only after external expert/nutrition evidence, owner decisions, content-rights review, and explicit authorization of a versioned correction/import scope.
