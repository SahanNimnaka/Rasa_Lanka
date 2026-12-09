# Phase 2 Recipe Data Preparation — Decision Register

**Status:** Phase 2 formally approved 2026-12-09 for existing-dataset preservation and structural validation only. External expert/nutrition validation and content-correction approval remain outside this scope. P2 owner dispositions and P2-16 recapture evidence are recorded separately from any future recipe release approval.
**Governing rules:** six approved categories are Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin; Jack and Polos are within Jackfruit. DATA-11 preservation principles are approved. Final database/API quantity schema is deferred. Recipe imports and application development are not authorized.

| ID | Decision / issue | Evidence and options | Recommendation | Decision owner / expert | Status / gate |
|---|---|---|---|---|---|
| P2-01 | Map source category `Dhal` (7 recipes) to approved customer-facing `Parippu`? | Current source contains 7 Dhal recipes (106 ingredient rows); several names use Parippu. Preserve source label while mapping for display, or edit source category text. | Keep raw source spelling; owner may approve a separate Dhal→Parippu display mapping. | Owner; recipe/cuisine reviewer confirms terms | **Recorded 2026-12-09 - approved disposition:** defer the Parippu display mapping until R-13; raw source text unchanged |
| P2-02 | Resolve category-workbook identity candidates and collisions. | Prior crosswalk: 5 likely duplicates, 9 same-ID/different-content collisions, 3 related candidates. Original category workbook binaries are not in source-copies; only JSON exports/reports are available. | Preserve all 47 active identities; do not merge/add from crosswalk alone. Examine original evidence and assign new stable IDs only after explicit approval. | Owner + recipe curator | **Recorded 2026-12-09 - approved**: 47 identities retained; 5 links only; 9 collisions distinct; 3 candidates non-active; no merge/add/rename/renumber |
| P2-03 | Disposition of 12 removed entries and erroneous rice-note text. | Removed sheet retains three authenticity/category exclusions and nine Rice entries; prior report found note/ID mismatch. | Keep entries and history; verify reason and note against sources before any edit/reactivation. | Owner; cuisine expert | **Recorded 2026-12-09 - approved**: keep 12 entries; correct rice-note IDs to CHI-003/PUM-003/PUM-004/PUM-007 in a separately approved provenance update; no reactivation; no edit applied yet |
| P2-04 | Reconcile approved CHI-004 v3 corrections with the authoritative master. | A separate approved v3 workbook/change log records CHI-004 source-quantity corrections. The authoritative source-copy remains the original master; v3 is not a full-master replacement. | Preserve both artifacts; do not merge or overwrite. Decide separately whether a future master version may incorporate the recipe-specific approved changes. | Owner | **Recorded 2026-12-09 - approved**: keep master and v3 separate; no merge; 11 quantities and method-only onion remain separate decisions |
| P2-05 | Decide CHI-008 source edition and quantity representation. | Prior source review reports a difference between the cited earlier SBS source and the current Cook Up page; current page separates unmeasured salt from ½ tsp black pepper, while the master combines salt and pepper “to taste.” | Preserve original master wording until owner selects the authoritative edition; then recipe expert documents whether a source-supported split is warranted. | Owner + recipe expert | **Recorded 2026-12-09 - Alternative A**: current Cook Up edition authoritative; combined “to taste” row retained; no split; R-12 not required |
| P2-06 | Decide JAC-004 salt capture and method-only ginger handling. | Ingredient list says salt “to your taste”; method mentions about ½ tsp then about ¼ tsp. Ginger is mentioned in the method, absent from the ingredient list, and unmeasured. | Keep ingredient wording and method evidence separate; do not derive a new canonical amount or add a ginger quantity without owner/expert decision. | Owner + recipe expert | **Recorded 2026-12-09 - approved disposition:** retain ginger/salt qualifiers; no quantities invented; R-6 pending |
| P2-07 | Disposition unresolved `unspecified` quantities and grouped qualitative items. | BRI-002 curry leaves is unquantified in source; DHA-006 grouped garnish is optional; legitimate “to taste” and “as needed” values are cooking directions. | Preserve source text; keep unresolved cases distinct from legitimate qualitative instructions. | Recipe expert; owner for content changes | **Recorded 2026-12-09 - approved disposition:** keep BRI-002 curry leaves unspecified pending R-5 |
| P2-08 | Resolve other documented quantity/source conflicts. | Prior review flags POT-007 oil/list-vs-method quantities and curry-leaf ranges, PUM-007 tsp/tbsp conflict, DHA-004 salt 1 tsp vs ½ tsp, plus size/length encoding differences. | Retain both source statements and exact unit text; recipe expert assesses; owner approves any change. | Recipe expert + owner | **Recorded 2026-12-09 - approved disposition:** preserve conflicts pending R-1/R-2/R-3 |
| P2-09 | Resolve 50 ranges and 26 size/length descriptions. | Ranges and size words are source text; no endpoint selection or conversion is approved. | Retain exact string and source unit; record evidence and optional parsing only with supported source-specific interpretation. | Recipe expert; owner for any value change | **Recorded 2026-12-09 - approved disposition:** preserve ranges and sizes; no automatic midpoint |
| P2-10 | Accept five assumed yields and seven interpreted yields; clarify BRI-003 and CHI-003 yield basis. | Prior audits report 34 source-stated single-number yields; five explicitly assumed; seven interpreted; BRI-003 earlier undocumented but later report says “4 portions”; CHI-003 source reports conflict. | Keep source, assumed, and interpreted bases distinct; do not use derived quantities until yields are validated. | Recipe expert + owner | **Recorded 2026-12-09 - approved disposition:** preserve assumed/interpreted classifications |
| P2-11 | Reconcile recipe cooking/prep times and time policy. | Existing reports conflict on estimated-time classifications; issues include JAC-008 total-time conflict, JAC-004 method duration, POT-003 step-duration total, and soaking/marinating/passive time. | Recheck each source; record source totals, active/passive time, and derived values separately where evidence supports it. No chosen policy yet. | Recipe expert + owner | **Recorded 2026-12-09 - approved requirement:** preserve source totals/passive time alongside prep/cook |
| P2-12 | Validate age factors and ingredient-specific application. | Four provisional age factors; arithmetic matches 651 values but no nutritional or cuisine expert approval. | Do not use for customer-facing servings. Require nutrition and recipe expertise; assess salt/spices/oil separately and define rounding/safety. | Qualified dietitian/nutritionist + owner | **Recorded 2026-12-09 - approved disposition:** keep factors provisional pending nutrition review |
| P2-13 | Define recipe approval authority and release gate. | Current approval roles and evidence thresholds need to be operationally named. | Require source verification, independent recipe review, expert validation where relevant, owner sign-off, and immutable change history before “approved/active.” | Owner | **Recorded 2026-12-09 - confirmed**: existing P1-15/P1-16 authority plus operational release gate; no new approver; reviewer roles still to be named |
| P2-14 | Decide whether to apply any other substantive corrections after review. | Current task permits preparation and review artifacts only; substantive recipe-data changes require owner approval. | Keep proposed corrections in review artifacts; request separate explicit approval for each correction batch. | Owner | **Recorded 2026-12-09 - approved disposition:** defer correction-batch approval until evidence/reviews complete |
| P2-15 | Decide when quantity schema / import design may begin. | DATA-11 explicitly defers final DB/API quantity design until after evidence review; imports and final schema remain unauthorized. | Finish evidence disposition and obtain explicit authorization before schema or import work. | Owner | **Recorded 2026-12-09 - approved disposition:** defer quantity schema and import design |

## Approved controls already in force

- Preserve exact original quantity wording, original units, and source references.
- Parse numeric values only when evidence supports the parse; never invent quantities, choose range endpoints automatically, or make unsupported conversions.
- Keep exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos are Jackfruit subtypes.
- Final database/API quantity schema is deferred until after the evidence review.
- No recipe import, schema finalization, or AI training is authorized.

## Status rule

“Recommendation” and “evidence found” do not mean “owner approved.” Change an item to approved only when an explicit owner decision and date is recorded. Maintain source text and prior versions when changes are later approved.

---

## Current status — approval preparation, updated 2026-12-09

**Owner dispositions are recorded for P2-01 through P2-15 and P2-16.** Independent dispositions and governance controls are complete; specialist evidence and later substantive change approvals remain open where indicated. This section adds current status and routing; it does not change recommendations, evidence or prior decisions. The owner-facing version is `data/recipes/reports/phase-2-approval-preparation/00_OWNER_DECISION_SHEET.md`; expert questions are in `01_EXPERT_REVIEW_PACKAGE.md`; recapture tasks are in `02_SOURCE_RECAPTURE_PLAN.md`.

| ID | Current status | Owner sheet | Dependency gate | Next action |
|---|---|---|---|---|
| P2-01 | **Recorded 2026-12-09 - disposition approved; expert-gated** | P2-01 | R-13 (expert term confirmation) | Keep source Dhal and defer display mapping until R-13 |
| P2-02 | **Recorded 2026-12-09 - approved** | P2-02 | None | No action; crosswalk retained. Candidate additions remain a new decision. |
| P2-03 | **Recorded 2026-12-09 - approved; change not applied** | P2-03 | None (rationales by cuisine expert) | Apply `CHG-DOC-001` only through P2-14; verify rationales |
| P2-04 | **Recorded 2026-12-09 - approved (keep separate)** | P2-04 | None (onion needs owner + R) | Decide 11 quantities and onion separately before any merge |
| P2-05 | **Recorded 2026-12-09 - Alternative A** | P2-05 | None - R-12 not required | No source edit; CHI-008 wording unchanged |
| P2-06 | **Recorded 2026-12-09 - disposition approved**; R-6 pending | P2-06 | R-6 | Expert answers ginger/salt disposition; no invented amount |
| P2-07 | **Recorded 2026-12-09 - disposition approved**; R-5 pending | P2-07 | R-5 | Keep BRI-002 curry leaves unspecified until expert review |
| P2-08 | **Recorded 2026-12-09 - disposition approved**; R-1/R-2/R-3 pending | P2-08 | R-1, R-2, R-3 | Preserve conflicts until expert review |
| P2-09 | **Recorded 2026-12-09 - disposition approved**; R-10 pending | P2-09 | R-10 | Preserve ranges/descriptors; no midpoint |
| P2-10 | **Recorded 2026-12-09 - disposition approved**; R-7/R-8/R-9 pending | P2-10 | R-7, R-8, R-9 | Preserve yield classifications |
| P2-11 | **Recorded 2026-12-09 - requirement approved**; R-4/R-11 pending | P2-11 | R-4, R-11 | Preserve source totals/passive time with active times |
| P2-11a | **Recorded 2026-12-09 - approved disposition** | P2-11a | P2-11 | Flag JAC-004 slow-cooking and exclude it from averages |
| P2-12 | **Recorded 2026-12-09 - disposition approved**; nutrition pending | P2-12 | N-1, N-2, and P2-08/09/10 | Keep age factors provisional |
| P2-13 | **Recorded 2026-12-09 - confirmed**: existing P1-15/P1-16 authority plus operational gate | P2-13 | None | Name the two reviewers; apply the gate to every recipe. No second approval authority |
| P2-14 | **Recorded 2026-12-09 - approval deferred** | P2-14 | All applicable P2 items | No correction batch approval until evidence/reviews complete |
| P2-15 | **Recorded 2026-12-09 - approval deferred** | P2-15 | P2-14, P2-11 | No schema/import work until dependencies close |

**Authority clarification (2026-12-08, confirmed 2026-12-09):** Phase 1 **P1-15** makes the project owner the final accountable decision-maker and **P1-16** makes specialist review advisory evidence. P2-13 confirms the operational recipe-data release gate under that existing authority; it does not create a competing approver. P2-01 is separated into a display-mapping architecture note (owner may record now) and a `Parippu` label decision gated by R-13.

**Added in approval preparation (not part of the original P2-01…P2-15):**

| ID | Current status | Owner sheet | Purpose | Next action |
|---|---|---|---|---|
| P2-16 | **Recorded 2026-12-09 - authorised, completed and proxy evidence accepted** | P2-16 | Read-only recapture of DHA-007 and PUM-003 | PUM-003 live-captured and consistent; DHA-007 proxy-captured and consistent. Owner accepted the DHA-007 proxy evidence as sufficient for recapture, while direct-origin unavailability remains recorded; no data change applied |

**Status rule:** an item becomes approved only when a named approver and date is recorded. All P2 owner dispositions are recorded in the owner tracker, while specialist evidence and broader recipe-release approvals remain outside the bounded existing-dataset approval. The authoritative master (SHA-256 `8c563c75…d6ff4`) remains unmodified and no correction has been applied.
