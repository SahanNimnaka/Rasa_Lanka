# Batch 1 — Independent Owner Decisions and Scope Resolution

**Status:** FIRST DECISION ROUND RECORDED 2026-12-09 — **6 of 17 decisions recorded; 11 remain Open; no recipe data changed.**
**Date:** 2026-12-08 · updated 2026-12-09
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`
**SHA-256 re-verified:** `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` (unchanged)
**Baseline re-verified:** 47 active recipes, 744 ingredient rows, 744 unique ingredient IDs, 47 unique recipe names, 47 unique source URLs, 6 worksheets, 6 source main-ingredient labels.
**Approval-ready sheet:** [`../phase-2-approval-preparation/00_OWNER_DECISION_SHEET.md`](../phase-2-approval-preparation/00_OWNER_DECISION_SHEET.md)
**Machine-readable tracker:** [`../phase-2-approval-preparation/OWNER_DECISION_TRACKER.csv`](../phase-2-approval-preparation/OWNER_DECISION_TRACKER.csv)

---

## 1. What was audited before presenting decisions

| Artifact | Finding |
|---|---|
| Master workbook | Structure and counts match the verified baseline; hash unchanged. Six worksheets in original order. |
| `PHASE_2_DECISION_REGISTER.md` | P2-01…P2-15 plus proposed P2-16 all still Open. No false approvals found. |
| `PHASE_2_COMPLETION_CHECKLIST.md` | Phase 2 still open; owner/expert gates unchecked. |
| `RECIPE_APPROVAL_WORKFLOW_PHASE_2.md` | Defines source-capture, reviewed-evidence and approved-record layers; no conflict with this batch. |
| `phase-2-deliverables/*` | Five evidence deliverables plus ledger are complete and internally consistent on the 47/744 baseline. |
| `phase-2-approval-preparation/*` | Owner sheet, expert package, recapture plan and trackers exist. Six owner decisions were recorded 2026-12-09 (P2-13 confirmed; P2-02/03/04/05A/16 approved); no specialist response exists. |
| Phase 1 `DECISION_REGISTER.md` | **P1-15** owner is final accountable decision-maker; **P1-16** specialists provide evidence but do not grant overall approval. These govern P2-13. |

**Workbook re-check detail:** `Approved_Quantity_Per_Person` contains the placeholder `Pending expert validation` on all 744 rows. No quantity is actually approved. This is an important validation finding, not an approval.

---

## 2. Decision readiness after dependency review

| ID | Decision | Class | Readiness | Gate |
|---|---|---|---|---|
| P2-13 | Confirm recipe-data gate under P1-15/P1-16 | Independent | **Recorded 2026-12-09 — confirmed** | None |
| P2-02 | Identity links / collisions / candidates | Independent (curator confirmation desirable) | **Recorded 2026-12-09 — approved** | None |
| P2-03 | Removed records + rice-note correction | Independent (rationales already evidenced) | **Recorded 2026-12-09 — approved (direction only)** | None |
| P2-04 | CHI-004 v3 keep-separate policy | Independent for keep-separate | **Recorded 2026-12-09 — approved (keep separate)** | Onion amount later needs owner + recipe expert |
| P2-16 | Authorise DHA-007 / PUM-003 recapture | Independent | **Recorded 2026-12-09 — authorised; capture pending** | None |
| P2-05 | CHI-008 authoritative edition | **Partly independent** | **Recorded 2026-12-09 — Alternative A** | None — R-12 not required |
| P2-01 | Dhal → Parippu display label | **Expert-gated** | Awaiting R-13 | R-13 |
| P2-06 | JAC-004 ginger + salt | Expert-gated | Awaiting R-6 | R-6 |
| P2-07 | BRI-002 curry leaves / DHA-006 garnish | Expert-gated | Awaiting R-5 | R-5 |
| P2-08 | POT-007 / PUM-007 / DHA-004 quantities | Expert-gated | Awaiting R-1/R-2/R-3 | R-1, R-2, R-3 |
| P2-09 | Ranges / size descriptors | Expert-gated | Awaiting R-10 | R-10 |
| P2-10 | Yields / side policy / CHI-003 | Expert-gated | Awaiting R-7/R-8/R-9 | R-7, R-8, R-9 |
| P2-11 | Time policy / 8 discrepancies | Expert-gated | Awaiting R-4/R-11 | R-4, R-11 |
| P2-11a | JAC-004 12-hour presentation | Dependent | Blocked until P2-11 | P2-11 |
| P2-12 | Age/portion factors | Nutrition-gated | Awaiting N-1/N-2 and quantities | N-1, N-2, P2-08/09/10 |
| P2-14 | Approve correction batches | Final authorisation | Blocked until earlier decisions | All applicable P2 |
| P2-15 | Start schema/import design | Final authorisation | Blocked until P2-14 | P2-14, P2-11 |

**Correction made in this batch:** P2-01 was previously grouped with “independent” decisions. It is not unconditionally ready because the customer-facing label depends on R-13. Only the **architecture** (display mapping without source edit) is an owner policy choice; the **label** is expert-gated.

---

## 3. P2-13 — reconciled with Phase 1 (no duplicate authority)

**Phase 1 already records:**

- **P1-15:** the project owner is the final accountable decision-maker for requirements, UAT and releases. No technical review substitutes for owner approval.
- **P1-16:** technical and recipe-data specialists validate their discipline; their recommendations are evidence-based and do **not** grant overall approval.

**Therefore P2-13 is not a new governance authority.** It is the operational recipe-data release gate under the existing authority:

1. Source verification completed and recorded.
2. Independent Sri Lankan recipe-expert review returned where required.
3. Nutrition review returned where portion/age features are in scope.
4. Owner sign-off recorded with name, date and immutable change history.

Specialist reviewers remain advisory under P1-16. The owner remains the only final approver under P1-15. P2-13 should name the **roles/individuals supplying evidence**, not create a second approver.

**Recommended decision:** confirm this gate and name the review roles. Do not create a separate recipe-data approval board or transfer final authority.

---

## 4. P2-02 — verified duplicate identities vs uncertain candidates

### 4.1 Verified links (documented, not merged)

| Category record | Canonical master | Class | Basis |
|---|---|---|---|
| BRI-001 | BRI-001 | Exact duplicate | Same title, source, quantities, method |
| BRI-002 | BRI-002 | Exact duplicate | Same title, source, quantities, method |
| BRI-003 | BRI-003 | Exact duplicate | Same title, source, quantities, method |
| POT-003 (“Ala Thel Dala”) | POT-004 | Probable duplicate | Same Hungry Lankan source; metadata differs |
| POT-004 (“Devilled Potatoes – SBS”) | POT-006 | Probable duplicate | Same SBS source URL |

These five are **links**, not merges. The master stays canonical; no content is copied.

### 4.2 Same-ID collisions (different recipes, keep distinct)

Nine category-workbook records reuse an active master ID but are different dishes from different sources: CHI-001/CHI-002, JAC-001/JAC-002, POT-001/POT-002/POT-005, PUM-001/PUM-002. They must not be merged. Any future addition needs a **new stable ID**.

### 4.3 Uncertain candidates (not active)

| Candidate | Title | Source | Proposed new ID if ever approved |
|---|---|---|---|
| PAR-001 | Sri Lankan Parippu Curry – Coconut Milk and Tempering | ceyloncooking.com | DHA-009 |
| PAR-002 | Parippu Curry – Tempered Coconut Dhal | rasapadhama.lk | DHA-010 |
| POL-001 | Polos Curry – Young Jackfruit Curry | gosrilankan.com | JAC-011 |

These are related variations, not verified duplicates. They are **not** part of the 47 and remain candidates only.

**Boundary:** the original category-workbook binaries are not in `source-copies/`; evidence is the JSON exports and provenance hashes. The originals on `C:\Users\User\Documents\FYP\Recipe - 3\` were not re-inspected in this batch and must not be modified.

---

## 5. P2-03 — documentation correction vs active-data change

| Item | Classification | Effect if approved |
|---|---|---|
| 12 removed records (BRI-011, DHA-008, CHI-002, RIC-001…009) | Historical record; keep | No active recipe changes |
| Rice-note IDs: currently `CHI-004, PUM-002, PUM-003, PUM-007` | Documentation error | Correct to `CHI-003, PUM-003, PUM-004, PUM-007` |
| Removed-record rationales | Provenance text | Verify wording; no reactivation |
| Rice recipes RIC-001…009 | Excluded by category scope | Reactivation would require a new category decision |

**Verified rice-bearing active rows:** CHI-003 raw rice 1 tbsp; PUM-003 toasted rice powder 1 tbsp; PUM-004 short-grain rice 2 tbsp; PUM-007 basmati rice 2 tsp. `BRI-010` contains rice wine vinegar, which is not a rice-ingredient retention case.

**Recommended decision:** keep all 12 removed records, correct the note IDs in a separately approved provenance update, and do not reactivate rice recipes. This is documentation-only for the 47 active recipes.

---

## 6. P2-04 — CHI-004 v3 retention

- The 11 recovered quantities are source facts preserved in the separate approved v3 artifact.
- v3 is a recipe-specific artifact, **not** a full-master replacement.
- The authoritative master remains unchanged and still lacks the 11 quantities and the method-only onion row.
- The method-only onion has no amount and no ingredient row. It must not be invented.

**Recommended decision:** keep both artifacts; do not merge; decide separately whether any future master version incorporates the 11 quantities; decide the onion disposition (keep `unspecified`, add an expert-supplied amount, or exclude) under P2-04/P2-07. No merge is authorised by approving this report.

---

## 7. P2-05 — CHI-008 edition evidence

- The cited URL redirects to **The Cook Up** edition.
- Current card wording: “salt and black pepper, to taste”.
- Earlier SBS edition: salt recorded separately and **½ tsp black pepper**.
- Master keeps the combined “to taste” row.

**Independent part:** choose the authoritative edition.
**Dependent part:** if the earlier edition is chosen and a split is desired, R-12 must confirm whether salt `to taste` + ½ tsp pepper is authentic. Do not split silently.

---

## 8. P2-16 — recapture authorisation

The recapture procedure is prepared in [`../phase-2-approval-preparation/02_SOURCE_RECAPTURE_PLAN.md`](../phase-2-approval-preparation/02_SOURCE_RECAPTURE_PLAN.md). It requires timestamped PDF/screenshot evidence, exact URL/redirect chain, verbatim yield/time/ingredient text, and an explicit source-vs-master comparison.

- **DHA-007:** HTTP 403 on 2026-12-08; no usable recipe-page Wayback capture. Manual browser capture required.
- **PUM-003:** HTTP 403 on 2026-12-08; Wayback snapshot `20251013040837` exists. Archive may corroborate; live capture remains preferred.

No recapture has been performed. Approval of P2-16 authorises read-only evidence collection only, not a recipe edit.

---

## 9. Decisions requiring specialist input before owner approval

| Decision | Specialist input | Why blocked |
|---|---|---|
| P2-01 | R-13 | Confirms `Parippu` label and audience acceptability |
| P2-05 split | R-12 | Confirms whether the earlier-edition split is authentic |
| P2-06 | R-6 | Ginger amount and salt practice |
| P2-07 | R-5 | Curry-leaf amount or stay unspecified |
| P2-08 | R-1, R-2, R-3 | List-vs-method, tsp-vs-tbsp, salt variant |
| P2-09 | R-10 | Planning values for ranges and size words |
| P2-10 | R-7, R-8, R-9 | Interpreted/assumed yields, CHI-003 4-vs-5 |
| P2-11 | R-4, R-11 | JAC-008 time, passive-time treatment |
| P2-12 | N-1, N-2 | Age factors, salt/chilli/oil safety |

Specialist questions and sign-off fields: [`../phase-2-approval-preparation/01_EXPERT_REVIEW_PACKAGE.md`](../phase-2-approval-preparation/01_EXPERT_REVIEW_PACKAGE.md) and [`../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv`](../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv).

---

## 10. Decisions recorded on 2026-12-09

**Approver:** Sahan Nimnaka (Project Owner). **Date:** 2026-12-09. **Tracker:** `../phase-2-approval-preparation/OWNER_DECISION_TRACKER.csv`.

| ID | Recorded disposition | Limits |
|---|---|---|
| P2-13 | Confirmed existing P1-15/P1-16 authority and the operational release gate | No new approver; reviewer roles still to be named |
| P2-02 | Keep 47 identities; 5 links only; 9 collisions distinct; 3 candidates non-active | No merge/add/rename/renumber |
| P2-03 | Keep 12 removed records; correct rice-note IDs to `CHI-003`, `PUM-003`, `PUM-004`, `PUM-007` in a separately approved provenance update | No workbook edit; rationales pending; no reactivation |
| P2-04 | Keep CHI-004 master and v3 separate; do not merge | 11 quantities and onion remain separate decisions |
| P2-05 | Alternative A: current Cook Up edition authoritative; combined `to taste` row retained | No split; R-12 not required |
| P2-16 | Read-only manual recapture of DHA-007 and PUM-003 authorised | Not yet performed; no data change |

**Recorded total: 6 of 17.** Open: P2-01, P2-06, P2-07, P2-08, P2-09, P2-10, P2-11, P2-11a, P2-12, P2-14, P2-15.

---

## 11. Batch 1 outputs and stop point

| Output | Location |
|---|---|
| Owner decision sheet (updated for P1-15/P1-16 reconciliation and P2-01 gating) | `phase-2-approval-preparation/00_OWNER_DECISION_SHEET.md` |
| Owner decision tracker (added decision class and readiness) | `phase-2-approval-preparation/OWNER_DECISION_TRACKER.csv` |
| This batch report | `phase-2-execution/BATCH_1_DECISION_REPORT.md` |
| Updated controlled register | `PHASE_2_DECISION_REGISTER.md` |

**Status:** the first independent decision round is recorded. Batch 1 remains open for the 11 expert/nutrition-gated and final-authorisation items. Recording a disposition does not apply any change; the master and all corrections remain untouched.
