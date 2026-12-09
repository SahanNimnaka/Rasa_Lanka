# Phase 2 Approval Preparation — Consolidated Owner Decision Sheet

**Status:** Historical owner decision sheet superseded for approval status. The owner’s P2 dispositions and P2-16 scope are recorded in `OWNER_DECISION_TRACKER.csv`; external expert/nutrition validation is not claimed.
**Prepared:** 2026-12-08
**Updated:** 2026-12-09 - P2-13 reconciled with Phase 1 P1-15/P1-16; P2-01 split into a display-architecture note and an R-13-gated label decision. First decision round recorded: P2-13, P2-02, P2-03, P2-04, P2-05 (Alternative A) and P2-16.
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` — SHA-256 `8c563c75…d6ff4` (unchanged)
**Evidence base:** the five deliverables in `data/recipes/reports/phase-2-deliverables/` and `SOURCE_VERIFICATION_LEDGER.csv`
**Controlled register:** `PHASE_2_DECISION_REGISTER.md` (P2-01…P2-16, including P2-11a), updated in place with current status
**Machine-readable tracker:** [`OWNER_DECISION_TRACKER.csv`](OWNER_DECISION_TRACKER.csv)

> This sheet contains **only decisions that need your approval**. Recipe-expert and nutrition-reviewer questions are separated into [`01_EXPERT_REVIEW_PACKAGE.md`](01_EXPERT_REVIEW_PACKAGE.md). Source-recapture tasks are in [`02_SOURCE_RECAPTURE_PLAN.md`](02_SOURCE_RECAPTURE_PLAN.md).

---

## 0. How to record a decision

For each decision, record one of: **Approve recommendation / Choose alternative (state which) / Defer / Reject**, plus your name and date. A recommendation is not an approval. Until a decision is recorded, the status stays **Open**.

**Governing constraints in force:** no master edit; no CHI-004 v3 merge; no quantity/yield/time/identity/category change; no import, schema, application, Phase 3 or Git write. See §8.

---

## 1. Decision summary

Legend: **Depends on** = prerequisite decision or expert review; **Blocks** = prevents recipe approval if open. Status values: **Open**, **Approved**, **Confirmed (governance)**. Recorded decisions are listed in §1a.

| ID | Decision | Affected records | Expert? | Blocks approval? | Depends on | Priority |
|---|---|---|---|---|---|---|
| **P2-13** | Confirm recipe-data gate under P1-15/P1-16 authority - **recorded** | All | No | No - confirmed (reviewers still to be named) | None | Done |
| **P2-01** | Dhal → Parippu display mapping | DHA-001…007 | Yes (R-13) | Yes (category close) | R-13 | 1 |
| **P2-02** | Identity: 5 links / 9 collisions / 3 candidates | Category workbooks | Yes (curator) | Yes (any add/merge) | None | 1 |
| **P2-03** | Removed records + rice-note correction | 12 removed; CHI-003, PUM-003/004/007 | Yes (rationales) | No (active); Yes (reuse) | None | 1 |
| **P2-04** | CHI-004 v3 handling (do not merge) | CHI-004 | Partial (onion) | Yes (CHI-004) | None | 1 |
| **P2-16** | Authorise recapture of DHA-007 / PUM-003 | DHA-007, PUM-003 | No | Yes (those 2) | None | 1 |
| **P2-05** | CHI-008 authoritative edition - **recorded (A)** | CHI-008 | No - A chosen; R-12 not required | No - resolved | None | Done |
| **P2-06** | JAC-004 ginger row + salt recording | JAC-004 | Yes (R-6) | Yes (JAC-004) | R-6 | 2 |
| **P2-07** | BRI-002 curry leaves / DHA-006 garnish | BRI-002, DHA-006 | Yes (R-5) | Yes (BRI-002) | R-5 | 2 |
| **P2-08** | POT-007, PUM-007, DHA-004 quantity conflicts | POT-007, PUM-007, DHA-004 | Yes (R-1/2/3) | Yes (those 3) | R-1, R-2, R-3 | 2 |
| **P2-09** | 50 ranges / 26 size descriptors | 7 main-ingredient + others | Yes (R-10) | Yes (scaled quantities) | R-10 | 2 |
| **P2-10** | 5 assumed + 7 interpreted yields; CHI-003 4-vs-5; side policy | 13 recipes | Yes (R-7/8/9) | Yes (yield/scaling) | R-7, R-8, R-9 | 2 |
| **P2-11** | Time policy + 8 discrepancies | 8 recipes | Yes (R-4, R-11) | Yes (time claims) | R-4, R-11 | 2 |
| **P2-11a** | JAC-004 12-hour presentation | JAC-004 | No | No (presentation) | P2-11 | 2 |
| **P2-12** | Age/portion factors | Age-based servings | Yes (N-1, N-2) | Yes (age servings) | N-1, N-2, P2-08/09/10 | 3 |
| **P2-14** | Approve correction batch(es) | Any changed record | Per change | Yes (any edit) | P2-01…P2-12 | 4 |
| **P2-15** | Start quantity schema / import design | All | No | No (approval); Yes (Phase 3) | P2-14 | 4 |

**Independent items - recorded 2026-12-09:** P2-13 confirmed; P2-02, P2-03, P2-04 and P2-16 approved; P2-05 approved as **Alternative A**. See §1a.
**Still blocked until expert/nutrition input:** P2-01 (R-13), P2-06, P2-07, P2-08, P2-09, P2-10, P2-11, P2-12.
**Blocked until everything else is settled:** P2-14, P2-15.

### 1a. Recorded decisions - 2026-12-09

**Approver:** Sahan Nimnaka (Project Owner). **Date:** 2026-12-09. Recorded in [`OWNER_DECISION_TRACKER.csv`](OWNER_DECISION_TRACKER.csv).

> Approver identity is the repository owner account (`SahanNimnaka/Rasa_Lanka`); correct the record if the deciding person differs. These decisions authorise only the stated disposition. They do **not** authorise a master-workbook edit, a correction application, an import, a CHI-004 v3 merge, or Phase 3.

| ID | Decision recorded | Scope / limits |
|---|---|---|
| **P2-13** | **Confirmed** the existing Phase 1 P1-15/P1-16 authority and recorded the operational recipe-data release gate | Governance confirmation only; no second approver; no data change |
| **P2-02** | **Approved** the recommendation: keep all 47 active identities; link the 5 duplicates only; keep the 9 collisions distinct; keep the 3 candidates non-active | No merge, add, rename or renumber |
| **P2-03** | **Approved** the recommendation: keep all 12 removed records; correct the rice-note IDs to `CHI-003`, `PUM-003`, `PUM-004`, `PUM-007` in a separately approved provenance update | Note correction not applied; no reactivation; rationales still to be verified |
| **P2-04** | **Approved** the recommendation: keep the CHI-004 master and v3 separate; do not merge | The 11 quantities and method-only onion remain separate decisions |
| **P2-05** | **Approved Alternative A:** current Cook Up edition is authoritative; keep the combined salt and black pepper `to taste` row | No split; R-12 not required; no source edit |
| **P2-16** | **Approved** the recommendation: authorise and complete read-only recapture for DHA-007 and PUM-003; accepted DHA-007 proxy evidence | PUM-003 live-captured; DHA-007 proxy-captured with direct-origin caveat; no data change follows |
| **P2-01** | **Approved disposition:** defer the Parippu display mapping until R-13 | Raw Dhal source text preserved; no mapping or edit applied |
| **P2-06** | **Approved disposition:** retain JAC-004 ginger/salt qualifiers and invent no quantities | R-6 remains pending; no data edit applied |
| **P2-07** | **Approved disposition:** keep BRI-002 curry leaves unspecified pending R-5 | No guessed quantity or row edit applied |
| **P2-08** | **Approved disposition:** preserve POT-007, PUM-007 and DHA-004 conflicts pending R-1/R-2/R-3 | No quantity edit applied |
| **P2-09** | **Approved disposition:** preserve ranges and size descriptions; no automatic midpoint | R-10 remains pending; no parsing or edit applied |
| **P2-10** | **Approved disposition:** preserve assumed and interpreted yield classifications | R-7/R-8/R-9 remain pending; no yield edit applied |
| **P2-11** | **Approved requirement:** preserve source totals and passive time alongside prep/cook | R-4/R-11 remain pending; no time edit applied |
| **P2-11a** | **Approved disposition:** flag JAC-004 as slow-cooking and exclude it from averages | No time or recipe edit applied |
| **P2-12** | **Approved disposition:** keep age factors provisional pending nutrition review | No customer-facing use or factor edit applied |
| **P2-14** | **Approved disposition:** defer correction-batch approval until evidence/reviews complete | No correction or workbook edit applied |
| **P2-15** | **Approved disposition:** defer quantity schema and import design | No schema, import or development work initiated |

**Owner dispositions recorded: all 17 P2 decision items plus P2-16.** Expert/nutrition evidence remains open where noted. No master-workbook edit or Phase 3 work is authorised.

---

## 2. Independent owner decisions - first round recorded 2026-12-09

### P2-13 - Confirm the recipe-data release gate under the existing owner authority - RECORDED 2026-12-09
- **Decision recorded 2026-12-09:** **Confirmed** the existing P1-15/P1-16 authority and the operational release gate. No new approval authority; no data change.
- **Affected:** all 47 recipes and all future recipe-data changes.
- **Evidence:** Phase 1 `DECISION_REGISTER.md` **P1-15** (owner is final accountable decision-maker) and **P1-16** (specialists provide evidence-based recommendations, not overall approval); `phase-2-deliverables/00_README.md` §5; `05_…` §2; `PHASE_2_COMPLETION_CHECKLIST.md`.
- **Exact problem:** Phase 1 already settles **who** has final authority (P1-15) and that specialist review is advisory (P1-16). What is still missing is the **operational recipe-data release gate**: which evidence must exist before a recipe can be marked approved/active, and which reviewer roles must have returned evidence.
- **Recommended:** **confirm, do not duplicate,** the P1-15/P1-16 authority. Record a recipe-data gate requiring (1) source verification, (2) independent Sri Lankan recipe-expert review, (3) nutrition review where portion/age features are in scope, (4) owner sign-off with a dated, immutable change history. Specialist reviewers remain advisory; the owner remains the only final approver. Name the individuals or roles who will supply each review.
- **Alternatives & consequences:**
  - A. Create a separate recipe-data approval authority → duplicates and may contradict P1-15; not recommended.
  - B. Rely on owner sign-off with no specialist evidence → faster, but conflicts with the P1-16 separation of specialist evidence from final approval and weakens authenticity/safety assurance.
  - C. Confirm the existing authority and add only the operational evidence gate → consistent with Phase 1; slower per recipe but auditable.
  - D. Defer → Phase 2 cannot close; every later decision lacks a defined evidence threshold.
- **Expert validation:** No (governance). Reviewers supply evidence under P1-16; they do not approve the release.
- **Blocks approval:** Partly - the authority is confirmed, but no recipe can be marked approved until the review roles are named and the evidence exists.
- **Depends on:** none. **Do this first.**

### P2-02 - Identity dispositions (5 duplicates, 9 collisions, 3 candidates) - RECORDED 2026-12-09
- **Decision recorded 2026-12-09:** **Approved the recommendation** - keep all 47 active identities; link the 5 duplicates only; keep the 9 collisions distinct; the 3 candidates remain non-active. No merge, add, rename or renumber.
- **Affected:** category-workbook records. Duplicates: BRI-001/002/003 (exact), POT-003→POT-004, POT-004→POT-006 (shifted). Collisions: CHI-001/002, JAC-001/002, POT-001/002/005, PUM-001/002. Candidates: PAR-001, PAR-002, POL-001. Also Fish FIS-001/002/003 (out of scope).
- **Evidence:** `02_…` §3; `RECIPE_IDENTITY_MAPPING.xlsx` (`Duplicate_Links`, `Shared_IDs`, `Category_Only_IDs`, `Match_Class_Summary`); JSON exports under `research/datasets/workbook-exports/`. Original category binaries are **not** in `source-copies/`.
- **Exact problem:** category workbooks overlap the master; treating them as new recipes would create duplicates, while merging the 9 same-ID collisions would destroy distinct recipes.
- **Recommended:** retain all 47 active identities; **link** the 5 duplicates to canonical master records; keep the 9 collisions distinct; treat the 3 variations as candidates only; assign new stable IDs if any is ever added.
- **Alternatives & consequences:**
  - A. Merge the 5 duplicates → content choice/ambiguity; no benefit since master is already canonical.
  - B. Add the 3 candidates now → expands scope from 47 to 50 without approval; may duplicate.
  - C. Ignore the crosswalk → future re-import risk of duplicates/collisions.
  - D. Recommended → no data change; a documented crosswalk prevents future errors.
- **Expert validation:** Yes — curator/recipe expert confirms candidate authenticity and that collisions are genuinely different dishes.
- **Blocks approval:** Yes — any add, merge or renumber is blocked.
- **Depends on:** none.

### P2-03 - Removed records and the erroneous rice note - RECORDED 2026-12-09
- **Decision recorded 2026-12-09:** **Approved the recommendation** - keep all 12 removed records; correct the rice-note IDs to `CHI-003`, `PUM-003`, `PUM-004` and `PUM-007` in a separately approved provenance update. No reactivation; no workbook edit yet.
- **Affected:** 12 removed entries: BRI-011, DHA-008, CHI-002, RIC-001…009. Active rice-bearing rows: CHI-003, PUM-003, PUM-004, PUM-007.
- **Evidence:** `02_…` §4; `Removed_Recipes` sheet; 744-row accounting.
- **Exact problem:** the sheet note says small rice amounts were kept in **CHI-004 and PUM-002**; the actual rice-bearing active rows are **CHI-003, PUM-003, PUM-004 and PUM-007**. Two IDs are wrong and two correct ones are omitted. Documentation error only.
- **Recommended:** keep all 12 entries and their history; correct the note IDs and verify each rationale in a separately approved provenance update.
- **Alternatives & consequences:**
  - A. Leave the note → persistent, misleading documentation; future readers may “fix” the wrong rows.
  - B. Reactivate rice recipes → out of approved scope; requires a new category decision.
  - C. Recommended → corrects the record without touching active data.
- **Expert validation:** Yes — cuisine expert confirms the authenticity/category rationales; the ID correction itself is owner.
- **Blocks approval:** No for the 47 active recipes; Yes if the removed list is reused or edited.
- **Depends on:** none.

### P2-04 - CHI-004 v3 handling (keep separate; do not merge) - RECORDED 2026-12-09
- **Decision recorded 2026-12-09:** **Approved the recommendation** - keep the master and v3 separate; do not merge. The 11 quantities and the method-only onion remain separate decisions.
- **Affected:** CHI-004.
- **Evidence:** `03_INGREDIENT_QUANTITY_EVIDENCE.md` §3.1; `CHI-004_APPROVED_CHANGE_LOG_v3.md`; v3 SHA-256 `549c074c…96db5`.
- **Exact problem:** the live card supplies all 11 previously `unspecified` quantities, preserved in the separate approved v3 artifact. The method also uses chopped onion that is **not in the ingredient list**. v3 is a recipe-specific artifact, not a full-master replacement. Master currently lacks the 11 quantities and the onion row.
- **Recommended:** keep both artifacts; **do not merge now**; decide separately whether a future master version incorporates the 11 source-stated quantities; decide the method-only onion (keep as `unspecified`, add expert amount, or exclude).
- **Alternatives & consequences:**
  - A. Merge v3 now → prohibited by scope; would bypass the change-batch gate.
  - B. Discard v3 → loses verified source quantities and the audit trail.
  - C. Replace the master with v3 → not permitted; v3 is not a full master and still lacks the onion.
  - D. Recommended → preserves verified work without an unauthorised data change.
- **Expert validation:** Partial — the 11 quantities are source facts (no expert needed); the method-only onion needs owner + recipe expert.
- **Blocks approval:** Yes for CHI-004 until the onion disposition and merge policy are decided.
- **Depends on:** none for the “keep separate” decision.

### P2-16 - Authorise recapture of DHA-007 and PUM-003 - RECORDED 2026-12-09
- **Decision recorded 2026-12-09:** **Approved** read-only recapture for DHA-007 and PUM-003. The owner also accepted the DHA-007 reader-proxy evidence as sufficient for P2-16, while the direct origin remains blocked. Recapture is complete; no data change follows.
- **Affected:** DHA-007, PUM-003.
- **Evidence:** `SOURCE_VERIFICATION_LEDGER.csv`; `02_SOURCE_RECAPTURE_PLAN.md`.
- **Exact problem:** both returned HTTP 403 on 2026-12-08, so their master yield/time/quantities are unverified today. DHA-007 has no usable Wayback capture; PUM-003 has a Wayback snapshot dated 2025-10-13.
- **Recommended:** authorise a **read-only manual recapture** (browser save/PDF/screenshot with timestamp and URL) for both, using the PUM-003 archive snapshot only as corroboration, not sole authority. No data change follows automatically.
- **Alternatives & consequences:**
  - A. Accept the prior 2026-12-07 check only → weak provenance; not independently re-verified.
  - B. Drop the two recipes → out of scope; reduces the 47 without approval.
  - C. Retry automated fetch → likely to hit the same bot challenge.
  - D. Recommended manual capture → strongest evidence; small time cost.
- **Expert validation:** No (evidence capture); recipe expert may interpret findings later.
- **Blocks approval:** Yes for DHA-007 and PUM-003 only.
- **Depends on:** none.

---

## 3. Owner decisions gated by expert input

> P2-05 is recorded (Alternative A) and no longer requires R-12. The remaining items can be **previewed** now, but the owner decision should be recorded **after** the named expert review is returned. Approving them before the expert input would lock in an unverified value.

### P2-01 — Dhal → Parippu display mapping (expert-gated)
- **Affected:** DHA-001 … DHA-007 (7 recipes; 106 ingredient rows).
- **Evidence:** `02_IDENTITY_AND_CATEGORY_RECONCILIATION.md` §2.1; issue register (Dhal = 18 issues); approved six categories include **Parippu**.
- **Exact problem:** the source category text is `Dhal`; the approved customer-facing category is `Parippu`; several recipe names already say “Parippu”. Editing the source text would break DATA-11 preservation. The term itself is not yet confirmed by a Sri Lankan recipe expert (R-13).
- **Recommended:** keep the raw source label `Dhal`; add a **display-only** crosswalk `Dhal → Parippu`; do not edit source text. Record the owner decision **after R-13** confirms the term and its acceptability.
- **Alternatives & consequences:**
  - A. Edit source category to `Parippu` → consistent display, but destroys source wording and provenance; hard to reverse.
  - B. Display `Dhal` → preserves text, but contradicts the approved category and the recipe names.
  - C. Recommended display-only mapping → preserves both; needs a maintained crosswalk and expert confirmation of the label.
  - D. Approve the label now, before R-13 → risks adopting a term the cuisine reviewer rejects; not recommended.
- **Expert validation:** Yes — R-13 confirms the term is correct and acceptable to a Sri Lankan audience.
- **Blocks approval:** Yes — category reconciliation cannot close.
- **Depends on:** R-13. The underlying **architecture** (display mapping, no source edit) can be noted now, but the label decision is not ready for unconditional approval.

### P2-05 - CHI-008 authoritative edition and salt/pepper representation - RECORDED 2026-12-09
- **Decision recorded 2026-12-09:** **Approved Alternative A** - the current Cook Up edition is authoritative; keep the combined salt and black pepper `to taste` row; no split; R-12 is not required.
- **Affected:** CHI-008.
- **Evidence:** `01_SOURCE_VERIFICATION.md` §5; `03_…` §3.2.
- **Exact problem:** the cited URL `sbs.com.au/food/recipes/sri-lankan-chicken-curry` redirects to **The Cook Up** edition. The current card says “salt and black pepper, to taste”; the earlier SBS edition recorded salt separately and **½ tsp black pepper**. The master keeps the combined “to taste” row.
- **Recommended:** choose the **current Cook Up edition** as authoritative and keep the combined row; if the earlier edition is chosen, R-12 documents whether a source-supported split (salt `to taste`; ½ tsp pepper) is authentic.
- **Alternatives & consequences:**
  - A. Current edition + combined row → matches live source; simpler.
  - B. Earlier edition + split → more specific, but relies on a superseded edition and needs R-12.
  - C. Cite both, keep combined → transparent, but leaves two editions in play.
- **Expert validation:** Yes **only if** a split is chosen (R-12).
- **Blocks approval:** Yes — CHI-008.
- **Depends on:** R-12 (if option B).

### P2-06 — JAC-004 method-only ginger and salt recording
- **Affected:** JAC-004.
- **Evidence:** `03_…` §3.3; `04_…` §3.3.
- **Exact problem:** ginger appears only in the method, with no amount; the ingredient list omits it. Salt is “to your taste” in the list, while the method adds about ½ tsp then about ¼ tsp (~¾ tsp total). The 10/720/730 time is confirmed correct and is not in dispute.
- **Recommended:** keep salt as `to taste` and record the method amount as **method evidence**, not a canonical value; keep the ginger row only as a method-only `unspecified` ingredient, or remove it — and let R-6 supply a typical amount only if the row is kept (marked expert-supplied).
- **Alternatives & consequences:**
  - A. Keep ginger `unspecified` + salt `to taste` → faithful; scaling excludes ginger.
  - B. Remove ginger row → cleaner list, but the method still references it.
  - C. Add expert-supplied ginger amount → usable for scaling, but not source-stated.
  - D. Convert salt to fixed ~¾ tsp → precise, but loses the source’s “to taste” instruction.
- **Expert validation:** Yes — R-6 (ginger amount/authenticity; salt practice).
- **Blocks approval:** Yes — JAC-004.
- **Depends on:** R-6.

### P2-07 — Unresolved `unspecified` and grouped qualitative items
- **Affected:** BRI-002 (curry leaves), DHA-006 (grouped garnish). Context: 24 `to taste` + 6 `as needed` rows are legitimate.
- **Evidence:** `03_…` §3.7, §4.
- **Exact problem:** BRI-002 lists curry leaves with **no amount** (confirmed live); DHA-006 has an optional grouped garnish. These are genuine source gaps, not transcription loss.
- **Recommended:** keep `unspecified` and exclude from scaling; allow R-5 to supply a typical amount marked **expert-supplied**, never source-stated; keep legitimate qualitative rows unchanged.
- **Alternatives & consequences:**
  - A. Keep `unspecified`, exclude scaling → faithful; curry leaves absent from scaled calculations.
  - B. Expert-supplied amount → enables scaling, but the value is not from the source.
  - C. Remove the row → loses a real ingredient.
  - D. Enter a guessed number → prohibited (invents data).
- **Expert validation:** Yes — R-5 for BRI-002; DHA-006 is optional/owner.
- **Blocks approval:** Yes — BRI-002; No — DHA-006.
- **Depends on:** R-5.

### P2-08 — POT-007, PUM-007 and DHA-004 quantity conflicts
- **Affected:** POT-007, PUM-007, DHA-004.
- **Evidence:** `03_…` §3.4–3.6.
- **Exact problem:**
  - **POT-007:** list says coconut oil **6 tbsp**, curry leaves **4–5 leaves**; method says oil **4 tbsp** (plus “a few tablespoons” later), curry leaves **5–8 leaves**.
  - **PUM-007:** the recipe card/JSON-LD uses **teaspoons** for ~10 rows; the visible prose uses **tablespoons** (≈3× difference).
  - **DHA-004:** card says **1 tsp salt**; a prior body-text variant recorded **½ tsp**; water is **½ cup, increase to 1 cup** (master range ½–1 cup is supported).
- **Recommended:** retain both statements and exact units; **R-1/R-2/R-3 determine the intended value**; the owner authorises any resulting value change. No silent conversion.
- **Alternatives & consequences:**
  - A. Keep current master values (6 tbsp; tsp; 1 tsp) → stable, but conflicts remain undocumented in the data.
  - B. Adopt the method/prose values → may match intent, but contradicts the card/list and changes taste and nutrition.
  - C. Retain both with a conflict flag, defer value → safest; scaling remains blocked for these rows.
  - D. Recommended (expert decides, owner ratifies) → resolves with evidence.
- **Expert validation:** Yes — R-1, R-2, R-3.
- **Blocks approval:** Yes — all three recipes.
- **Depends on:** R-1, R-2, R-3.

### P2-09 — 50 ranges and 26 size/length descriptors
- **Affected:** 50 range rows; 26 size/length rows; 7 main-ingredient ranges: BRI-005 (brinjal 4–6 small), BRI-007 (brinjal 1–2 large), PUM-001 (pumpkin 450–500 g), PUM-007 (pumpkin 150–200 g), JAC-003 (jackfruit 20–25 pods), JAC-007 (polos 500–600 g), JAC-008 (jackfruit 200–300 g).
- **Evidence:** `03_…` §3.8; `RECIPE_DATA_ISSUE_REGISTER.xlsx` (`Ingredient_Row_Accounting`).
- **Exact problem:** scaling needs a number, but the source gives ranges and size words. Choosing an endpoint or midpoint invents precision; PUM-001’s 450–500 g is a publisher conversion of 1 lb, not a cooking choice.
- **Recommended:** retain the exact string and unit; **no automatic endpoint/midpoint**; R-10 sets an optional planning value only where a recipe must be scaled; add min/max/size fields at import.
- **Alternatives & consequences:**
  - A. Automatic midpoint → consistent numbers, but invents precision and can misrepresent the dish.
  - B. Drop ranges/size words → loses source data.
  - C. Retain + expert planning value → faithful and scalable; needs per-recipe expert input.
- **Expert validation:** Yes — R-10.
- **Blocks approval:** Yes — any scaled/numeric serving calculation.
- **Depends on:** R-10.

### P2-10 — Yield bases, side-dish policy and CHI-003 4-vs-5
- **Affected:** 13 recipes. **5 assumed:** BRI-005 (4), DHA-003 (4), CHI-001 (4), CHI-007 (6), POT-005 (4). **7 interpreted:** BRI-001 (2.5), BRI-006 (3.5), BRI-007 (4.5), JAC-006 (7), JAC-007 (5.5), DHA-006 (4), POT-008 (3.5). **1 conflict:** CHI-003 (card 4 vs nutrition panel 5).
- **Evidence:** `04_YIELD_AND_TIME_RECONCILIATION.md` §2.
- **Exact problem:** several yields are midpoints or side-dish choices presented without a basis flag; CHI-003 has two source values. The values are not necessarily wrong — the **basis documentation** is missing.
- **Recommended:** keep current values, add `Yield_Basis` and min/max; flag interpreted/assumed; R-7/R-8 confirm; owner decides the side-vs-main policy (POT-008, DHA-006) and CHI-003’s authoritative value.
- **Alternatives & consequences:**
  - A. Source-stated only → drops or re-derives 12 recipes; loses usable coverage.
  - B. Use main-dish yield for POT-008/DHA-006 → changes 3.5→2 and 4→2; may under-serve.
  - C. Keep values unflagged → simplest, but presents interpretation as fact.
  - D. Recommended (keep + flag + confirm) → transparent and scalable after confirmation.
- **Expert validation:** Yes — R-7, R-8, R-9.
- **Blocks approval:** Yes — approved yield and any scaled quantity.
- **Depends on:** R-7, R-8, R-9.

### P2-11 — Time policy and the 8 time discrepancies
- **Affected:** BRI-003, BRI-005, CHI-001, DHA-001, JAC-008, POT-003, POT-005, POT-007.
- **Evidence:** `04_…` §3 and §6.
- **Exact problem:** 8 discrepancies. Five are **passive/step-time omissions** (BRI-005 +10 rest; CHI-001 +30 marinate; DHA-001 +20 soak; POT-003 +15 boil; POT-007 +15 simmer). Two are **master overstatements** (BRI-003 45 vs source 30; JAC-008 35 vs source total 25). One is **prep + total overstated** (POT-005 10/25 vs source 5/20).
- **Recommended:** adopt a four-field time policy — `Source_Stated_Total`, `Active_Prep`, `Active_Cook`, `Passive_Time` (plus optional `Hands_On`); keep active values; correct BRI-003 to 30 and POT-005 to 5/20; R-4 chooses the JAC-008 option; flag JAC-004 as unattended.
- **Alternatives & consequences:**
  - A. Overwrite all totals with source totals → matches source, but hides active vs passive and misleads “time to cook”.
  - B. Keep current active totals → simple, but five totals are understated and two overstated.
  - C. Recommended policy → both views available; needs schema/presentation fields.
  - D. Per-case ad hoc → flexible, but inconsistent.
- **Expert validation:** Yes — R-4 (JAC-008), R-11 (passive time).
- **Blocks approval:** Yes — time claims and time-based features.
- **Depends on:** R-4, R-11.

### P2-11a — JAC-004 12-hour presentation
- **Affected:** JAC-004.
- **Evidence:** `04_…` §3.3.
- **Exact problem:** 10 min prep + 720 min cook = 730 min total is source-correct, but a 12-hour unattended slow cook distorts averages and “quick recipe” claims.
- **Recommended:** no value change; flag as **unattended/slow-cooker**, exclude from time averages, and optionally add a hands-on time.
- **Alternatives & consequences:**
  - A. Include 730 in averages → skews all time statistics.
  - B. Hide the total → loses accurate source information.
  - C. Recommended flag → accurate and usable.
- **Expert validation:** No (time already confirmed).
- **Blocks approval:** No — presentation only.
- **Depends on:** P2-11 (policy).

---

## 4. Owner decision gated by nutrition review

### P2-12 — Age/portion factors and ingredient-specific application
- **Affected:** age-based serving calculations; CHI-004 v3 history.
- **Evidence:** `CHI-004_APPROVED_CHANGE_LOG_v3.md`; issue register Area 4 (6 issues); 44 v2 age formulas removed as unvalidated; arithmetic matched 651 values.
- **Exact problem:** the factors are arithmetically consistent but have **no nutritional or cuisine approval**; applying them per ingredient could misstate salt, chilli or oil for children.
- **Recommended:** keep the factors **provisional/hidden**; N-1 validates the factors, per-ingredient application, rounding and safety; owner authorises only after N-1 and after quantities are settled (P2-08/09/10).
- **Alternatives & consequences:**
  - A. Publish as-is → fast, but unsafe/unvalidated for children.
  - B. Delete permanently → loses work; may be needed later.
  - C. Defer/hide → safe; age feature stays unavailable.
  - D. Recommended (validate then use) → safe and usable.
- **Expert validation:** Yes — N-1, plus N-2 for salt/spice/oil.
- **Blocks approval:** Yes — age-based servings only (not base recipes).
- **Depends on:** N-1, N-2, P2-08, P2-09, P2-10.

---

## 5. Final authorisations — only after the above

### P2-14 — Approve correction batch(es)
- **Affected:** any record with an approved change.
- **Evidence:** all five deliverables; `05_…` §7.
- **Exact problem:** no substantive edit is authorised; corrections are proposals only.
- **Recommended:** one batch per decision area (e.g. identity, quantities, yields, times), each with before/after rows, source reference, hash, and a test/reconciliation check; owner signs each batch separately.
- **Alternatives & consequences:**
  - A. Single large batch → hard to review; one error contaminates the set.
  - B. No changes → status quo; Phase 2 cannot deliver corrected data.
  - C. Recommended → auditable, reversible.
- **Expert validation:** Per change (already captured in the relevant P2 item).
- **Blocks approval:** Yes — any edit.
- **Depends on:** P2-01…P2-12 as applicable.

### P2-15 — Start quantity schema / import design
- **Affected:** all 744 ingredient rows and the future data model.
- **Evidence:** DATA-11; `05_…` §7; `PHASE_2_DECISION_REGISTER.md`.
- **Exact problem:** the final DB/API quantity schema is explicitly deferred; no import is authorised.
- **Recommended:** keep deferred until P2-14 batches are closed and the yield/time policy (P2-11) is settled; then design the schema.
- **Alternatives & consequences:**
  - A. Start now → violates DATA-11 and the current task scope.
  - B. Indefinite defer → blocks Phase 3.
  - C. Recommended → sequence is safe.
- **Expert validation:** No.
- **Blocks approval:** No — recipe approval; Yes — any Phase 3/schema work.
- **Depends on:** P2-14, P2-11.

---

## 6. Not owner decisions — routed to specialists

These are **not** on your approval sheet. They must be answered first and returned as evidence. Full question set, evidence excerpts and sign-off fields are in [`01_EXPERT_REVIEW_PACKAGE.md`](01_EXPERT_REVIEW_PACKAGE.md).

| Queue | Items | Feeds owner decision |
|---|---|---|
| Sri Lankan recipe expert | R-1 … R-11, R-13 (R-12 not required) | P2-01, P2-02, P2-03, P2-06, P2-07, P2-08, P2-09, P2-10, P2-11 |
| Nutrition reviewer | N-1 … N-3 | P2-12 |

---

## 7. Dependency and approval sequence

Do not approve a later stage before its prerequisite is recorded.

| Stage | What happens | Decisions | Can run in parallel with |
|---|---|---|---|
| **0 — Governance** | Confirm P1-15/P1-16 authority and the recipe-data gate | P2-13 | Stage 1 |
| **1 - Independent scope** | Identity, removed list, CHI-004 policy, recapture authorisation, CHI-008 edition choice - **recorded 2026-12-09** | P2-02, P2-03, P2-04, P2-16, P2-05 (Alternative A) | Stage 0; expert commissioning |
| **2 — Expert reviews** | Recipe expert answers R-1…R-11 and R-13 (R-12 not required); nutrition answers N-1…N-3 | (not owner decisions) | Stage 1 |
| **3 — Expert-gated owner decisions** | Ratify category, quantity, yield, time and edition outcomes | P2-01, P2-05 (split if chosen), P2-06, P2-07, P2-08, P2-09, P2-10, P2-11, P2-11a | — |
| **4 — Nutrition-gated** | Validate age/portion factors | P2-12 | after P2-08/09/10 |
| **5 — Change authorisation** | Approve correction batches, then schema/import | P2-14, then P2-15 | — |

**Recorded 2026-12-09:** P2-13 (confirmed), P2-02, P2-03, P2-04, P2-16 (approved) and P2-05 (Alternative A).
**Dependent:** P2-01 (R-13), P2-06 (R-6), P2-07 (R-5), P2-08 (R-1/2/3), P2-09 (R-10), P2-10 (R-7/8/9), P2-11 (R-4/11), P2-12 (N-1/2 + P2-08/09/10), P2-14 (all), P2-15 (P2-14). R-12 is not required under P2-05 Alternative A.

**Shortest safe path from here:** obtain R-1...R-11 and R-13 plus N-1...N-3 -> P2-01 / P2-06 / P2-07 / P2-08 / P2-09 / P2-10 / P2-11 / P2-11a -> P2-12 -> P2-14 -> P2-15. Complete the P2-16 recapture in parallel. No recipe is approved yet.

---

## 8. Hard stop and restrictions

The decisions recorded on 2026-12-09 authorise no data change. Until a specific change batch is separately authorised:

- **Do not** modify `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` or any recipe record.
- **Do not** merge `Sri_Lankan_Recipes_Master_Final_CHI004_Approved_v3.xlsx`.
- **Do not** change quantities, yields, times, identities or categories.
- **Do not** import data or change database schemas.
- **Do not** begin application development or Phase 3.
- **Do not** stage, commit or push Git changes.

Master SHA-256 remains `8c563c75…d6ff4`.

---

## 9. What to return

For each decision you want to close, reply with:

```
P2-XX: Approve recommendation | Choose option A/B/C | Defer | Reject
Approver: <name>
Date: <YYYY-MM-DD>
Notes: <optional>
```

Decisions left unstated remain **Open**. No default approval exists.
