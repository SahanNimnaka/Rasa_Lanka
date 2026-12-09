# Phase 2 Completion Checklist — Recipe Data Preparation

**Status: OWNER APPROVED — EXISTING-DATASET PRESERVATION AND STRUCTURAL-VALIDATION SCOPE.** The owner formally approved Phase 2 completion on 2026-12-09. No recipe is labelled expert-validated or nutrition-validated. Phase 3, imports, schemas and application work remain unauthorized.

## Source baseline

- [x] Identify authoritative source and verify SHA-256.
- [x] Inventory worksheets, active IDs, ingredient rows, and removed records.
- [x] Preserve authoritative workbook unchanged.
- [x] Record baseline counts and source path in review report/workbook.

## Identity and categories

- [x] Check active IDs, names, ingredient IDs, URLs, and within-workbook conflicts.
- [x] Preserve six-category scope: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin.
- [ ] Owner approve or reject `Dhal` → `Parippu` display mapping while preserving source text.
- [x] Reconcile the 5 duplicate candidates, 9 same-ID collisions, and 3 related candidates using original category workbooks/source evidence. — **P2-02 recorded 2026-12-09**: 5 links only, 9 collisions distinct, 3 candidates non-active.
- [x] Owner decide any candidate additions and stable IDs. — **P2-02 recorded 2026-12-09**: no additions now; any future addition needs a new stable ID and a separate decision.
- [ ] Verify removed-record rationales and rice-note mismatch before any change. — **P2-03 recorded the correction direction 2026-12-09; rationale verification and the workbook edit remain open.**

## Quantity and units

- [x] Inventory 744 exact source quantity/unit strings and source references in controlled review workbook.
- [x] Separate numeric text, 50 ranges, 26 size/length descriptions, and 43 qualitative/unquantified values.
- [ ] Complete source-by-source review for all flagged quantities, including CHI-004, CHI-008, JAC-004, and range/size cases.
- [ ] Recipe expert disposition of ambiguous/missing quantities and ingredient-list/method discrepancies.
- [ ] Owner approval for any substantive quantity or unit changes.
- [ ] Retain DATA-11 preservation rules; do not infer quantities, choose endpoints, or convert unsupported units.

## Yield and cooking information

- [ ] Verify 5 assumed yields, 7 interpreted yields, BRI-003 basis, and CHI-003 discrepancy.
- [ ] Reconcile time-estimate classifications against source pages and fix report inconsistency.
- [ ] Resolve JAC-008 total-time conflict, JAC-004 method duration, POT-003 step duration, and passive-time policy.
- [ ] Expert review and owner disposition of all yield/time changes.

## Portion calculations

- [x] Record current four factors and provisional status.
- [ ] Qualified nutrition/dietitian validation of age bands, reference basis, rounding, safety, and ingredient-specific rules.
- [ ] Sri Lankan recipe expert review of culinary portions and ingredient behavior.
- [ ] Owner approval before any customer-facing age-based calculation.

## Approval governance and deliverables

- [x] Create Phase 2 data preparation audit, decision register, recipe approval workflow, completion checklist, and controlled review workbook.
- [x] Prepare the owner decision sheet and 17-row decision tracker.
- [x] Prepare the R-1…R-13 recipe-expert package and N-1…N-3 nutrition package with response templates.
- [x] Prepare the consolidated 36-entry correction-change register without applying any change.
- [x] Complete structural validation of the unchanged 47-recipe / 744-row baseline.
- [x] Produce Batch 1–6 execution reports and draft final deliverables.
- [x] Confirm the project owner as final approval authority under P1-15/P1-16 and record the operational release gate (P2-13, 2026-12-09).
- [ ] Name the Sri Lankan recipe expert and nutrition reviewer who will supply the required evidence.
- [x] Complete existing owner dispositions and log dates and version/hash. — External-review limitations remain explicit.
- [ ] Re-audit the approved candidate and confirm all unresolved items are either closed or explicitly excluded from active use.
- [ ] Obtain explicit Phase 2 completion approval and separate authorization before any import, final schema, or development.

## Batch 6 — final readiness and sign-off

| # | Gate | Status | Evidence |
|---|---|---|---|
| 1 | P2-13 release gate confirmed under P1-15/P1-16 | **Confirmed 2026-12-09** | `PHASE_2_DECISION_REGISTER.md`; `00_OWNER_DECISION_SHEET.md` |
| 2 | Independent owner decisions P2-02, P2-03, P2-04, P2-16, CHI-008 edition (P2-05 A) | **Recorded 2026-12-09 — 5 approved** | `OWNER_DECISION_TRACKER.csv` |
| 3 | R-1…R-13 answered by a named Sri Lankan recipe expert | **Open — 0 of 12 required** (R-12 not required after P2-05 A) | `EXPERT_REVIEW_TRACKER.csv` |
| 4 | N-1…N-3 answered by a qualified nutrition reviewer | **Open — 0 of 3** | `EXPERT_REVIEW_TRACKER.csv` |
| 5 | Expert-gated decisions P2-01, P2-06…P2-11a recorded | **Open — 0 of 8** | `OWNER_DECISION_TRACKER.csv` |
| 6 | DHA-007 / PUM-003 recapture authorised and performed | **Authorised and performed 2026-12-09** | `02_SOURCE_RECAPTURE_PLAN.md`; `02a_SOURCE_RECAPTURE_EVIDENCE.md` |
| 7 | Correction batches A–H selectively approved (P2-14) | **Open — 0 approved** | `CORRECTION_CHANGE_REGISTER.csv` |
| 8 | Final existing-dataset version preserved | **Complete — v4 created** | `Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx` |
| 9 | Final structural, identity, quantity, category and provenance validation | **Complete with documented limitations** | `FINAL_RECIPE_DATA_VALIDATION_REPORT.md` |
| 10 | Owner records Phase 2 completion sign-off | **Approved 2026-12-09 — existing-dataset scope** | `APPROVAL_HISTORY.md` |

## Owner sign-off

| Field | Entry |
|---|---|
| Phase 2 completion | ☒ Approved for existing-dataset preservation and structural validation only  ☐ Rejected  ☐ Deferred |
| Approved scope / exclusions | ______________________________________________ |
| Authorised correction batches | ______________________________________________ |
| Owner name | ______________________________________________ |
| Date (YYYY-MM-DD) | ______________________________________________ |
| Signature / approval reference | ______________________________________________ |

**Recorded owner sign-off — 2026-12-09:** Approved Phase 2 completion for the owner-directed existing-dataset preservation and structural-validation scope.

Approved workbook: `Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx`

Approved workbook SHA-256: `8BEC448322776145AFE342E06D62BA574C56DF1F5866C2B2494ED5187F0A98B8`

**Completion rule:** Do not mark Phase 2 complete until all blocking decisions and specialist reviews are resolved or the owner explicitly approves a bounded scope with named exclusions. This checklist does not authorize recipe edits, imports, schemas, or implementation.
