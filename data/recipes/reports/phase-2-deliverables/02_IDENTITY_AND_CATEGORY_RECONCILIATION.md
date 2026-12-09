# Deliverable 2 — Identity and Category Reconciliation

**Status:** Evidence complete; no identity was merged, renamed, added or deleted.
**Date:** 2026-12-08
**Authoritative source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75…d6ff4`)
**Companion evidence:** `data/recipes/RECIPE_IDENTITY_MAPPING.xlsx`, `research/datasets/workbook-exports/`, `data/recipes/reports/RECIPE_RECONCILIATION_REPORT.md`
**Scope:** six customer-facing categories — Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos are Jackfruit subtypes.

---

## 1. Active baseline

| Check | Result |
|---|---|
| Active recipe IDs | 47 |
| Active ingredient rows | 744 |
| Brinjal | 10 |
| Dhal (source label) | 7 |
| Chicken | 7 |
| Potato | 8 |
| Pumpkin | 7 |
| Jackfruit (incl. Polos) | 8 |
| Duplicate active IDs, names or source URLs | 0 |
| Active/removed ID overlap | 0 |
| Active IDs | BRI-001–010, DHA-001–007, CHI-001, CHI-003–008, POT-001–008, PUM-001–007, JAC-001–008 |
| Removed IDs represented in `Removed_Recipes` | BRI-011, DHA-008, CHI-002, RIC-001–009 |

The authority for the active record set is the current master workbook. The category workbooks are comparison evidence only.

---

## 2. Category reconciliation

### 2.1 Dhal → Parippu (proposed display mapping, not applied)

The source labels seven active recipes `Dhal`. The approved customer-facing category is `Parippu`. Several recipe names already contain “Parippu”.

- **Preserve** the raw source category text `Dhal`.
- **Proposed:** map `Dhal` → `Parippu` at display time through a controlled crosswalk.
- **Not approved:** editing the source category text, or claiming that the mapping is already accepted.
- **Owner decision:** P2-01 in the consolidated register.

### 2.2 Jackfruit subtypes

Jackfruit contains both Polos (young jackfruit) and Kos (mature/other jackfruit) preparations. Both remain within the single customer-facing category **Jackfruit**. Do not split them into separate customer-facing categories.

---

## 3. Cross-workbook identity results

The prior reconciliation compared the eight category workbooks with the master. The original category-workbook binaries are **not** present under `data/recipes/source-copies/`; the evidence used is the JSON exports under `research/datasets/workbook-exports/` and the hashes recorded in `research/provenance/originals_sha256_before.txt`. The category originals on `C:\Users\User\Documents\FYP\Recipe - 3\` were not independently reinspected in this pass.

| Match class | Meaning | Records |
|---|---|---:|
| A | Exact duplicate (same source, title, rows, instructions) | 3 |
| B | Probable duplicate (same source and quantities; metadata differs) | 2 |
| C | Related variation (different source, same dish family) | 3 |
| D | Different recipe under the same ID (ID collision) | 9 |
| E | No master counterpart (Fish category absent) | 3 |
| **Total category records reviewed** | | **20** |

### 3.1 Duplicate links (5)

| Category workbook | Category record | Category title | Canonical master | Class | Proposed disposition |
|---|---|---|---|---|---|
| Brinjal | BRI-001 | Wambatu Curry – Fried Brinjal with Coconut Milk | BRI-001 | A | Link to master; keep master |
| Brinjal | BRI-002 | Wambatu Curry / Brinjal Stew | BRI-002 | A | Link to master; keep master |
| Brinjal | BRI-003 | Batu Moju | BRI-003 | A | Link to master; keep master; total-time decision |
| Potato | POT-003 | Ala Thel Dala (Sri Lankan Potato Fry) | POT-004 | B | Same Hungry Lankan source; keep master POT-004; do not add |
| Potato | POT-004 | Devilled Potatoes (Ala Thel Dala – SBS) | POT-006 | B | Same SBS source URL; keep master POT-006; do not add |

These are **links**, not merges. The master record remains canonical and its content is unchanged.

### 3.2 Same-ID collisions (9 different recipes)

| Shared ID | Category-workbook recipe | Category source | Master recipe | Master source |
|---|---|---|---|---|
| CHI-001 | Sri Lankan Kukul Mas Curry – Embassy Recipe | stockholm.embassy.gov.lk (PDF) | Sri Lankan Chicken Curry (Roasted Curry Powder) | hungrylankan.com |
| CHI-002 | Kukul Mas Curry – Roasted Spice Version | mutfaq.co | Sri Lankan Chicken Curry with Tomato and Coconut Milk (removed) | gypsyplate.com |
| JAC-001 | Kiri Kos Maluwa – Mature Jackfruit Curry | ceyloncooking.com | Sri Lankan Jackfruit Curry – Polos Curry | loveandotherspices.com |
| JAC-002 | Kos Ata Kalu Pol Maluwa – Jackfruit Seed Curry | youtube.com | Polos Curry (Sri Lankan Jackfruit Coconut Curry) | tastingtable.com |
| POT-001 | Ala Kiri Hodi (Creamy Coconut-Milk Potato Curry) | ceyloncooking.com | Creamy Sri Lankan Potato Curry (Ala Curry) | loveandotherspices.com |
| POT-002 | Ala Hodi (Everyday Potato Curry) | dailyfoodrecipes.com | Sri Lankan Creamy Potato Curry (Ala Kiri Hodi) | hungrylankan.com |
| POT-005 | Potato Tempered (Pulse Recipe) | pulse.lk | Deviled Potatoes – Sri Lankan Potato Fry | wandercooks.com |
| PUM-001 | Wattakka Maluwa – Coconut Milk and Roasted Coconut Paste | ceyloncooking.com | Sri Lankan Pumpkin Curry with Coconut Milk | loveandotherspices.com |
| PUM-002 | Wattakka Kalu Pol Maluwa | foodcnr.com | Sri Lankan Pumpkin Curry with Mustard Coconut Milk | hungrylankan.com |

The two shifted Potato records in §3.1 (category POT-003 → master POT-004; category POT-004 → master POT-006) explain the apparent “extra” Potato rows. They are duplicates, not additional recipes.

**Finding:** these 9 are different recipes that happen to share an ID. They must remain distinct. Any future addition from the category workbooks needs a **new stable ID**, not reuse of the shared ID.

### 3.3 Related variations (3)

| Category record | Title | Source | Proposed new ID | Disposition |
|---|---|---|---|---|
| PAR-001 | Sri Lankan Parippu Curry – Coconut Milk and Tempering | ceyloncooking.com | DHA-009 | Candidate add; requires owner approval |
| PAR-002 | Parippu Curry – Tempered Coconut Dhal | rasapadhama.lk | DHA-010 | Candidate add; requires owner approval |
| POL-001 | Polos Curry – Young Jackfruit Curry | gosrilankan.com | JAC-011 | Candidate add; requires owner approval |

These are related to the active Dhal and Jackfruit families but are not duplicates. They are **not** part of the 47 active recipes and must not be counted as active.

### 3.4 Fish records (3, out of scope)

FIS-001 (Maalu Kirata), FIS-002 (Ambul Thiyal) and FIS-003 (Kiri Malu Curry) are outside the approved six-category scope because Fish is not a main category. They are recorded for completeness only and are excluded from the 47 and from candidate additions.

---

## 4. Removed records and the rice-note error

`Removed_Recipes` retains 12 entries:

- **3 authenticity/category exclusions:** BRI-011 (not Sri Lankan; baingan-bharta style), DHA-008 (South Indian toor-dal vada), CHI-002 (US blog adaptation).
- **9 Rice exclusions:** RIC-001–RIC-009, removed because Rice is not a main category.

The sheet carries a note stating that small rice amounts were kept in **CHI-004, PUM-002, PUM-003 and PUM-007**. The 744-row data shows the rice-bearing active recipes are:

| Recipe | Rice-bearing row |
|---|---|
| CHI-003 | Raw rice (kekulu), 1 tbsp |
| PUM-003 | Toasted rice powder, 1 tbsp |
| PUM-004 | Short-grain white rice, 2 tbsp |
| PUM-007 | Basmati rice, 2 tsp |

**The note names two wrong IDs (CHI-004 and PUM-002) and omits two correct ones (CHI-003 and PUM-004).** PUM-003 and PUM-007 are correct. This is a documentation error only; no active data is affected. Correcting it requires owner approval (P2-03).

---

## 5. Recommendation

1. **Retain all 47 active identities unchanged.** No merge, rename, delete or renumber is justified by the evidence.
2. **Link the 5 duplicate category records** to their canonical master records without copying content.
3. **Keep the 9 same-ID collisions distinct.** If any is added later, assign a new stable ID and a new source record.
4. **Treat PAR-001, PAR-002 and POL-001 as candidates only**; do not add them without an explicit owner decision and new IDs.
5. **Keep Fish and Rice excluded.**
6. **Approve Dhal → Parippu as a display-only mapping** while preserving the source label.
7. **Correct the removed-recipes rice note** only in a separately approved provenance update.

## 6. What was not done

- No record was merged, renamed, deleted or added.
- No category text was edited.
- No candidate was promoted to active.
- No original category workbook was modified or re-saved.
- The 74-recipe historical proposal was not used; the current six-category equivalent remains 47 active + up to 12 in-scope candidates = 59.

## 7. Decisions required

| ID | Decision | Owner | Gate |
|---|---|---|---|
| P2-01 | Approve Dhal → Parippu display mapping while preserving source text | Project owner; recipe expert confirms term | Before category reconciliation closes |
| P2-02 | Accept the 5 links, 9 collisions and 3 candidate dispositions | Project owner + recipe curator | Before any identity change or addition |
| P2-03 | Correct the removed-recipes rice note and verify the 12 removed rationales | Project owner; cuisine expert | Before the removed list is reused or edited |

See `05_DECISION_AND_EXPERT_REVIEW_REGISTER.md`.
