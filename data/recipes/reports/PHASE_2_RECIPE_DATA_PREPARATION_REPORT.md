# RasaLanka 2.0 — Phase 2 Recipe Data Preparation Audit

**Status:** In progress; review artifacts only. No recipe-data corrections are approved by this report.
**Audit date:** 2026-12-08
**Decision update (2026-12-09):** 6 of 17 owner decisions recorded (P2-13 confirmed; P2-02, P2-03, P2-04, P2-05 Alternative A and P2-16 approved). 11 decisions and all required specialist reviews remain open; no recipe-data correction has been applied.
**Authoritative source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`
**SHA-256:** `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`

## Executive summary

The authoritative workbook was read without modification. It contains 47 active recipe IDs and 744 ingredient rows. All 744 ingredient IDs are unique; active recipe IDs, names, ingredient rows, and source URLs are unique within this workbook. Six worksheets are present. The workbook is not ready for approved recipe publication, portion-based serving calculations, data import, or final quantity-schema design. Every approved-quantity field is still pending expert validation.

The six approved customer-facing categories remain exactly **Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin**. The source workbook currently labels seven active recipes `Dhal` (106 ingredient rows). This is a terminology/category mismatch against the approved label `Parippu`; it is retained verbatim in the audit. Map `Dhal` to `Parippu` only after the owner confirms that this is the intended display normalization. Jack and Polos remain Jackfruit subtypes, not separate categories.

## Source verification and structure

| Check | Verified result |
|---|---|
| Path | `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` |
| SHA-256 | `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` |
| Sheets | `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors`, `Removed_Recipes` |
| Active recipe IDs | 47 |
| Ingredient rows | 744 |
| Unique ingredient IDs | 744 |
| Active category labels/counts | Brinjal 10; Dhal 7; Chicken 7; Potato 8; Pumpkin 7; Jackfruit 8 |
| Active removed-ID overlap | 0 |
| Blank cells in the main data range | 0; placeholders such as `—` and `unspecified` are populated values, not verified source quantities |

The category workbook binaries are not present under `data/recipes/source-copies/`. JSON workbook exports exist under `research/datasets/workbook-exports/` and prior reconciliation reports provide comparison evidence. Those exports are derivative evidence and do not replace a fresh review of the original category workbooks. Previous reports found cross-workbook identity collisions and candidate duplicates; see Identity and category reconciliation below. This pass verified the workbook structure, counts, row-level consistency, and recorded source references; it did not freshly re-fetch all 47 source pages or independently recheck every ingredient claim. Existing row-level investigations remain prior evidence, and unverified cases are still open.

## Identity and category reconciliation

- All 47 active IDs conform to the source's category prefix pattern and each ID maps to one name and one source. Each recipe has one main-ingredient row. No duplicate active IDs, names, ingredient IDs, or URLs were detected in the authoritative workbook.
- Active IDs are BRI-001–010, DHA-001–007, CHI-001, CHI-003–008, POT-001–008, PUM-001–007, JAC-001–008. Gaps BRI-011, DHA-008, CHI-002 are represented in `Removed_Recipes`; they are not active.
- `Dhal` is the source label for DHA-001–007. Several names contain “Parippu,” but that supports a proposed label mapping, not a silent edit. Owner confirmation of the display/category crosswalk is required.
- Jackfruit includes Polos (young jackfruit) and Kos (mature/other jackfruit preparations). Do not split them into customer-facing categories.
- The prior cross-workbook reconciliation identified five category-workbook records that duplicate active recipes (three Brinjal matches and two shifted Potato matches), nine same-ID/different-recipe collisions, and three related-but-distinct candidate recipes. It recommended retaining current active identities and resolving any additions as new IDs. These findings are not permission to merge, rename, or add recipes. Review the existing `RECIPE_RECONCILIATION_REPORT.md` and `RECIPE_IDENTITY_MAPPING.xlsx`; original category workbooks were unavailable for independent reinspection in this pass.
- The `Removed_Recipes` sheet has 12 retained entries (three authenticity/category exclusions and nine Rice exclusions). A prior audit found the rice-note text conflicts with the IDs in the data. Do not edit it without approval and source verification.

## Quantity and unit review

The workbook stores all `Original_Quantity` values as text. Row-level inventory:

| Review class | Rows | Interpretation |
|---|---:|---|
| Plain numeric/fraction text | 625 | Includes 472 plain-number and 153 fraction examples in the prior detailed audit; still source text, not an approved parsed quantity |
| Numeric ranges | 50 | Preserve full range wording; do not choose an endpoint or midpoint automatically |
| Number with size/length description | 26 | Keep number and descriptor together until a reviewer verifies source meaning; no unit conversion |
| Qualitative or unspecified | 43 | `to taste` 24, `as needed` 6, `unspecified` 13; qualitative language may be legitimate, while `unspecified` is unresolved |
| Blank original quantities | 0 | No blank cell; this does not mean every source amount is known |

DATA-11 preservation rules apply: preserve exact quantity wording, units, and source references; parse only evidence-supported numeric values; invent no quantities; do not select range endpoints; perform no unsupported conversions. Existing `Quantity_Per_Person_Calculated`, age-group quantities, and approved-quantity placeholders are source-workbook fields, not newly approved values. Do not use them for customer-facing calculations.

High-priority evidence cases from previous row-level reviews remain open:

- CHI-004 has 12 of 18 rows with no single numeric amount in the authoritative source copy: 11 marked `unspecified` and salt marked `to taste`. A separate CHI-004 v3 workbook and change log record an approved correction milestone. That is recipe-specific approval, not approval to replace the authoritative master or merge v3 into it. Preserve the source-copy unchanged; reconcile the approved change log only through a separately authorized master-version decision.
- JAC-004 includes ginger in the cooking method but notes it is absent from the ingredient list. This is a completeness question, not authority to add an amount.
- 26 size/length descriptions require source-specific confirmation; retain text exactly. Two rows were previously flagged because calculated per-person unit text changes from the source unit.
- 50 ranges remain a separate review class. Preserve endpoints and units as written. Any planning value or conversion requires explicit evidence and an expert/owner decision.
- Unit vocabulary mixes metric and imperial values, singular/plural forms, count units, size words, and special units. Do not normalize or convert in this phase without a documented mapping and approval.
- Prior records identify additional quantity/source discrepancies (including the CHI-008 reference discrepancy and JAC-004 salt method/list difference). See the detailed quantity approval review and open decision register; no such conflict is silently resolved here.

## Yield and cooking-time review

The prior detailed audit classifies yields as: 34 source-stated single-number yields; five explicitly assumed yields (BRI-005, DHA-003, CHI-001, CHI-007, POT-005); seven interpreted yields (range midpoint or main/side choice); and BRI-003 with a yield value whose basis was undocumented in that audit. A later quality-resolution report says BRI-003 was rechecked as “4 portions.” This changes the evidence status but not the workbook. The prior review also flags CHI-003's source card and nutrition panel as giving different serving counts. Resolve source wording and record the basis before accepting yield values or any derived per-person amounts.

Cooking-time evidence is inconsistent across the existing reports. The workbook's Quality_Audit says 8 estimated-time recipes; the detailed V2 report gives five recipes with both times estimated, one prep-only, one cook-only, and one split from source total. A later resolution report gives different classifications and recommendations. The underlying `Time_Average` per-recipe flags should be reconciled against each recipe's source page before any time edits. Additional outstanding cases include JAC-008 source total vs prep/cook sum, JAC-004's 12-hour slow cook plus thickening step, POT-003 step-duration total vs cook time, and differing treatment of marinating/soaking/rest/passive time. No time value is changed by this audit.

## Portion calculation validation

The workbook has four provisional age factors: 13–59 = 1.00, 60+ = 0.80, 5–12 = 0.77, and 1–4 = 0.46. Earlier arithmetic checks show the stored portion formulas reproduce these factors for 651 numeric ingredient rows. Arithmetic reproduction does not validate nutritional suitability, cultural fit, or per-ingredient use. The factors are marked provisional and apply uniformly to items including salt, spices, oil, and aromatics. They must not be used for customer-facing serving calculations until a qualified nutrition expert and recipe expert validate the age bands, reference basis, ingredient-specific exceptions, rounding, and safety policy. No portion factor is approved by this report.

## Recipe review and approval workflow

Keep three distinct records: (1) immutable source capture with source file/hash and exact source wording; (2) reviewed evidence with cited sources, comparisons, and proposed interpretations; (3) approved recipe content with owner/expert approval and a traceable change log. Each proposed change must identify recipe ID and ingredient ID, original and proposed text, source/page/URL, reviewer, rationale, approval status/date, and the resulting version/hash. A recipe becomes eligible for active publication only after identity/category, ingredient list, exact quantities/units, yield, preparation and cooking instructions/times, provenance, and any applicable nutrition/portion claims are verified and approved. Approval of a category mapping does not approve quantities or recipe content. Phase 2 does not authorize imports, schema finalization, or application development.

## Open owner decisions and expert requirements

Owner decisions are listed in `PHASE_2_DECISION_REGISTER.md`. Current high-priority items include: approve Dhal→Parippu as the display mapping; resolve recipe identity candidates/additions; decide the authoritative handling of the already-approved CHI-004 v3 changes without overwriting the source copy; choose disposition for CHI-008/JAC-004 and other source discrepancies after expert evidence review; determine eligibility/handling of removed recipes; and define review/release authority. Owner approval is not inferred from prior assistant recommendations.

Expert review is required for uncertain quantities, ingredient-list/method discrepancies, yields and serving bases, cooking-time conflicts and estimates, and all age/portion factors. The required disciplines include Sri Lankan recipe/cuisine expertise, nutrition/dietetics for age factors, and source-level editorial review for provenance/transcription.

## Phase 2 status

**Historical status update:** the authoritative source is identified and structurally audited. Phase 2 existing-dataset preservation and structural validation was formally approved 2026-12-09. External expert/nutrition review, content corrections and broader recipe release remain outside that approval; no recipe correction, import, schema or application work has been authorized.
