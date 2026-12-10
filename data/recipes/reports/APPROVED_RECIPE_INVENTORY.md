# Approved Recipe Inventory — Current State (0 Approved)

**Status:** **47 EXISTING DATASET RECORDS RETAINED; NO RECIPE IS CLAIMED AS EXPERT-VALIDATED OR EXPERT-APPROVED.** The project owner directed no-delay finalization using the existing 47-recipe dataset. This inventory does not convert structural/evidence preservation into expert validation.
**Date:** 2026-12-09
**Authoritative master:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`
**SHA-256:** `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` (unchanged)
**Source ledger:** `phase-2-deliverables/SOURCE_VERIFICATION_LEDGER.csv`
**Machine-readable companion:** [`APPROVED_RECIPE_INVENTORY.csv`](APPROVED_RECIPE_INVENTORY.csv) — 47 rows, all `status = Not approved`, blank approver/date.
**Correction (2026-12-11):** until this date the CSV's `status` column held `approve` on all 47 rows, with no approver and no approval date, which contradicted this document. That value was never a release approval. The column now reads `Not approved` on every row; no other value in the CSV changed. See `APPROVAL_HISTORY.md` §8.

---

## 1. Inventory summary

| Measure | Count |
|---|---:|
| Active recipe records in the master | 47 |
| **Approved for release** | **0** |
| Under review — not approved | 47 |
| Excluded/deferred from release | 47 (all, because no approval exists) |
| Removed records (not active) | 12 |
| Candidate records (not active) | 3 |
| Duplicate links (links only, no merge) | 5 |
| Same-ID collisions (not active) | 9 |

**Status definitions:**

| Status | Meaning |
|---|---|
| **Approved** | Named owner decision and date recorded; required specialist evidence attached; correction batch applied to a versioned workbook and re-validated. **No record currently meets this.** |
| **Under review** | Evidence exists, but at least one owner decision, specialist review or correction gate is open. |
| **Excluded** | Owner has explicitly removed the record from the release scope with a dated decision. None recorded. |
| **Removed** | Record is in `Removed_Recipes`, not part of the 47 active recipes. |
| **Candidate** | Related variation evidenced outside the active 47; not added. |

---

## 2. Active recipe inventory (47 records, all not approved)

Global gates apply to every row: **P2-13** (release gate, confirmed 2026-12-09) and **P2-14** (change authorisation). P2-12 additionally gates any customer-facing age/portion display. “Open content gates” names only recipe-specific decisions; “None specific” does not imply the recipe is approved. Six owner decisions were recorded on 2026-12-09; **none approves a recipe**.

| Recipe ID | Recipe | Source category | Rows | Yield | Time (prep/cook/total) | Source 2026-12-08 | Open content gates | Approval |
|---|---|---|---:|---:|---|---|---|---|
| BRI-001 | Wambatu Curry – Fried Brinjal with Coconut Milk | Brinjal | 17 | 2.5 | 15/25/40 | Accessible | P2-10 | Not approved |
| BRI-002 | Wambatu Curry / Brinjal Stew | Brinjal | 17 | 2 | 15/25/40 | Conflicting | P2-07 | Not approved |
| BRI-003 | Batu Moju | Brinjal | 20 | 4 | 15/30/45 | Conflicting | P2-11 | Not approved |
| BRI-004 | Sri Lankan Eggplant Moju | Brinjal | 14 | 6 | 10/30/40 | Accessible | None specific | Not approved |
| BRI-005 | Wambatu Moju – Sri Lankan Brinjal Pickle (Tamarind Style) | Brinjal | 14 | 4 | 15/20/35 | Conflicting | P2-10, P2-11 | Not approved |
| BRI-006 | Batu Moju / Wambatu Moju – Brinjal Relish with Coconut Milk | Brinjal | 13 | 3.5 | 5/30/35 | Conflicting | P2-10 | Not approved |
| BRI-007 | Wambatu Moju – Brinjal Moju with Whole Spices | Brinjal | 13 | 4.5 | 15/25/40 | Accessible | P2-09, P2-10 | Not approved |
| BRI-008 | Sri Lankan Eggplant Curry – Brinjal Curry with Coconut Milk | Brinjal | 10 | 4 | 10/30/40 | Accessible | None specific | Not approved |
| BRI-009 | Brinjal Pahi – Sweet and Sour Eggplant Curry | Brinjal | 20 | 5 | 20/60/80 | Accessible | None specific | Not approved |
| BRI-010 | Sri Lankan Eggplant Salad (Fried Brinjal Salad) | Brinjal | 11 | 1 | 10/10/20 | Accessible | None specific | Not approved |
| CHI-001 | Sri Lankan Chicken Curry (Roasted Curry Powder) | Chicken | 19 | 4 | 10/45/55 | Conflicting | P2-10, P2-11 | Not approved |
| CHI-003 | Kalupol Chicken Curry – Spicy Black Chicken Curry | Chicken | 22 | 4 | 15/60/75 | Conflicting | P2-10 | Not approved |
| CHI-004 | Chicken Curry with Roasted Coconut (Kalu Pol) | Chicken | 18 | 6 | 10/60/70 | Conflicting | P2-04 | Not approved |
| CHI-005 | Sri Lankan Devilled Chicken (Spicy Chicken Stir Fry) | Chicken | 16 | 4 | 35/20/55 | Accessible | None specific | Not approved |
| CHI-006 | Sri Lankan Devilled Chicken (Air-Fried) | Chicken | 17 | 4 | 15/20/35 | Accessible | None specific | Not approved |
| CHI-007 | Sri Lankan Chicken Curry with Coconut Milk and Lemongrass | Chicken | 19 | 6 | 45/30/75 | Accessible | P2-10 | Not approved |
| CHI-008 | Sri Lankan Chicken Curry with Home-Toasted Curry Powder | Chicken | 23 | 4 | 40/40/80 | Outdated | P2-05 | Not approved |
| DHA-001 | Sri Lankan Red Lentil Curry (Parippu) | Dhal | 13 | 4 | 5/10/15 | Conflicting | P2-01, P2-11 | Not approved |
| DHA-002 | Sri Lankan Red Lentil Dal with Tempering | Dhal | 20 | 4 | 10/20/30 | Accessible | P2-01 | Not approved |
| DHA-003 | Sri Lankan Parippu Curry with Tomato Tempering | Dhal | 12 | 4 | 10/30/40 | Accessible | P2-01, P2-10 | Not approved |
| DHA-004 | Sri Lankan Dhal Curry (Parippu) – Tempering First | Dhal | 12 | 4 | 10/20/30 | Conflicting | P2-01, P2-08 | Not approved |
| DHA-005 | Dhal with Maldive Fish and Temper | Dhal | 20 | 8 | 15/25/40 | Accessible | P2-01 | Not approved |
| DHA-006 | Kolamba's Parippu (Lentil Curry) | Dhal | 13 | 4 | 10/30/40 | Conflicting | P2-01, P2-07, P2-10 | Not approved |
| DHA-007 | Authentic Sri Lankan Parippu (Dal Curry) | Dhal | 16 | 4 | 10/25/35 | Accessible / proxy-captured; consistent | P2-01, P2-16 | Not approved |
| JAC-001 | Sri Lankan Jackfruit Curry – Polos Curry | Jackfruit | 18 | 6 | 10/70/80 | Accessible | None specific | Not approved |
| JAC-002 | Polos Curry (Sri Lankan Jackfruit Coconut Curry) | Jackfruit | 15 | 4 | 20/30/50 | Accessible | None specific | Not approved |
| JAC-003 | Green Jackfruit Curry in Coconut Milk (Kiri Kos) | Jackfruit | 19 | 4 | 30/60/90 | Accessible | P2-09 | Not approved |
| JAC-004 | Slow-Cooked Young Jackfruit Curry (Polos) | Jackfruit | 16 | 4 | 10/720/730 | Conflicting | P2-06, P2-11a | Not approved |
| JAC-005 | Kolamba's Polos (Young Jackfruit Curry) | Jackfruit | 22 | 4 | 15/60/75 | Accessible | None specific | Not approved |
| JAC-006 | Young Jackfruit Curry (Fresh Polos, Clay Pot) | Jackfruit | 16 | 7 | 30/120/150 | Conflicting | P2-10 | Not approved |
| JAC-007 | Polos Curry (Baby Jackfruit Curry) – Toasted Spice Mix | Jackfruit | 20 | 5.5 | 20/60/80 | Accessible | P2-09, P2-10 | Not approved |
| JAC-008 | Kos Mallum (Jackfruit-Coconut Sambol) | Jackfruit | 12 | 4 | 25/10/35 | Conflicting | P2-09, P2-11 | Not approved |
| POT-001 | Creamy Sri Lankan Potato Curry (Ala Curry) | Potato | 14 | 4 | 10/20/30 | Accessible | None specific | Not approved |
| POT-002 | Sri Lankan Creamy Potato Curry (Ala Kiri Hodi) | Potato | 13 | 4 | 10/25/35 | Accessible | None specific | Not approved |
| POT-003 | Sri Lankan Potato Curry with Coconut Milk (Ala Kiri Hodi, Tempered) | Potato | 13 | 4 | 10/30/40 | Conflicting | P2-11 | Not approved |
| POT-004 | Sri Lankan Potato Fry (Ala Thel Dala) | Potato | 12 | 3 | 20/20/40 | Accessible | None specific | Not approved |
| POT-005 | Deviled Potatoes – Sri Lankan Potato Fry | Potato | 9 | 4 | 10/15/25 | Conflicting | P2-10, P2-11 | Not approved |
| POT-006 | Devilled Potatoes (Ala Thel Dala) with Maldive Fish | Potato | 12 | 6 | 15/25/40 | Accessible | None specific | Not approved |
| POT-007 | Sri Lankan Devilled Potato Curry (Ala Thel Dala, Spicy Dry Curry) | Potato | 15 | 4 | 10/55/65 | Conflicting | P2-08, P2-11 | Not approved |
| POT-008 | Sri Lankan Devilled Potatoes with Coconut Cream and Lime | Potato | 12 | 3.5 | 5/8/13 | Conflicting | P2-10 | Not approved |
| PUM-001 | Sri Lankan Pumpkin Curry with Coconut Milk | Pumpkin | 16 | 4 | 10/20/30 | Accessible | P2-09 | Not approved |
| PUM-002 | Sri Lankan Pumpkin Curry with Mustard Coconut Milk | Pumpkin | 16 | 6 | 8/20/28 | Accessible | None specific | Not approved |
| PUM-003 | Creamy Sri Lankan Pumpkin Curry – Wattakka Kalu Pol | Pumpkin | 15 | 6 | 5/25/30 | Accessible / live-captured; consistent | P2-16 | Not approved |
| PUM-004 | Pumpkin Curry (Wattaka Kalu Pol) | Pumpkin | 16 | 6 | 15/20/35 | Accessible | None specific | Not approved |
| PUM-005 | Sri Lankan Pumpkin Curry (Wattakka Curry) with Tempering | Pumpkin | 15 | 4 | 5/45/50 | Accessible | None specific | Not approved |
| PUM-006 | Sri Lankan Pumpkin Curry in a Clay Pot | Pumpkin | 16 | 4 | 10/20/30 | Accessible | None specific | Not approved |
| PUM-007 | Sri Lankan Pumpkin Curry with Homemade Curry Powder | Pumpkin | 23 | 4 | 10/30/40 | Conflicting | P2-08, P2-09 | Not approved |

**Table totals:** 47 recipes · 744 ingredient rows. Time values are master values, not validated source totals.

---

## 3. Category distribution

| Source category | Active recipes | Ingredient rows | Customer-facing status |
|---|---:|---:|---|
| Brinjal | 10 | 149 | Approved category name; records not approved |
| Chicken | 7 | 134 | Approved category name; records not approved |
| Dhal | 7 | 106 | **Display mapping to `Parippu` proposed, not approved** (P2-01/R-13) |
| Jackfruit | 8 | 138 | Approved category; Polos/Kos remain subtypes |
| Potato | 8 | 100 | Approved category name; records not approved |
| Pumpkin | 7 | 117 | Approved category name; records not approved |
| **Total** | **47** | **744** | **0 approved records** |

---

## 4. Records outside the approved-active set

### 4.1 Removed records (12) — not active

BRI-011, DHA-008, CHI-002, RIC-001, RIC-002, RIC-003, RIC-004, RIC-005, RIC-006, RIC-007, RIC-008, RIC-009.

They remain recorded for provenance. No reactivation is approved. The rice-note ID correction is proposed as CHG-DOC-001 (P2-03), not applied.

### 4.2 Candidate records (3) — not active

| Candidate | Title | Source | Proposed ID only if approved |
|---|---|---|---|
| PAR-001 | Sri Lankan Parippu Curry – Coconut Milk and Tempering | ceyloncooking.com | DHA-009 |
| PAR-002 | Parippu Curry – Tempered Coconut Dhal | rasapadhama.lk | DHA-010 |
| POL-001 | Polos Curry – Young Jackfruit Curry | gosrilankan.com | JAC-011 |

These are related variations, not verified duplicates. No addition is approved.

### 4.3 Duplicate links (5) — links only, no merge

| Category record | Canonical master record | Class |
|---|---|---|
| BRI-001 | BRI-001 | Exact duplicate |
| BRI-002 | BRI-002 | Exact duplicate |
| BRI-003 | BRI-003 | Exact duplicate |
| POT-003 (“Ala Thel Dala”) | POT-004 | Probable duplicate |
| POT-004 (“Devilled Potatoes – SBS”) | POT-006 | Probable duplicate |

### 4.4 Same-ID collisions (9) — keep distinct

CHI-001/CHI-002, JAC-001/JAC-002, POT-001/POT-002/POT-005, PUM-001/PUM-002 reuse an active master ID for a different dish. They must not be merged. Any future addition needs a new stable ID.

### 4.5 Other exclusions

Rice and Fish remain excluded as main customer-facing categories. Three Fish records are excluded. Brief note correction: `BRI-010` contains rice wine vinegar, not a rice-ingredient retention case.

---

## 5. Change control

- This inventory is **generated from the unchanged master** and the source-verification ledger.
- No record may move to **Approved** without a named owner decision, date, required specialist evidence, applied correction batch (if any), and re-validation.
- Approval of one recipe or batch does not approve any other.
- The master must not be edited in place; approved changes require a new versioned workbook and a SHA-256 record.
- This document is superseded only by a later dated inventory that records actual approvals.

**Current release position: 0 approved recipes; all 47 remain under review.**
