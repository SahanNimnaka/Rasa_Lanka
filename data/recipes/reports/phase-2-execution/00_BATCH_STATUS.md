# Phase 2 Execution — Six-Batch Status Dashboard

**Status:** HISTORICAL EXECUTION SNAPSHOT — the existing-dataset preservation/structural-validation scope was formally approved 2026-12-09. External specialist and broader release items remain outside that scope.
**Date:** 2026-12-08 (Batches 1–5) · 2026-12-09 (Batch 6 readiness review and first owner decision round)
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`
**SHA-256:** `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` (re-verified unchanged)
**Baseline:** 47 active recipes · 744 ingredient rows · 6 worksheets · 6 source categories · 0 approved recipes.

---

## 1. Batch dashboard

| Batch | Objective | Status | Output | Gate / blocker |
|---|---|---|---|---|
| **1** | Independent owner decisions and scope resolution | **Recorded 2026-12-09 — 6 decisions; 11 open** | [`BATCH_1_DECISION_REPORT.md`](BATCH_1_DECISION_REPORT.md); owner sheet and tracker | P2-13 confirmed; P2-02/03/04/05(A)/16 recorded. No data applied; remaining decisions depend on review |
| **2** | Sri Lankan recipe-expert review R-1…R-11, R-13 | **Awaiting reviewer — 0 of 12 required answered** | [`BATCH_2_RECIPE_EXPERT_REVIEW.md`](BATCH_2_RECIPE_EXPERT_REVIEW.md); expert tracker | No reviewer appointed or responded; R-12 not required after P2-05 A |
| **3** | Nutrition review N-1…N-3 | **Awaiting reviewer — 0 of 3 answered** | [`BATCH_3_NUTRITION_REVIEW.md`](BATCH_3_NUTRITION_REVIEW.md); nutrition tracker rows | No nutrition reviewer appointed or responded; age factors remain provisional and must stay hidden |
| **4** | Consolidated correction proposal | **Proposal only — 0 authorised for application, 0 applied** | [`BATCH_4_CORRECTION_PROPOSAL.md`](BATCH_4_CORRECTION_PROPOSAL.md); [`CORRECTION_CHANGE_REGISTER.csv`](CORRECTION_CHANGE_REGISTER.csv) | P2-14 owner authorisation plus the relevant expert/owner gates |
| **5** | Final validation against areas A–G | **Structural validation complete — content/approval validation failed** | [`BATCH_5_VALIDATION_REPORT.md`](BATCH_5_VALIDATION_REPORT.md) | No approved dataset exists; 8 time discrepancies, 3 unresolved quantities, unvalidated portions |
| **6** | Final deliverables and owner sign-off readiness | **Draft/blocked — sign-off not requested as complete** | [`BATCH_6_FINAL_READINESS_REPORT.md`](BATCH_6_FINAL_READINESS_REPORT.md); final reports at `../` | All decision and specialist gates remain open |

**Status vocabulary:** **Prepared** = the artifact exists and is checked, but the decision/evidence it supports is not recorded. **Awaiting reviewer** = no attributable specialist response exists. **Proposal only** = no change authorised or applied. **Draft/blocked** = deliverable exists for review but cannot be signed as complete.

---

## 2. Verified baseline

| Check | Result |
|---|---|
| Master SHA-256 | `8c563c75…d6ff4` — unchanged from the Phase 2 baseline |
| Worksheets | 6, original order: `All_Recipes_ML_Dataset`, `Main_Ingredient_Review`, `Quality_Audit`, `Time_Average`, `Portion_Factors`, `Removed_Recipes` |
| Main dataset | 745 rows × 37 columns (1 header + 744 ingredient rows) |
| Active recipes | 47 unique recipe IDs, 47 unique names, 47 unique source URLs |
| Ingredient IDs | 744 unique IDs; no blanks in key audited columns |
| Source categories | Brinjal 10 · Chicken 7 · Dhal 7 · Jackfruit 8 · Potato 8 · Pumpkin 7 |
| Removed records | 12 (BRI-011, DHA-008, CHI-002, RIC-001…009) |
| Approved quantities | **0** — `Approved_Quantity_Per_Person` is the placeholder `Pending expert validation` on all 744 rows |
| Formula cells | 4,836 retained (including 651 rows of age-portion formulas) |
| Git | No staged changes; no commit, push, reset, clean or history rewrite performed |

---

## 3. Decision and specialist counts

| Measure | Count | Source |
|---|---:|---|
| Owner decision rows | 17 | `../phase-2-approval-preparation/OWNER_DECISION_TRACKER.csv` |
| Owner decisions recorded | **6** | P2-13, P2-02, P2-03, P2-04, P2-05 (A) and P2-16 recorded 2026-12-09; 11 open |
| Recipe-expert questions | 12 required (R-1…R-11, R-13) | `../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv`; R-12 not required |
| Recipe-expert answers recorded | **0** | 12 required rows `status = Open`; reviewer and date blank |
| Nutrition questions | 3 (N-1…N-3) | Same tracker |
| Nutrition answers recorded | **0** | All `status = Open` |
| Correction proposals | 36 change IDs | `CORRECTION_CHANGE_REGISTER.csv` |
| Changes authorised for application / applied | **0 / 0** | Register; master unchanged; 1 entry closed as no-change |
| Recipes approved | **0 of 47** | `../APPROVED_RECIPE_INVENTORY.md` |

---

## 4. Evidence base

The approved Phase 2 evidence base remains:

| # | Deliverable | File |
|---|---|---|
| 1 | Source verification | `../phase-2-deliverables/01_SOURCE_VERIFICATION.md` |
| 2 | Identity and category reconciliation | `../phase-2-deliverables/02_IDENTITY_AND_CATEGORY_RECONCILIATION.md` |
| 3 | Ingredient quantity evidence | `../phase-2-deliverables/03_INGREDIENT_QUANTITY_EVIDENCE.md` |
| 4 | Yield and time reconciliation | `../phase-2-deliverables/04_YIELD_AND_TIME_RECONCILIATION.md` |
| 5 | Consolidated decision and review register | `../phase-2-deliverables/05_DECISION_AND_EXPERT_REVIEW_REGISTER.md` |
| — | Machine-readable source ledger | `../phase-2-deliverables/SOURCE_VERIFICATION_LEDGER.csv` |

Earlier reports and workbooks remain row-level evidence of record and are not overwritten.

---

## 5. What remains blocked

| Blocker | Effect | Required action |
|---|---|---|
| P2-13 confirmed; review roles still unnamed | No recipe can be marked approved/active until the evidence gate is populated | Name and appoint both reviewers |
| 11 owner decisions remain open (P2-01, P2-06…P2-12, P2-14, P2-15) | Category, quantity, yield, time, portion, change and schema work cannot close | Record after the relevant specialist evidence is returned |
| R-1…R-11, R-13 unanswered | Quantity, yield, time and category conflicts cannot close | Appoint a Sri Lankan recipe expert; obtain signed responses |
| N-1…N-3 unanswered | Age/portion feature cannot be exposed | Appoint a qualified nutrition reviewer; obtain signed responses |
| P2-16 authorised; recapture not performed | Two source records lack current live evidence | Perform the read-only recapture |
| P2-14 correction batches unapproved | No substantive correction may be applied; P2-03's rice-note correction is direction only | Owner approves each batch by change ID |
| CHI-004 v3 not merged | Master still lacks 11 source quantities and the onion row | Separate owner decision; do not merge by default |
| Unvalidated portion factors | Linear salt/chilli/oil scaling risk | Keep hidden until P2-12 is approved |
| P2-15 schema/import not authorised | No schema, import or Phase 3 work may begin | Owner authorisation after batches close |

---

## 6. Stop gate

**Do not mark Phase 2 complete, request final sign-off as complete, edit the master, merge CHI-004 v3, import data, design the final schema, start Phase 3, or make a Git commit/push.**

A recommendation in any document is **not** an approval. A specialist answer is **evidence**, not approval. Only a named owner decision with a date closes a P2 item.

**Next actions, in order:**

1. Owner appoints a Sri Lankan recipe expert and a nutrition reviewer. *(P2-13 is confirmed; the role-holders are still unnamed.)*
2. Perform the P2-16 read-only recapture of DHA-007 and PUM-003.
3. R-1…R-11, R-13 and N-1…N-3 return with names, qualifications, dates and signatures. *(R-12 is not required.)*
4. Owner records the remaining expert-gated and nutrition-gated decisions P2-01, P2-06…P2-12, P2-11a.
5. Owner authorises selected correction batches A–H (P2-14).
6. Approved changes are applied to a new versioned workbook and validation is re-run.
7. Owner authorises P2-15 only after the batches close.
8. Owner signs the Phase 2 completion checklist.
