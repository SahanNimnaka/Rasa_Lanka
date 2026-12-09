# Final Recipe Data Validation Report

**Status:** **FINAL OWNER-DIRECTED VALIDATION — STRUCTURAL VALIDATION PASSED; EXPERT/NUTRITION APPROVAL NOT COMPLETED BY OWNER DIRECTION.**
**Date:** 2026-12-09
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`
**SHA-256:** `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` (re-verified unchanged)
**Validation target:** the 47-recipe / 744-row master and the Phase 2 evidence package.
**Final workbook:** `data/recipes/Sri_Lankan_Recipes_Master_Final_CHI004_Phase2_Final_v4.xlsx`
**Final workbook SHA-256:** `8BEC448322776145AFE342E06D62BA574C56DF1F5866C2B2494ED5187F0A98B8`
**Result:** the existing dataset is finalized as a preserved, versioned review workbook. It is structurally validated and not presented as expert-validated or nutrition-validated. No recipe is claimed as approved for external-expert review.

**Owner direction:** The project owner directed the team to proceed with the existing 47-recipe dataset and collected evidence without waiting for external reviewers. This direction does not create expert validation or approve invented/corrected values. At the time of this report it did not authorize Phase 3, import, schema or application work; a later separate Step 2 authorization covers empty schema implementation only.

> **Later authorization clarification (2026-12-09):** Phase 3 technical planning, M1, and the separately authorized Step 2 database schema implementation were authorized after this report. The empty schema does not alter source values, approve corrections, or authorize recipe import, content release, or expert/nutrition claims.

---

## 1. Scope and method

This report consolidates the Batch 5 validation and applies it to the final Phase 2 deliverables. It checks the seven required areas:

- **A** — recipe identity
- **B** — categories
- **C** — ingredient records
- **D** — quantities and units
- **E** — yield and time
- **F** — portion calculations
- **G** — approval and traceability

**Method:** read-only reopen of the workbook; SHA-256 recomputation; independent recount of worksheets, rows, columns, IDs, names and URLs; blank-cell audit of key columns; required/optional audit; quantity-class accounting; formula-cell inventory; cross-check against the five evidence deliverables, the source ledger and the owner/expert trackers.

**Limits:** this is not a line-by-line re-reading of all 744 ingredient rows against every source page. The evidence package records 131 row-level issues and 211 register entries; only the named conflicts and the structural invariants were re-verified in this pass. Do not describe the dataset as “100% validated.”

---

## 2. Baseline verification

| Check | Result | Verdict |
|---|---|---|
| Workbook readable, unchanged hash | `8c563c75…d6ff4` | PASS |
| Worksheets | 6 in original order | PASS |
| Main dataset dimensions | 745 × 37 (1 header + 744 data rows) | PASS |
| Unique recipe IDs | 47 | PASS |
| Unique recipe names | 47 | PASS |
| Unique source URLs | 47 | PASS |
| Unique ingredient IDs | 744 | PASS |
| Key audited columns blank | 0 blanks in `Recipe_ID`, `Recipe_Name`, `Main_Ingredient`, `Ingredient_ID`, `Ingredient_Name`, `Original_Quantity`, `Original_Unit`, `Required_or_Optional`, `Source_URL`, `Source_Title`, `Data_Quality_Status`, `Total_Time_Min`, `Source_Yield_People` | PASS |
| Required/optional flags | 718 Required / 26 Optional; no blanks | PASS |
| Formula cells | 4,836 retained | PASS |
| Master modified by Phase 2 | No | PASS |

---

## 3. Area-by-area validation

### A. Recipe identity — **PARTIAL**

| Check | Result |
|---|---|
| Every active recipe has a unique stable ID | PASS — 47 unique |
| Names and source references traceable | PASS — 47 unique names and URLs |
| Jackfruit/Polos subtype handling | PASS — all 8 Polos/Kos-named recipes remain under `Jackfruit`; no new category |
| Identity crosswalk approved | **FAIL** — 5 duplicate links, 9 same-ID collisions and 3 candidates are documented but not approved (P2-02) |
| No merge/add/rename/renumber applied | PASS — none applied |

**Verdict:** active-master identity structure passes; the cross-workbook disposition is unresolved.

### B. Categories — **FAIL**

| Check | Result |
|---|---|
| Six approved customer-facing categories | `Brinjal`, `Chicken`, `Jackfruit`, `Parippu`, `Potato`, `Pumpkin` are approved |
| Source labels preserved | PASS — source still uses `Dhal` |
| `Dhal` → `Parippu` display mapping applied/approved | **FAIL** — proposal only; P2-01 gated by R-13 |
| Exactly one main category per active recipe | PASS — one `Main_Ingredient` per row |

**Verdict:** the approved category set and the source label do not yet reconcile. No category text has been edited, which is correct for provenance but blocks category closure.

### C. Ingredient records — **PARTIAL**

| Check | Result |
|---|---|
| Unique, non-blank ingredient IDs | PASS — 744 |
| Required vs optional distinguished | PASS — 718/26, no blanks |
| Original ingredient wording preserved | PASS — master unchanged |
| Unsupported additions/deletions | PASS — none applied |
| CHI-004 source quantities complete in the master | **FAIL / deferred** — 11 quantities exist only in the separate v3 artifact; method-only onion remains unresolved |
| BRI-002 and JAC-004 missing/ambiguous amounts | **OPEN** — 2 unresolved rows |

**Verdict:** structural integrity passes; completeness for CHI-004 and two source gaps is unresolved.

### D. Quantities and units — **PARTIAL**

| Check | Result |
|---|---|
| `Original_Quantity` preserved | PASS — 744 non-blank |
| `Original_Unit` preserved | PASS — 744 non-blank; qualitative rows use `-` |
| Quantity classes accounted | 625 numeric/fraction · 50 ranges · 26 size/length · 24 “to taste” · 13 “unspecified” · 6 “as needed” |
| Ranges not silently reduced | PASS — 50 range rows retain both endpoints |
| Qualitative values not converted | PASS — `to taste`/`as needed` retained |
| Unspecified values identified | PASS — 13 rows; 11 recovered in CHI-004 v3; 2 unresolved |
| Unsupported conversions/invented amounts | PASS in the master — none applied |
| Approved per-person quantities exist | **FAIL** — `Approved_Quantity_Per_Person` is `Pending expert validation` on all 744 rows |

**Quantity conflict verdicts:**

| Conflict | Status |
|---|---|
| POT-007 oil 6 tbsp (list) vs 4 tbsp + extra (method); curry leaves 4–5 vs 5–8 | Blocked — R-1 |
| PUM-007 card teaspoons vs prose tablespoons (~3×) | Blocked — R-2 |
| DHA-004 salt 1 tsp vs prior ½ tsp; water ½–1 cup | Blocked — R-3 |
| BRI-002 curry leaves with no amount | Unresolved — R-5 |
| JAC-004 method-only ginger; salt to taste vs ~¾ tsp method | Blocked — R-6 |
| CHI-008 combined “to taste” vs earlier salt + ½ tsp pepper | Blocked — P2-05 + R-12 |

**Verdict:** evidence preservation passes; there is no approved quantity set and several conflicts remain open.

### E. Yield and time — **FAIL**

| Check | Result |
|---|---|
| Source-stated vs assumed vs interpreted yields distinguished | **PARTIAL** — 34 source-stated / 5 assumed / 7 interpreted / 1 conflict, but the basis is mainly in reports, not a dedicated workbook field |
| Yield basis documented | **PARTIAL** — `Source_Yield_People` populated; prior `Yield_Basis`/`Source_Yield_Text` fields absent |
| Prep/cook/total reconciled | **FAIL** — 8 discrepancies remain |
| Estimated times labelled | **PARTIAL** — `Time_Average.Time_Basis` and row-level `Data_Quality_Status` flags exist, but `Total_Time_Min` is a formula (`=prep+cook`) that cannot represent a source total with passive time |
| Passive-time handling | **PARTIAL** — documented, not represented in fields |
| JAC-004 12-hour presentation | **FAIL (presentation)** — value correct; no unattended/slow-cooker flag |

**Time discrepancies:** BRI-003 45 vs 30 · BRI-005 35 vs 45 · CHI-001 55 vs 85 · DHA-001 15 vs 35 · JAC-008 35 vs 25 · POT-003 40 vs 55 · POT-005 10/25 vs 5/20 · POT-007 65 vs 80.

**Yield issues:** 5 assumed (BRI-005, DHA-003, CHI-001, CHI-007, POT-005), 7 interpreted (BRI-001, BRI-006, BRI-007, JAC-006, JAC-007, DHA-006, POT-008), 1 conflict (CHI-003 card 4 vs nutrition panel 5).

**Verdict:** no approved yield/time policy; time claims cannot be released as validated.

### F. Portion calculations — **FAIL / RISK**

| Check | Result |
|---|---|
| Only validated factors used | **FAIL** — factors provisional; N-1/N-2 unanswered |
| Nutrition limitations documented | PASS (documentation) |
| Ingredient-specific scaling rules | **FAIL** — one factor applied to every numeric row, including salt, chilli and oil |
| Unvalidated values not presented as approved | **PARTIAL / RISK** — `Approved_Quantity_Per_Person` is a placeholder, but 651 rows carry live age-portion formulas derived from calculated quantities and unapproved yields |
| Calculator implemented | **No** — explicitly out of scope |

**Verdict:** the age/portion feature must remain hidden. Linear salt/chilli/oil scaling is not defensible for children without nutrition review.

### G. Approval and traceability — **FAIL**

| Check | Result |
|---|---|
| Every substantive correction has a unique change ID | PASS (proposal) — 36 IDs |
| Required specialist reviews recorded | **FAIL** — 0 of 15 required (R-12 not required) |
| Owner approval recorded | **FAIL** — 6 of 17 recorded (2026-12-09); 11 open |
| Source references retained | PASS — 47 URLs, 47 titles |
| Rejected/deferred changes traceable | PASS (proposal) — statuses recorded |
| Applied-change log | **N/A** — no change applied |

**Verdict:** the dataset has no release approval trail. Six owner dispositions are recorded, but 11 decisions and all required specialist reviews remain open. Recommendations are documented as recommendations and are not approvals.

---

## 4. Quantitative summary

| Measure | Value |
|---|---:|
| Active recipes | 47 |
| Ingredient rows | 744 |
| Unique ingredient IDs | 744 |
| Source-stated yields | 34 |
| Assumed yields | 5 |
| Interpreted yields | 7 |
| Yield conflicts | 1 |
| Time discrepancies | 8 |
| Rows with a quantity issue | 131 |
| Issue-register entries | 211 |
| Issues verified | 27 |
| Issues proposed | 111 |
| Issues requiring expert validation | 37 |
| Unresolved issues | 3 |
| Not applicable / legitimate qualitative | 33 |
| Owner decisions recorded | **6 of 17** (2026-12-09) |
| Specialist reviews recorded | **0 of 15 required** (R-12 not required) |
| Recipes approved | **0 of 47** |
| Changes applied | **0** |

---

## 5. Source traceability

| Result | Count |
|---|---:|
| HTTP 200 / usable | 44 |
| HTTP 403 / blocked | 2 (DHA-007, PUM-003) |
| Intermittent | 1 (JAC-007) |
| Source classification | 26 accessible · 18 conflicting · 1 outdated (CHI-008) · 2 unavailable |
| Wayback | PUM-003 snapshot 2025-10-13; DHA-007 has no recipe-page snapshot |
| Recapture performed | **No** — P2-16 not approved |

All 47 rows retain a source URL and title. Two records lack current live-page evidence and cannot be signed off without recapture or a named exclusion.

---

## 6. Release verdict

| Readiness dimension | Verdict |
|---|---|
| Structural integrity | **PASS** |
| Source preservation | **PASS** (unchanged master) |
| Content correctness | **NOT ESTABLISHED** — documented conflicts remain unresolved |
| Category closure | **FAIL** — P2-01/R-13 |
| Quantity completeness | **PARTIAL** — 3 unresolved, CHI-004 v3 separate |
| Yield/time release | **FAIL** — 8 discrepancies, unapproved policy |
| Portion/age release | **FAIL / RISK** — unvalidated factors and linear salt/chilli/oil scaling |
| Approval traceability | **FAIL** — 6 of 17 decisions recorded, 0 specialist reviews |
| Schema implementation | **Completed separately under Step 2** — empty tables only; no source rows |
| Recipe import readiness | **FAIL** — P2-15 import authorization and data gates remain open |
| Phase 3 readiness | **NOT READY** |

**Conclusion:** the dataset is a structurally sound, well-documented evidence baseline. It is **not** an approved recipe dataset and must not be described as fully validated, release-ready or import-ready.

---

## 7. Required actions before re-validation

1. Owner confirms P2-13 and records the independent decisions.
2. Named recipe expert answers R-1…R-11 and R-13 (R-12 not required); named nutrition reviewer answers N-1…N-3.
3. Owner records the expert-gated decisions and either completes or excludes DHA-007/PUM-003.
4. Owner approves specific correction batches; changes are applied only to a new versioned workbook.
5. This validation is re-run against the new workbook, including row-level unchanged-row comparison.
6. `APPROVED_RECIPE_INVENTORY.md` is reissued with actual approvals and exclusions.
7. The empty Step 2 schema is already implemented. Only after the evidence and owner gates close may recipe import design or import itself be considered.

**Current status: RELEASE NOT AUTHORISED.**
