# RasaLanka Recipe Audit Documentation Review

**Review date:** 2026-12-08
**Purpose:** Reconcile the four recipe audit reports against the current master workbook and current project scope.
**Scope:** Documentation review only. No source reports or workbooks were changed.

> **Current status update (2026-12-09):** The owner approved Phase 2 only for existing-dataset preservation and structural validation. The final package records 47 active recipes/744 ingredient rows, 0 approved for release, 0 expert reviews, 0 nutrition reviews, 36 correction proposals and 0 corrections applied. The Phase 2 decision register is the current disposition source; this audit review remains a lineage guide.

## 1. Executive summary

`RECIPE_MASTER_DATA_AUDIT_V2.md` is the most current and detailed audit of the active recipe workbook. Its core inventory agrees with the workbook inspected for this review: 47 active recipes, 744 ingredient rows, and the six currently supported main ingredient categories. The workbook is the authority for active recipe records; the reports are audit history and interpretation, not a substitute for it.

`RECIPE_MASTER_DATA_AUDIT.md` is a useful earlier audit of the same workbook. Its headline counts and category totals remain current, but V2 adds material findings about interpreted yields, undocumented yield data, ingredient quantity quality, a workbook note mismatch, and cooking-time inconsistencies.

`RECIPE_RECONCILIATION_REPORT.md` and `RECIPE_WORKBOOK_AUDIT_REPORT.md` describe an earlier data state and an earlier proposed taxonomy. Their 59-recipe/889-ingredient master counts, 20 category-workbook records, and proposed 74-recipe canonical list are not current active-workbook figures. Their source-identity analysis, provenance, and unresolved approval history remain useful as historical records, but those findings must not be treated as approval to merge, rename, import, or publish recipes.

The current scope is exactly Brinjal, Dhal (Parippu), Chicken, Potato, Pumpkin, and Jackfruit (including Jack and Polos). Rice and Fish are not main ingredient categories, although rice and Maldive fish may occur as recipe ingredients. The active workbook’s category labels and counts conform to that scope. One material mismatch remains in its `Removed_Recipes` note: its stated rice-containing recipe IDs do not match the active ingredient rows. V2 identifies and documents this discrepancy.

The active dataset is not ready for an approved production import or for treating portion calculations as expert-validated. V2 reports that all 47 main-ingredient review calculations remain unapproved and that portion/yield/quantity interpretation still needs decisions and validation. The existing rule that recipe data must not be imported before approval remains in force.

## 2. Documents reviewed

| Document | Role and period represented | Review conclusion |
|---|---|---|
| `RECIPE_MASTER_DATA_AUDIT.md` | First audit of the current 47-recipe workbook | Retain as a dated audit snapshot; superseded in detail by V2, not wholly obsolete. |
| `RECIPE_MASTER_DATA_AUDIT_V2.md` | Latest, expanded audit of the current workbook | Current audit reference, subject to the workbook itself and the outstanding decisions below. |
| `RECIPE_RECONCILIATION_REPORT.md` | Earlier reconciliation across category workbooks and a 59-recipe normalized master | Historical reconciliation; its counts, proposals, and taxonomy are not current. Preserve its identity and provenance findings as history. |
| `RECIPE_WORKBOOK_AUDIT_REPORT.md` | Earlier workbook-level audit of the category workbooks and older normalized master | Historical audit; retain for lineage and process evidence, not current data status. |
| `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` | Current active recipe workbook used for verification | Authoritative source for the active records reviewed here. Its file hash matches the hash recorded in V1 and V2. |

The review did not recalculate every workbook formula, independently re-fetch source URLs, or re-run the earlier category-workbook identity reconciliation. Accordingly, formula/source/old-source claims not explicitly checked below are attributed to the report that makes them rather than presented as independently verified.

## 3. Current authoritative recipe source

The current source is `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`. It is the active master for the current recipe set; it should not be confused with the earlier 59-recipe normalized master or the historical 74-recipe proposal.

| Workbook fact | Current value | Verification in this review |
|---|---:|---|
| Active recipes | 47 | Verified by inspecting the current workbook and its audit sheets. |
| Active ingredient rows | 744 | Verified by inspecting the current workbook and its audit sheets. |
| Visible worksheets | 6 | Verified. The workbook has `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors`, and `Removed_Recipes`. |
| Categories and recipe/ingredient counts | Brinjal 10/149; Dhal 7/106; Chicken 7/134; Potato 8/100; Pumpkin 7/117; Jackfruit 8/138 | Verified against the active records and workbook audit sheet. |
| Rice or Fish as active main categories | None | Verified against current category values. Rice and Maldive fish occur as ingredients; they are not active main categories. |
| Current workbook identity | SHA-256 `8C563C75CF6AD11D06607405F7689D3863AE12631D5133B5F34538CC131D6FF4` | Hash read from the current workbook; it matches the hash recorded in V1/V2. |

Category equivalence does not imply recipe identity. Dhal and Parippu are one project category; Jack and Polos belong under Jackfruit. This classification rule does not authorize merging distinct recipes that happen to share those category terms.

## 4. Comparison of the four reports

| Report | Counts/scope it describes | Findings that remain useful | Status against current workbook |
|---|---|---|---|
| `RECIPE_MASTER_DATA_AUDIT.md` | 47 recipes, 744 ingredient rows, six current categories | Baseline quality observations, five assumed yields, eight estimated times, portion review not approved, and “not ready for import” conclusion. | Its principal counts and six category totals are current. Its three identified midpoint yields are an incomplete subset of the yield interpretation cases described in V2. The report does not include several V2 findings. |
| `RECIPE_MASTER_DATA_AUDIT_V2.md` | 47 recipes, 744 ingredient rows, same six categories | Expanded yield, quantity, source-time and workbook-note review; identifies several recipe-specific inconsistencies and the import/approval limitation. | Latest audit. Headline totals, category totals, and the checked recipe-specific examples agree with the current workbook. Some detailed quantity classifications and source/formula checks remain report-reported rather than independently recounted in this documentation review. |
| `RECIPE_RECONCILIATION_REPORT.md` | Historical 59-recipe/889-row normalized master; 20 category-workbook recipes/337 rows; proposed canonical set of 74 | Recipe-identity collision analysis, source lineage, proposed-vs-approved distinction, and historical reconciliation decisions/questions. | Counts and proposed set are not the current active workbook. Current scope supersedes its earlier taxonomy and proposal decisions. Identity conclusions are historical leads; not independently revalidated against the old source workbooks in this review. |
| `RECIPE_WORKBOOK_AUDIT_REPORT.md` | Historical 59-recipe/889-row normalized master and category-workbook snapshot | Historical source inventory, terminology and duplication concerns, attribution/licensing review needs, and audit limitations. | Its counts and eight-category taxonomy are outdated for current scope. The underlying old-source findings are not current-workbook facts unless separately checked. |

### Current-workbook examples checked

The following details cited by V2 were checked against the current workbook:

| Finding | Report source | Current workbook verification |
|---|---|---|
| `BRI-001` yield 2.5 from source range 2–3; `BRI-006` 3.5 from 3–4; `BRI-007` 4.5 from 4–5 | V2; V1 covers these three midpoint cases | Verified in current recipe records and descriptions. |
| Additional interpreted yields: `JAC-006` 7 from 6–8; `JAC-007` 5.5 from 5–6; `DHA-006` uses the side-dish yield 4 from alternatives 2/4; `POT-008` uses 3.5 from side-dish range 3–4 | V2 | Verified in current recipe records and descriptions. |
| `BRI-003` has yield 4 without a corresponding yield statement or estimate flag described in V2 | V2 | Verified in the current workbook. Its prep/cook values are also marked estimated in the quality information. |
| `JAC-004` total time is 730 minutes, with 720 minutes cooking | V2 | Verified in current workbook fields. This remains a value requiring source/expert review. |
| `JAC-008` description reports 25 minutes total while workbook prep/cook/total fields are 25/10/35, with cook time marked estimated | V2 | Verified in current workbook fields. |
| `Removed_Recipes` note lists Rice recipe IDs CHI-004, PUM-002, PUM-003, PUM-007, but active raw rice ingredient rows occur in CHI-003, PUM-003, PUM-004, PUM-007 | V2 | Verified against active ingredient rows and the note. The note is demonstrably inconsistent with the current workbook. BRI-010 contains rice wine vinegar, a different ingredient and not a rice main category. |
| 12 removed recipe records: nine Rice and one each Brinjal, Dhal, and Chicken | V2 | The removed-sheet records were inspected; this count is consistent with the sheet’s records. This is removal history, not a count of active recipes. |

V2 also reports 43 qualitative quantity entries, 50 ranges, 93 rows without a single numeric per-person quantity across 36 recipes, and a detailed partition of all 744 quantity values. Those are important V2 findings, but the complete classification was not independently recounted in this review. Treat the exact breakdown as V2-reported pending a focused workbook validation.

## 5. Outdated findings

| Outdated item | Origin | Current interpretation |
|---|---|---|
| 59 recipes and 889 ingredient rows as the active master totals | Reconciliation report; workbook audit report | Historical snapshot only. Current workbook has 47/744. Do not repeat these as current totals. |
| 20 category-workbook records and 337 ingredient rows as the current category dataset | Reconciliation report; workbook audit report | Historical source inventory, not current active workbook totals. |
| Proposed 74-recipe canonical list and its additions | Reconciliation report | Proposal from an earlier stage. It is not the approved/current active dataset and must not be used as an import manifest. |
| Eight public categories, including Rice and Fish | Reconciliation report; workbook audit report | Superseded by current six-category scope. Rice and Fish are not active main categories. |
| Prior treatment of Fish as out of scope and a proposal to add Fish or Rice as categories | Reconciliation report and older scope discussion recorded there | Not current policy. Current user-approved scope explicitly has six categories; Fish/Rice are excluded as main categories. |
| V1 yield interpretation list as complete | V1 | V2 identifies four additional interpreted yields and the undocumented `BRI-003` yield. V1 remains a valid earlier snapshot but is incomplete for yield review. |
| Earlier open-issue totals and severity counts | Reconciliation report’s old issue inventory | Historical counts tied to the older workbook structure; not current Quality_Audit status. |

## 6. Contradictions and inconsistencies

| Issue | Source(s) | Assessment and verification |
|---|---|---|
| Active totals differ: 47/744 in V1/V2 versus 59/889 in the two older reports | All four reports | Not a contradiction about one unchanged workbook: they describe different workbook/data snapshots. Current workbook confirms 47/744. Reports should label snapshot dates and source hashes prominently. |
| Taxonomy differs: current six categories versus older eight-category scope | V1/V2 versus reconciliation/workbook audit reports | Scope changed. Current six-category rule controls. Older taxonomy is historical and should not be presented as current. |
| Rice removals note names a different set than actual active rice ingredient rows | V2 and current `Removed_Recipes` sheet / active table | Verified workbook inconsistency. V2 correctly flags it. The note should be corrected only after a separate approved workbook change; this review did not modify it. |
| Some yield values are estimates or interpretations, while V1’s summary lists only three midpoint cases | V1 versus V2 | V2 expands the treatment: seven interpretation cases plus the undocumented `BRI-003` yield, in addition to five assumed yields reported by V2. The exact yield provenance must remain explicit. |
| `JAC-008` text says 25 minutes total but structured fields sum to 35 | V2 and current workbook | Verified. The source-supported value and estimated field should be reconciled by an expert before relying on time values. |
| `JAC-004` structured total is 730 minutes | V2 and current workbook | Verified as the workbook value; whether 720 minutes is a valid cook time is unresolved, not a resolved report contradiction. |
| `BRI-003` yield 4 lacks source yield evidence while its time fields are estimates | V2 and current workbook | Verified. Yield provenance and whether the value should be retained/flagged remain unresolved. |
| V1 says it did not recalculate the workbook; V2 reports spot-check recalculation | V1 and V2 | Difference in audit procedure, not proof that every formula has been validated. This review did not recalculate all workbook formulas. |
| Historical reconciliation reports recipe-title/ID collisions and duplicate-source relationships, while current workbook shows unique active IDs/titles | Reconciliation report versus current master | These statements address different things: uniqueness within the current active sheet does not disprove collisions among older category sources. The historical cross-source findings need the original source workbooks to revalidate. |

## 7. Still-valid findings

| Finding | Origin | Current-workbook verification/status |
|---|---|---|
| The current six-category active inventory is 47 recipes and 744 ingredient rows. | V1/V2 | Verified. |
| No Rice or Fish main category should be active; rice and Maldive fish may still be recipe ingredients. | Current project scope; V1/V2 ingredient treatment | Category values verified. V2 reports six recipes with optional Maldive fish; that recipe-level optionality was reported by V2 and not exhaustively rechecked here. |
| Portion calculations are provisional and need expert approval. | V1/V2 | The workbook’s review sheet shows the 47 main-ingredient review records and no approvals; verified at summary level. |
| Yield values require provenance review, particularly assumed, interpreted, and undocumented values. | V1/V2 | V2-specific examples above verified; V2’s full totals are reported pending full recount. |
| Ingredient quantity text is not yet standardized or uniformly suitable for numeric per-person analysis. | V1/V2 | V2 provides expanded classifications; the general concern is reflected in the current workbook fields, while exact V2 classification totals were not independently recounted here. |
| Time fields need source/expert review where estimated or inconsistent with source descriptions. | V1/V2 | Specific `JAC-004` and `JAC-008` examples verified. V2 reports eight estimated times; that full list/count was not independently re-audited here. |
| Recipe identity decisions should retain source evidence and distinguish same-category mapping from duplicate identity. | Reconciliation report | Historically important; not revalidated against the older category source workbooks. Current category normalization alone cannot settle identity. |
| Source attribution, URL verification, and rights/licensing review are necessary before external publication or production use. | Workbook audit report and reconciliation report | Still-valid process requirement; source pages and rights were not independently checked in this review. |
| Recipe import must wait for the required identity approval and expert validation. | Prior project policy and current V1/V2 readiness findings | Current policy remains controlling. No import was performed. |

## 8. Important historical findings to preserve

These findings belong to the historical reconciliation record. They should be retained as leads and decision history, not silently promoted to current approved recipe data.

| Historical finding | Origin | Verification against current workbook |
|---|---|---|
| 11 shared IDs reportedly had different titles and were treated as collisions rather than title changes; the report classifies them, including Class D cases. | Reconciliation report | Not verifiable from the current workbook alone; requires the historical source workbooks and mappings. Preserve source evidence and disposition history. |
| Two potato records were described as probable duplicates under shifted IDs; three Brinjal records reportedly shared exact source links; six category-only records included Fish, Parippu, and Polos entries. | Reconciliation report | Historical cross-source findings; not independently checked against those source workbooks here. Do not merge or delete based only on this summary. |
| A proposed set of 15 additions was explicitly pending approval and contributed to the proposed 74 total. | Reconciliation report | Historical proposal status. It is not current approval. Preserve the distinction between proposed, reconciled, and approved. |
| The earlier audit recorded source-workbook hash checks and approval questions/decisions. | Reconciliation report | Provenance history, not independently recomputed here. Retain the original report and supporting evidence where available. |
| The old normalized workbook reportedly had an Issues_Log with 20 open issues and four high-severity items. | Reconciliation report | Tied to the old workbook and issue inventory; not current counts. Preserve only as historical issue state. |
| Earlier audits identified repeated recipe/ingredient pairs, terminology normalization concerns, paraphrased methods, and unverified source/rights issues. | Workbook audit report | Historical workbook analysis; not all concerns can be mapped directly to the current flattened workbook without re-audit. These remain appropriate checks for future data governance. |
| The earlier reports document an interim taxonomy in which Rice was proposed/approved as a category and Fish decisions differed by stage. | Reconciliation report; workbook audit report | Superseded by current scope, but retain to explain why older files contain Rice/Fish category records. |
| The old reconciliation reported a Brinjal time discrepancy for `BRI-003` between a category source and the old master. | Reconciliation report | Not verifiable from current workbook alone. Current `BRI-003` times are marked estimated in the current audit, but that does not resolve the old source disagreement. |

## 9. Recommended documentation updates

These are recommendations only; no existing documentation or workbook was changed.

1. Keep V2 as the current audit entry point and add a prominent “snapshot/current source” header containing the workbook filename, hash, audit date, active counts, and six-category scope.
2. Label V1 clearly as the previous audit snapshot of the same workbook. Preserve it because it records the earlier review state and decision trail.
3. Add a short supersession note to both historical reports stating that their 59/889 counts, 20/337 category inventory, proposed 74 list, and earlier taxonomy are historical and not current active totals or authorization to import.
4. Keep proposed, reconciled, approved, and active recipe identities as separate statuses. Link old collision findings to source evidence and a later explicit disposition rather than replacing history with current IDs.
5. In any approved future workbook revision, reconcile the `Removed_Recipes` Rice note against active rice ingredient rows and retain a change record. Do not interpret rice wine vinegar as a Rice main-category record.
6. Explicitly document the seven interpreted yield cases, five assumed yields, and `BRI-003` undocumented yield value, including which values are source-stated, selected from alternatives, or assumed. Confirm the full totals against workbook rows before treating them as validated metrics.
7. Reconcile `JAC-008` source description and structured time fields; review `JAC-004`’s 720-minute cooking value; preserve whether the resolution is source-confirmed or expert-estimated.
8. Keep expert portion approval, ingredient quantity normalization, source verification, and rights review as visible gates. Do not let a “raw/staging import possible” audit statement override the project’s explicit approval-before-import rule.
9. Record that formula recalculation and source URL/license verification are separate validation steps. State their actual completion status in each future audit.

## 10. Reports recommended for retention, archiving or eventual removal

| Report | Recommendation | Reason |
|---|---|---|
| `RECIPE_MASTER_DATA_AUDIT_V2.md` | Retain as the current audit reference. | It best reflects the active workbook and contains the most complete current quality findings. Update only through an approved audit revision. |
| `RECIPE_MASTER_DATA_AUDIT.md` | Retain as a superseded but useful audit snapshot. | It records the prior review state and agrees on the current headline inventory; V2 adds details rather than making every V1 observation worthless. Mark as superseded in documentation when approved. |
| `RECIPE_RECONCILIATION_REPORT.md` | Retain in a historical/archive area; do not remove. | It preserves identity collisions, lineage, old proposals, and approval history needed to explain how the current dataset arose. Clearly label its counts/scope as historical. |
| `RECIPE_WORKBOOK_AUDIT_REPORT.md` | Retain in a historical/archive area; do not remove. | It preserves earlier source inventory, audit limitations, and data governance concerns. Its old counts/taxonomy must not be used as current. |

No report is recommended for removal at this stage. Archiving should preserve links, provenance, and original content. Any eventual removal should require confirming that the historical decisions and supporting evidence are represented elsewhere and approved for disposal.

## 11. Outstanding decisions

1. Confirm expert-approved serving yields and portion factors for all 47 recipes, including the five assumed yields, seven interpreted yields, and `BRI-003`’s undocumented yield value.
2. Decide whether the current ingredient quantity strings should be standardized and define the supported representations for ranges, “to taste,” “as needed,” and unspecified amounts.
3. Resolve the `Removed_Recipes` Rice-note mismatch through a separately approved workbook correction.
4. Confirm source-supported preparation/cooking times for `JAC-004`, `JAC-008`, and all estimated-time records. Reconcile marinade/soak timing treatment consistently.
5. Decide whether the older recipe-identity collision and probable-duplicate findings require a fresh review against the preserved original category workbooks before any recipe additions or merges.
6. Complete source URL, attribution, and rights/licensing checks before production use or public display.
7. Confirm identity approval and expert validation gates before any recipe data import. The current review makes no import authorization.
