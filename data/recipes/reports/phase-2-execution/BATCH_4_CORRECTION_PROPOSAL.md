# Batch 4 — Approved Recipe Correction Batches (Proposal Only)

**Status:** PROPOSAL PREPARED - **0 changes authorised for application; 0 applied; no workbook created or modified.** P2-03 approved the direction of `CHG-DOC-001` only; P2-05 Alternative A closed `CHG-QTY-020` as no-change.
**Date:** 2026-12-08 · updated 2026-12-09
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` — SHA-256 `8c563c75…d6ff4` (unchanged)
**Change register:** [`CORRECTION_CHANGE_REGISTER.csv`](CORRECTION_CHANGE_REGISTER.csv) — 36 candidate/blocked entries
**Gate:** this batch cannot begin substantive modification until the relevant owner decisions and specialist reviews are recorded.

---

## 1. What this batch does and does not do

**Does:**

- consolidates every proposed correction into one register;
- assigns each a unique change ID;
- identifies affected recipe and ingredient IDs;
- preserves original values;
- records the proposed value only where evidence supports one;
- records source evidence and the expert review that is still required;
- records a blank owner-approval field and blank date;
- identifies downstream impacts;
- groups related changes into controlled batches;
- defines the workbook-protection and integrity-check procedure.

**Does not:**

- edit the master;
- merge CHI-004 v3;
- add, remove, rename or renumber a recipe;
- change any quantity, yield or time;
- create a corrected workbook;
- import data or design a schema;
- stage, commit or push Git changes.

---

## 2. Change-register summary

| Group | Entries | What they cover |
|---|---:|---|
| Documentation | 2 | Rice-note ID correction; removed-record rationale verification |
| Identity | 2 | Crosswalk metadata; candidate additions (blocked) |
| Category | 1 | Dhal → Parippu display mapping (blocked by R-13) |
| CHI-004 | 12 | 11 source-stated quantities (v3 only) + method-only onion (unresolved) |
| Quantity conflicts | 8 | POT-007, PUM-007, DHA-004, BRI-002, JAC-004, CHI-008 |
| Time | 5 | BRI-003, POT-005, JAC-008, passive-time metadata, JAC-004 flag |
| Yield | 4 | CHI-003 conflict; interpreted/assumed basis flags; metadata restoration |
| Schema/import | 2 | Quantity schema and min/max/size fields (deferred) |
| **Total** | **36** | |

**Status counts:**

| Status | Entries | Meaning |
|---|---:|---|
| Proposed — not approved | 8 | Evidence supports a change, but no application approval exists |
| Proposed — direction approved, application not authorised | 1 | `CHG-DOC-001` (P2-03); requires P2-14 |
| Proposed — v3 only, not merged | 11 | Source-stated CHI-004 quantities remain in the separate v3 artifact |
| Blocked — awaiting expert review | 10 | No value can be chosen until R-1…R-10 return |
| Closed — no change | 1 | `CHG-QTY-020`: CHI-008 combined row retained under P2-05 A |
| Blocked — no value proposed | 1 | Candidate additions only; no change permitted |
| Unresolved — no value proposed | 2 | CHI-004 onion; BRI-002 curry leaves |
| Deferred — blocked by P2-09/P2-15 | 1 | Import min/max/size fields |
| Deferred — no design approved | 1 | Final quantity schema |

---

## 3. Corrections that have evidence but still need approval

These are the only entries with a concrete proposed value. None is authorised for application. P2-03 approved the **direction** of `CHG-DOC-001`; the workbook edit still requires P2-14. P2-05 Alternative A closed `CHG-QTY-020` with no change.

| Change ID | Recipe / field | Original | Proposed | Evidence | Gate |
|---|---|---|---|---|---|
| CHG-DOC-001 | Removed_Recipes rice note | `CHI-004, PUM-002, PUM-003, PUM-007` | `CHI-003, PUM-003, PUM-004, PUM-007` | Active rice rows verified | **P2-03 direction approved 2026-12-09; P2-14 application required** |
| CHG-TIME-001 | BRI-003 total time | 45 | 30 | Live card total 30 | Owner + P2-11 time policy |
| CHG-TIME-002 | POT-005 prep / total | 10 / 25 | 5 / 20 | Live card prep 5 / total 20 | Owner + P2-11 time policy |
| CHG-CAT-001 | Dhal display label | `Dhal` source label | Display `Parippu`; keep source `Dhal` | Approved category + R-13 pending | R-13 then owner (P2-01) |

**CHI-004 v3 (11 entries):** the proposed values are source facts, but they live in the separate approved v3 artifact. They must not be merged into the authoritative master without a separate owner authorisation. The method-only onion remains unresolved (CHG-QTY-012).

**Metadata proposals:** yield-basis flags, passive-time fields, restored `Source_Yield_Text`/`Yield_Basis` fields, and import min/max/size fields are transparency/schema proposals. They do not change a recipe value, but they still require owner approval and (for schema) P2-15.

---

## 4. Corrections blocked by expert review

Do not choose a value for these until the named review returns.

| Change ID | Recipe | Conflict | Blocks on |
|---|---|---|---|
| CHG-QTY-013 | POT-007 | Coconut oil 6 tbsp (list) vs 4 tbsp + extra (method) | R-1 |
| CHG-QTY-014 | POT-007 | Curry leaves 4–5 (list) vs 5–8 (method) | R-1 |
| CHG-QTY-015 | PUM-007 | Teaspoons (card) vs tablespoons (prose) across 10 rows | R-2 |
| CHG-QTY-016 | DHA-004 | Salt 1 tsp (card) vs prior ½ tsp variant | R-3 |
| CHG-QTY-017 | BRI-002 | Curry leaves with no source amount | R-5 |
| CHG-QTY-018 | JAC-004 | Ginger method-only, no amount | R-6 |
| CHG-QTY-019 | JAC-004 | Salt `to taste` vs method ~¾ tsp | R-6 |
| CHG-QTY-020 | CHI-008 | Combined `to taste` vs earlier salt + ½ tsp pepper | Owner edition choice + R-12 |
| CHG-TIME-003 | JAC-008 | Card 25/25/no cook vs current 25/10/35 vs method ~41–43 | R-4 |
| CHG-YLD-001 | CHI-003 | Card yield 4 vs nutrition panel 5 | R-9 |
| CHG-ID-002 | Candidates | PAR-001, PAR-002, POL-001 | P2-02 / curator |

**No amount is invented for BRI-002, JAC-004 ginger, CHI-004 onion, or any range endpoint.**

---

## 5. Controlled correction-batch design

Each batch is separately approvable. Approval of one batch must not be treated as approval of another.

| Batch | Scope | Candidate change IDs | Prerequisites |
|---|---|---|---|
| A — Provenance | Rice-note correction; removed-record rationales | CHG-DOC-001, CHG-DOC-002 | P2-03 recorded; P2-14 authorisation; cuisine expert for rationales |
| B — Identity | Crosswalk metadata; candidate policy | CHG-ID-001, CHG-ID-002 | P2-02 recorded; P2-14 authorisation |
| C — Category display | Dhal → Parippu display-only crosswalk | CHG-CAT-001 | P2-01 + R-13 |
| D — CHI-004 | 11 quantities in v3; onion disposition | CHG-QTY-001…012 | P2-04; owner + expert for onion |
| E — Quantities | POT-007, PUM-007, DHA-004, BRI-002, JAC-004 (CHI-008 entry closed) | CHG-QTY-013…019 | P2-06/07/08; R-1/2/3/5/6; R-12 not required |
| F — Time | BRI-003, POT-005, JAC-008, passive-time metadata, JAC-004 flag | CHG-TIME-001…005 | P2-11, P2-11a; R-4/R-11 |
| G — Yield | CHI-003, interpreted/assumed basis flags, metadata restoration | CHG-YLD-001…004 | P2-10; R-7/8/9 |
| H — Schema/import | Quantity schema, min/max/size fields | CHG-META-001…002 | P2-14 closes; P2-15 |

**Recommended order:** A and B (documentation/identity) can follow the owner's independent decisions; D and C follow their specific approvals; E, F, G wait for expert review; H last.

---

## 6. Workbook-protection procedure (only after explicit approval)

1. **Record the approval:** owner name, date, batch ID, exact change IDs, and explicit statement that this batch is authorised.
2. **Preserve the original:** never overwrite `Sri_Lankan_Recipes_Master_Final.xlsx`.
3. **Create a new version:** e.g. `Sri_Lankan_Recipes_Master_Final_v4_<batch>.xlsx` under a new versioned path.
4. **Apply only the approved change IDs:** no incidental edits, formatting changes or row reordering.
5. **Maintain a change log:** one row per applied change with original, proposed, source, expert evidence, owner approval, date and applier.
6. **Verify structure:** six worksheets in original order; 745 rows × 37 columns in `All_Recipes_ML_Dataset`; 47 recipe IDs; 744 ingredient IDs; 47 unique names and URLs; no duplicate IDs.
7. **Verify unaffected rows:** compare every row outside the approved change set; require zero differences.
8. **Verify formulas/formatting:** portion formulas, sheet order, headers, column widths and filters preserved unless the approved batch explicitly changes them.
9. **Generate SHA-256** for the new workbook and record it.
10. **Produce before/after reconciliation** and an integrity report.
11. **Retain rejected/deferred proposals** in the audit trail; do not delete them.
12. **Do not import** the workbook into PostgreSQL; no schema work occurs in this batch.

**No new workbook has been created because no batch is approved.**

---

## 7. Change-log template

| Field | Required content |
|---|---|
| Change ID | e.g. CHG-TIME-001 |
| Batch | e.g. F — Time |
| Recipe ID | e.g. BRI-003 |
| Ingredient ID | blank for recipe-level field |
| Field | e.g. `Total_Time_Min` |
| Original value | exact prior value |
| Proposed value | exact approved value |
| Unit | exact unit |
| Source evidence | URL, capture date, quoted text |
| Expert review | reviewer, date, answer, confidence |
| Owner approval | name, date, approval wording |
| Reason | why the change is necessary |
| Downstream impact | quantities, yield, time, category, portion, nutrition |
| Applied by / date | who applied it |
| Verification | row-level check result |
| New workbook SHA-256 | hash after application |

---

## 8. Batch 4 status

| Criterion | Status |
|---|---|
| Consolidated correction proposal | Complete |
| Unique change ID per entry | Complete (36) |
| Affected recipe/ingredient IDs | Recorded |
| Original value preserved | Recorded |
| Proposed value | Only where evidence supports it |
| Source evidence | Recorded |
| Expert recommendation | Blank/pending; not fabricated |
| Owner approval | **Blank — none** |
| Downstream impact | Recorded |
| Controlled batch grouping | Complete (A–H) |
| Workbook modified | **No** |
| New workbook created | **No** |
| Change log populated | Template only |
| Integrity verification | Not applicable yet |

**Batch 4 remains blocked. No substantive modification is authorised.**
