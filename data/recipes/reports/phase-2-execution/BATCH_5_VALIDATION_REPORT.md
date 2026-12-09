# Batch 5 — Final Recipe Data Validation Report

**Status:** STRUCTURAL VALIDATION COMPLETE; **CONTENT/APPROVAL VALIDATION NOT COMPLETE.**
**Date:** 2026-12-08
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` — SHA-256 `8c563c75…d6ff4` (re-verified)
**Result:** the 47-recipe dataset is **not ready** for an approved release, import, schema finalisation or Phase 3. No recipe is approved.
**Related:** [`PHASE_2_FINAL_COMPLETION_REPORT.md`](../PHASE_2_FINAL_COMPLETION_REPORT.md) · [`APPROVED_RECIPE_INVENTORY.md`](../APPROVED_RECIPE_INVENTORY.md) · [`FINAL_RECIPE_DATA_VALIDATION_REPORT.md`](../FINAL_RECIPE_DATA_VALIDATION_REPORT.md)

---

## 1. Validation method

1. Re-opened the workbook **read-only**; re-computed SHA-256.
2. Re-counted worksheets, rows, columns, recipe IDs, ingredient IDs, names and URLs.
3. Audited blank cells, required/optional flags, quantity classes and formula cells.
4. Cross-checked the findings against the five Phase 2 deliverables and the source-verification ledger.
5. Did **not** treat structural integrity as proof that recipe content is correct.
6. Did **not** approve, edit or merge anything.

**Structural result:** six worksheets in original order; `All_Recipes_ML_Dataset` 745 rows × 37 columns (1 header + 744 data rows); 47 unique recipe IDs; 744 unique ingredient IDs; 47 unique recipe names; 47 unique source URLs; no blank cells in the audited key columns; 4,836 formula cells retained.

---

## 2. Validation by area

### A. Recipe identity

| Check | Result | Evidence |
|---|---|---|
| Every active recipe has a stable unique ID | **PASS** | 47 unique `Recipe_ID` values |
| No unresolved identity collisions **in the approved dataset** | **NOT VALIDATED** | No approved dataset exists. The active master has 47 unique IDs, but 9 category-workbook same-ID collisions remain unresolved for future reuse |
| Names and source references traceable | **PASS** | 47 unique names; 47 unique URLs; no blanks |
| Jack and Polos remain under Jackfruit | **PASS** | All 8 Polos/Kos-named recipes have `Main_Ingredient = Jackfruit`; no Jack/Polos category exists |
| No merge/add/rename/renumber applied | **PASS** | Master unchanged; P2-02 open |

**Verdict: PARTIAL.** Active-master structure passes; the identity crosswalk is not approved.

### B. Categories

| Check | Result | Evidence |
|---|---|---|
| Only the six approved customer-facing categories exist | **FAIL (policy not applied)** | Source values are Brinjal, Chicken, Dhal, Jackfruit, Potato, Pumpkin. The approved sixth category is **Parippu**, not Dhal |
| Every active recipe has exactly one main category | **PASS** | One `Main_Ingredient` per row; 744 rows covered |
| Source labels preserved | **PASS** | Raw `Dhal` retained; no category text edited |
| Dhal → Parippu mapping documented and approved | **FAIL** | Documented as a proposal only; P2-01 open and R-13 absent |

**Verdict: FAIL pending P2-01.** A display-only mapping is proposed; it is not applied or approved.

### C. Ingredient records

| Check | Result | Evidence |
|---|---|---|
| Ingredient IDs unique and traceable | **PASS** | 744 unique IDs, no blanks |
| Required and optional clearly distinguished | **PASS** | 718 Required / 26 Optional; no blank flags |
| Original ingredient wording preserved | **PASS (baseline)** | Master unchanged in this phase; no deletion or rewording applied |
| No unsupported ingredient additions or deletions | **PASS (baseline)** | No edits applied. CHI-004 v3 remains separate; no onion row added |
| All 11 CHI-004 source quantities present in the master | **FAIL / deferred** | Master still has 11 `unspecified`; v3 is separate by design (P2-04) |

**Verdict: PARTIAL.** Structural integrity passes; completeness for CHI-004 is deferred.

### D. Quantities and units

| Check | Result | Evidence |
|---|---|---|
| Original quantity text preserved | **PASS** | All 744 `Original_Quantity` non-blank; exact strings retained |
| Original units preserved | **PASS** | All 744 `Original_Unit` non-blank; qualitative rows use `-` |
| Numeric parsing evidence-supported | **PASS as evidence** | 625 numeric/fraction; 50 ranges; 26 size/length; 24 `to taste`; 13 `unspecified`; 6 `as needed` |
| Ranges not silently reduced to one value | **PASS** | 50 range rows retain both endpoints/units; no midpoint applied |
| Qualitative quantities remain qualitative | **PASS** | `to taste` and `as needed` retained; not converted |
| Unspecified quantities explicitly identified | **PASS** | 13 rows; 11 recovered for CHI-004 in v3, 2 unresolved (BRI-002, JAC-004) |
| No unsupported conversions or invented amounts | **PASS (master)** | No conversion applied; proposed changes are not in the master |
| Approved quantities exist | **FAIL** | `Approved_Quantity_Per_Person` contains `Pending expert validation` on all 744 rows |

**Verdict: PARTIAL.** Evidence preservation passes; an approved quantity set does not exist.

### E. Yield and time

| Check | Result | Evidence |
|---|---|---|
| Source-stated vs assumed vs interpreted yields distinguished | **PARTIAL** | 34 source-stated / 5 assumed / 7 interpreted / 1 conflict, but the distinction is mainly in free-text and the prior report, not a dedicated `Yield_Basis` field |
| Yield basis documented | **PARTIAL** | `Source_Yield_People` populated for all 744 rows; the prior master’s `Yield_Basis`/`Source_Yield_Text` fields are absent |
| Preparation, cooking and total times reconciled | **FAIL** | 8 discrepancies: BRI-003, BRI-005, CHI-001, DHA-001, JAC-008, POT-003, POT-005, POT-007 |
| Estimated/uncertain times labelled | **PARTIAL** | `Time_Average.Time_Basis` uses Estimated/Source; `Data_Quality_Status` flags ESTIMATED on 207 rows, but `Total_Time_Min` is a formula = prep + cook, so it cannot represent a source total that includes passive time |
| Passive-time handling documented | **PARTIAL** | Documented in `04` §3.2; not represented as fields in the workbook |
| JAC-004 12-hour cook handled | **FAIL (presentation)** | Value is correct, but no unattended/slow-cooker flag; P2-11a open |

**Verdict: FAIL.** Time policy is not approved; the formula design conflicts with source-total correction for BRI-003.

### F. Portion calculations

| Check | Result | Evidence |
|---|---|---|
| Only validated factors are approved | **FAIL** | Factors are provisional; N-1/N-2 unanswered |
| Nutrition limitations documented | **PASS (documentation)** | `BATCH_3_NUTRITION_REVIEW.md`; `PORTION_CALCULATION_VALIDATION_REPORT.md` |
| Ingredient-specific scaling restrictions recorded | **FAIL** | No salt/chilli/oil/aromatic rules; one factor applied to every numeric row |
| Unvalidated values are not treated as approved | **PARTIAL / RISK** | `Approved_Quantity_Per_Person` is the placeholder `Pending expert validation`, but 651 rows contain live portion formulas (`Qty_Per_Adult…` etc.) derived from calculated quantities and unapproved yields. No import has occurred |

**Verdict: FAIL / RISK.** The age feature must stay hidden until P2-12 is approved.

### G. Approval and traceability

| Check | Result | Evidence |
|---|---|---|
| Every substantive correction has a change ID | **PASS (proposal)** | 36 change IDs in `CORRECTION_CHANGE_REGISTER.csv` |
| Required expert reviews recorded | **FAIL** | 0 of 15 required R/N items answered (R-12 not required) |
| Owner approval recorded | **FAIL** | 6 of 17 owner decisions recorded 2026-12-09; 11 open |
| Source references retained | **PASS** | 47 URLs; 47 source titles; source IDs present |
| Rejected/deferred changes remain traceable | **PASS (proposal)** | Register records blocked/deferred/unresolved statuses |
| Applied-change log | **N/A** | No change applied |

**Verdict: FAIL.** Approval and specialist evidence are absent.

---

## 3. Data-quality summary

| Measure | Value |
|---|---:|
| Active recipes | 47 |
| Ingredient rows | 744 |
| Unique ingredient IDs | 744 |
| Source-stated yield recipes | 34 |
| Assumed yields | 5 |
| Interpreted yields | 7 |
| Yield conflicts | 1 (CHI-003) |
| Time discrepancies | 8 |
| Quantity rows with an issue | 131 |
| Issue-register entries | 211 |
| Issues verified | 27 |
| Issues proposed | 111 |
| Issues requiring expert validation | 37 |
| Unresolved issues | 3 (BRI-002 curry leaves; JAC-004 ginger; CHI-004 onion) |
| Not applicable / legitimate qualitative | 33 |
| Recipes with estimated time | 8 |
| Recipes with estimated yield | 5 |

---

## 4. Source traceability summary

| Result | Count | Notes |
|---|---:|---|
| HTTP 200 / usable | 44 | Includes 41 structured JSON-LD cards and 4 text-only pages |
| HTTP 403 / blocked | 2 | DHA-007, PUM-003 |
| Intermittent | 1 | JAC-007 |
| Source classification | 26 accessible; 18 conflicting; 1 outdated (CHI-008); 2 unavailable |
| Wayback | PUM-003 snapshot 2025-10-13; DHA-007 no recipe-page snapshot |

---

## 5. Outstanding issue report

| Area | Issue | Affected | Blocking decision/review |
|---|---|---|---|
| Category | `Dhal` vs approved `Parippu` | DHA-001…007 | P2-01 + R-13 |
| Identity | 5 links, 9 collisions, 3 candidates not formally disposed | Category workbooks | P2-02 |
| Provenance | Rice-note IDs wrong | Removed_Recipes note | P2-03 |
| CHI-004 | 11 source quantities in v3 only; onion unresolved | CHI-004 | P2-04 |
| Edition | CHI-008 current vs earlier edition | CHI-008 | P2-05 + R-12 |
| Quantity | POT-007 oil/leaves; PUM-007 tsp/tbsp; DHA-004 salt | POT-007, PUM-007, DHA-004 | P2-08 + R-1/2/3 |
| Quantity | BRI-002 curry leaves no amount | BRI-002 | P2-07 + R-5 |
| Quantity | JAC-004 ginger/salt | JAC-004 | P2-06 + R-6 |
| Quantity | 50 ranges / 26 size descriptors lack planning values | Multiple | P2-09 + R-10 |
| Yield | 5 assumed, 7 interpreted, CHI-003 4-vs-5 | 13 recipes | P2-10 + R-7/8/9 |
| Time | 8 discrepancies; passive time; JAC-008 | 8 recipes | P2-11 + R-4/11 |
| Time | JAC-004 12-hour presentation | JAC-004 | P2-11a |
| Portion | Factors unvalidated; linear salt/chilli/oil scaling | Age servings | P2-12 + N-1/N-2 |
| Source | DHA-007/PUM-003 unverified live | 2 recipes | P2-16 |
| Governance | Gate not confirmed | All | P2-13 |

---

## 6. Validation conclusion

- **Structural integrity:** PASS for the unchanged baseline.
- **Content correctness:** NOT ESTABLISHED. Numerous source conflicts are documented but unresolved.
- **Approval readiness:** FAIL. 6 of 17 owner decisions recorded 2026-12-09; 11 open and no specialist review recorded.
- **Import/schema readiness:** FAIL. Quantity schema is explicitly deferred; portion factors are unvalidated.
- **Phase 3 readiness:** NOT READY. No implementation work is authorised.

**Do not claim 100% validation.** The dataset is a well-documented, structurally sound evidence baseline with open approval gates — not an approved recipe dataset.

---

## 7. Recommended next steps

1. Owner records independent decisions: P2-13, P2-02, P2-03, P2-04, P2-16, plus the CHI-008 edition choice.
2. Owner engages a Sri Lankan recipe expert and a qualified nutrition reviewer.
3. Reviews return; owner records expert-gated decisions P2-01, P2-05, P2-06…P2-12.
4. Owner authorises correction batches A–H selectively (P2-14).
5. Apply only approved changes to a new versioned workbook; re-run this validation.
6. Owner authorises schema/import design (P2-15) only after batches close.
7. Re-issue the final validation and completion reports for sign-off.
