# Deliverable 5 — Consolidated Decision and Expert-Review Register

**Status:** Historical evidence compilation; current status is controlled by `../PHASE_2_DECISION_REGISTER.md`. **No item is approved as released data.** A recommendation is not an approval.
**Snapshot note:** The 2026-12-08 table below and its original 6-of-17 update are retained as dated evidence, not current disposition counts. The current Phase 2 decision register records owner dispositions through P2-16; expert and nutrition reviews remain 0, and no recipe is approved for release.
**Date:** 2026-12-08
**Authoritative source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75…d6ff4`)
**Supersedes nothing:** this consolidates `PHASE_2_DECISION_REGISTER.md` (P2-01…P2-15) with the new 2026-12-08 live-source evidence. The original register remains the controlled source; this document adds evidence references and review routing.

---

## 1. How to use this register

1. Each row is a **decision**, not a task. It closes only when a **named approver** records a dated decision.
2. “Recommendation” is the evidence-based proposal; it is **not** an approval and authorises no edit.
3. Decisions are grouped by authority: **Project owner (O)**, **Sri Lankan recipe expert (R)**, **Nutrition reviewer (N)**.
4. No recipe data, identity, yield, time, schema or import change may happen while the relevant gate is open.
5. Every disposition must preserve source wording, source units and source references (DATA-11).

---

## 2. Approval authorities and gates

| Authority | Code | Scope |
|---|---|---|
| Project owner | O | Scope, identity dispositions, master versions, schema/import, governance, sign-off |
| Sri Lankan recipe expert | R | Authenticity, units, list-vs-method conflicts, ranges, yield/time realism |
| Nutrition reviewer / dietitian | N | Age/portion factors, salt/spice/oil per serving, rounding and safety |

**Hard stop:** no substantive master edit, no CHI-004 v3 merge, no import or schema work, and no Git commit/push until the owner records decisions and the expert/nutrition reviews are complete.

---

## 3. Consolidated decisions P2-01 … P2-15

Status legend: **Open** = awaiting a decision; **Blocking** = prevents approval of the named records; **Deferred** = explicitly out of scope this task.

| ID | Decision | New evidence this pass | Recommendation (not approval) | Authority | Status | Evidence |
|---|---|---|---|---|---|---|
| **P2-01** | Map source category `Dhal` (7 recipes) to customer-facing `Parippu`? | 7 Dhal recipes, 18 register issues; several names already say Parippu. No new conflict. | Keep raw source label `Dhal`; approve a **display-only** Dhal→Parippu mapping. Do not edit source text. | O (R confirms term) | Open; blocks category close | `02_…` §2.1 |
| **P2-02** | Disposition of cross-workbook identity: 5 duplicates, 9 same-ID collisions, 3 variations. | Original category binaries absent from `source-copies/`; JSON exports available. 3 exact Brinjal duplicates, 2 shifted Potato duplicates confirmed. | Retain all 47; **link** the 5 duplicates; keep the 9 collisions distinct; treat PAR-001/002, POL-001 as candidates only. | O + R (curator) | Open; blocks any add/merge | `02_…` §3, `RECIPE_IDENTITY_MAPPING.xlsx` |
| **P2-03** | Disposition of 12 removed entries and the erroneous rice note. | Rice-bearing active rows are CHI-003, PUM-003, PUM-004, PUM-007. Note wrongly names CHI-004 and PUM-002. | Keep entries/history; correct the note's IDs only in an approved provenance update. | O (R for rationales) | Open; blocks reuse of removed list | `02_…` §4 |
| **P2-04** | Reconcile approved CHI-004 v3 with the master. | All 11 `unspecified` quantities confirmed on live card; method-only onion still missing; v3 removes unvalidated age formulas. | Keep both artifacts; **do not merge**. Decide separately whether a future master version incorporates v3. | O | Open; merge needs separate authorisation | `03_…` §3.1, `CHI-004_APPROVED_CHANGE_LOG_v3.md` |
| **P2-05** | CHI-008 authoritative source edition and salt/pepper representation. | Cited URL now redirects to The Cook Up edition; current card combines “salt and black pepper, to taste”; earlier edition separated salt + ½ tsp pepper. | Keep combined master row until edition chosen; then R documents any supported split. | O + R | Blocking for CHI-008 | `01_…` §5, `03_…` §3.2 |
| **P2-06** | JAC-004 salt capture and method-only ginger. | Live: salt “to your taste”; method adds ~½ tsp then ~¼ tsp; ginger only in method, unmeasured. 12 h time confirmed correct. | Keep `to taste`; record method salt as method evidence; owner decides whether to keep ginger row; R may supply expert amount. | O + R | Blocking for JAC-004 | `03_…` §3.3, `04_…` §3.3 |
| **P2-07** | Disposition unresolved `unspecified` and grouped qualitative items. | BRI-002 curry leaves still unquantified live; DHA-006 grouped garnish optional; 24 “to taste” + 6 “as needed” are legitimate. | Keep source text; exclude unresolved from scaling; R may supply expert-marked amount. CHI-004 onion handled under P2-04. | R (O for new rows) | Open; affected recipes under review | `03_…` §3.7, §4 |
| **P2-08** | Other documented quantity/source conflicts. | POT-007 oil 6 tbsp (list) vs 4 tbsp + extra (method), curry leaves 4–5 vs 5–8; PUM-007 tsp vs tbsp across ~10 rows; DHA-004 salt 1 tsp vs prior ½ tsp variant, water ½–1 cup. | Retain both statements and exact units; **R decides** the intended value; O approves any change. | R + O | Open; blocks affected recipes | `03_…` §3.4–3.6 |
| **P2-09** | Resolve 50 ranges and 26 size/length descriptions. | 50 ranges retained both endpoints; 7 are main-ingredient ranges; PUM-001 is a 1 lb→450–500 g publisher conversion. | Retain exact string/unit; R sets any planning value; no endpoint/midpoint selection without approval. | R (O for value changes) | Blocking for scaled quantities | `03_…` §3.8 |
| **P2-10** | Accept 5 assumed + 7 interpreted yields; resolve CHI-003 4-vs-5; side-dish policy. | 34 source-stated, 5 assumed, 7 interpreted, 1 conflict (CHI-003). BRI-003 “4 portions” now verified; BRI-006/JAC-006 midpoints; POT-008/DHA-006 side-dish choices. | Keep bases distinct; flag interpreted/assumed; record min/max; **R confirms**, O decides side-vs-main and CHI-003 value. | R + O | Blocking for yield/scaling | `04_…` §2 |
| **P2-11** | Cooking/prep time policy and the time discrepancies. | 8 discrepancies: BRI-003 −15; BRI-005 +10; CHI-001 +30; DHA-001 +20; JAC-008 −10; POT-003 +15; POT-005 −5/−5; POT-007 +15. Five are passive/step time. | Adopt source-total + active + passive fields; keep active values; fix BRI-003, POT-005; R decides JAC-008 (a/b/c). | R + O | Blocking for time claims | `04_…` §3, §6 |
| **P2-11a** | JAC-004 12-hour slow-cook presentation. | Confirmed 10/720/730; 20–30 min thickening finish. | Flag as unattended/slow-cooker; exclude from time averages or add hands-on field. No value change. | O | Open; presentation only | `04_…` §3.3 |
| **P2-12** | Validate age factors and ingredient-specific application. | 44 v2 age formulas already removed from CHI-004 v3 as unvalidated. Arithmetic matched 651 values but no nutrition approval. | Do not use for customer-facing servings; **N** validates factors, salt/spice/oil and rounding. | N + O | Blocking for age-based servings | `CHI-004_APPROVED_CHANGE_LOG_v3.md` |
| **P2-13** | Define recipe approval authority and release gate. | Evidence package now complete for review; approvers not yet formally named. | Require source verification + independent R review + N where relevant + O sign-off + immutable history before “approved/active.” | O | Needed to close governance | `00_README.md` §5 |
| **P2-14** | Approve any substantive corrections after review. | This package proposes but applies nothing. | Keep proposals in review artifacts; request a separate explicit approval per correction batch. | O | Required before any edit | This register |
| **P2-15** | When quantity schema / import design may begin. | DATA-11 defers final DB/API quantity design; no import authorised. | Complete evidence disposition and obtain explicit authorisation before schema/import work. | O | Deferred | DATA-11 |

---

## 4. Specialist-review queue

These items **cannot be closed by the project owner alone**. They need the named specialist, and the decision must be recorded with a date.

### 4.1 Sri Lankan recipe expert (R)

| # | Recipe(s) | Question the expert must answer | Evidence |
|---|---|---|---|
| R-1 | POT-007 | Is the intended oil 6 tbsp (list) or 4 tbsp + extra (method)? Curry leaves 4–5 or 5–8? | `03_…` §3.4 |
| R-2 | PUM-007 | Do the spice rows mean teaspoons (card) or tablespoons (visible prose)? This changes scale ~3×. | `03_…` §3.5 |
| R-3 | DHA-004 | Is salt 1 tsp (card) or the prior ½ tsp body-text variant? Is water a fixed ½ cup with 1-cup adjustment? | `03_…` §3.6 |
| R-4 | JAC-008 | Choose (a) card 25 total, (b) current 25/10/35 flagged, or (c) method ~16–18 cook / ~41–43 total. | `04_…` §3.4 |
| R-5 | BRI-002 | Typical curry-leaf amount for this dish (recorded expert-supplied, not source). | `03_…` §3.7 |
| R-6 | JAC-004 | Keep method-only ginger? Typical amount if kept? | `03_…` §3.3 |
| R-7 | 7 interpreted yields | Confirm BRI-006 3.5, JAC-006 7, POT-008 3.5, DHA-006 4, BRI-001 2.5, BRI-007 4.5, JAC-007 5.5. | `04_…` §2.2 |
| R-8 | 5 assumed yields | Confirm BRI-005, DHA-003, CHI-001, CHI-007, POT-005 using a consistent main-ingredient-per-person basis. | `04_…` §2.2 |
| R-9 | CHI-003 | Yield 4 (card) or 5 (nutrition panel)? | `04_…` §2.2 |
| R-10 | 7 main-ingredient ranges | Set any single planning value (BRI-005, BRI-007, PUM-001, PUM-007, JAC-003, JAC-007, JAC-008). | `03_…` §3.8 |
| R-11 | Passive-time cases | Confirm the passive/step time and whether total should include it (BRI-005, CHI-001, DHA-001, POT-003, POT-007). | `04_…` §3.2 |
| R-12 | CHI-008 | If the earlier edition is chosen, is a salt/½-tsp-pepper split authentic for this dish? | `03_…` §3.2 |
| R-13 | Dhal→Parippu | Confirm the term mapping is correct and acceptable to a Sri Lankan audience. | `02_…` §2.1 |

### 4.2 Nutrition reviewer / dietitian (N)

| # | Item | Question | Evidence |
|---|---|---|---|
| N-1 | Age/portion factors | Validate the factors and their ingredient-specific application; define rounding and safety limits. | P2-12 |
| N-2 | Salt/spice/oil per serving | Assess whether salt, chilli and oil levels are appropriate per serving, especially where quantities are “to taste”. | `03_…` §3 |
| N-3 | Recipe-level nutrition | Confirm whether nutrition values are in scope at all; none are asserted in this package. | `00_README.md` §7 |

### 4.3 Project owner (O)

| # | Item | Decision | Evidence |
|---|---|---|---|
| O-1 | Dhal→Parippu | Approve display-only mapping (P2-01). | `02_…` §2.1 |
| O-2 | Identity | Approve 5 links / 9 collisions / 3 candidates (P2-02). | `02_…` §3 |
| O-3 | Removed note | Approve correction of the rice-note IDs (P2-03). | `02_…` §4 |
| O-4 | CHI-004 v3 | Decide future handling; do not merge now (P2-04). | `03_…` §3.1 |
| O-5 | CHI-008 edition | Choose authoritative edition (P2-05). | `01_…` §5 |
| O-6 | JAC-004 ginger | Keep/remove method-only row (P2-06). | `03_…` §3.3 |
| O-7 | Side-dish policy | Main vs side yield for POT-008, DHA-006 (P2-10). | `04_…` §2.2 |
| O-8 | Time policy | Approve source-total + passive fields; JAC-004 presentation (P2-11, P2-11a). | `04_…` §6 |
| O-9 | Governance | Name approvers and release gate (P2-13). | This register §2 |
| O-10 | Change batches | Approve each correction batch and any schema/import start (P2-14, P2-15). | This register |

---

## 5. What is already settled (evidence, not approval)

These are **evidence findings**, confirmed 2026-12-08, that do not need further source investigation — only a decision:

| Finding | Status |
|---|---|
| All 47 active IDs, names and URLs are unique | Confirmed |
| 44/47 sources accessible; 2 blocked (403); 1 intermittent | Confirmed |
| CHI-004: all 11 `unspecified` quantities are on the live card | Confirmed; change not applied |
| JAC-004: 10/720/730 is source-stated and correct | Confirmed; no change needed |
| BRI-003: source total 30, master 45 | Confirmed conflict |
| POT-005: source prep 5 / total 20, master 10 / 25 | Confirmed conflict |
| PUM-007: card tsp vs prose tbsp | Confirmed conflict |
| POT-007: oil and curry leaves list-vs-method | Confirmed conflict |
| DHA-004: 1 tsp salt on card; ½ tsp prior variant | Confirmed conflict |
| The removed-recipes rice note names 2 wrong IDs | Confirmed documentation error |
| CHI-003: card 4 vs nutrition panel 5 | Confirmed source conflict |

Everything else in the 211-issue register remains `Proposed`, `Expert validation required`, `Unresolved` or `Not applicable`. None is approved.

---

## 6. Recommended decision order

To unblock the most records with the fewest decisions:

1. **O-1, O-2, O-3** — category and identity closure (unblocks six-category sign-off).
2. **R-1, R-2, R-3, R-6, R-9** — the five named quantity/yield conflicts.
3. **O-5, O-4** — CHI-008 edition and CHI-004 v3 handling.
4. **R-7, R-8, R-10, O-7** — yields, assumptions and ranges.
5. **R-4, R-11, O-8, P2-11a** — time policy and the 8 time discrepancies.
6. **N-1..N-3, P2-12** — nutrition and age factors (last, because they depend on settled quantities).
7. **O-9, O-10, P2-14, P2-15** — governance, then any approved change batch or schema/import start.

---

## 7. Stop gate

**Historical evidence register.** Phase 2 existing-dataset preservation and structural validation is formally approved 2026-12-09; expert/nutrition and broader recipe-release approvals remain separate.

Do not:
- edit the authoritative master or any recipe record;
- merge `Sri_Lankan_Recipes_Master_Final_CHI004_Approved_v3.xlsx`;
- add, merge, rename or renumber identities;
- start schema, import, application or AI-training work;
- stage, commit or push Git changes.

until the decisions above are recorded with a **named approver and date**, and the owner explicitly authorises the corresponding change batch.

The evidence is complete and internally consistent. The remaining work is **decision, not investigation** — except the two blocked sources (DHA-007, PUM-003), which need a re-capture method before they can be signed off.
