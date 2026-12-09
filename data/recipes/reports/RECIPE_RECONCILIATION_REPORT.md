# Recipe Reconciliation Report

**Project:** RasaLanka recipe dataset reconciliation
**Date:** 8 December 2026
**Status:** INVESTIGATION COMPLETE — PROPOSALS ONLY — AWAITING OWNER APPROVAL
**Originals modified:** None (verified by SHA256 before and after)
**Development, imports, merges, renames and deletions:** None performed

> **Historical snapshot:** This 2026-12-08 reconciliation describes the earlier 59-recipe normalized workbook and is not the current active inventory or a current owner-decision register. The Phase 2 source and status are controlled by the 2026-12-09 final validation and decision register (47 active recipes, 744 ingredient rows, zero released recipes, no corrections applied). Historical identity evidence remains useful only as evidence; it does not authorize merges, additions, imports, or publication.

---

## 1. Executive summary

Ten workbooks were inspected: eight category workbooks, `Sri_Lankan_Recipes_Master_Final.xlsx`, and `Sri_Lankan_Recipes_All_Ingredients.xlsx`. They contain 44 worksheets, 20 category recipes and 59 Master recipes.

**Verified facts**

- The Master and All-Ingredients workbooks contain the **same 59 recipes and the same values**. Across 59 recipe records, 889 ingredient rows, 388 instruction rows and the age-portion data, there were **zero field-level differences** after normalising text whitespace. They differ in structure and purpose, not in recipe content.
- **14 IDs appear in both a category workbook and the Master.** Only **3** of them are the same recipe: BRI-001, BRI-002 and BRI-003 (class A exact duplicates).
- **11 shared IDs carry different titles.** All 11 also have different source URLs and different content. They are **ID collisions, not retitles**.
- **6 category IDs have no Master row:** FIS-001, FIS-002, FIS-003, PAR-001, PAR-002 and POL-001.
- Two potato records are duplicates under **shifted IDs**: category POT-003 matches Master POT-004, and category POT-004 matches Master POT-006. Same-ID checking alone would have missed both.
- Category BRI-003 has one field difference: `Total_Minutes` is 30 in the category workbook and 45 in the Master (prep 15 + cook 30). The source itself states 30 as the total; the Master README already flags this contradiction.
- Master is **not expert-approved**: the README states no recipe or quantity has expert sign-off, 20 issues remain open (4 high severity), 56 of 59 method texts are paraphrased summaries, and age-portion factors are provisional and not for display.

**Proposals (not approved, not applied)**

- Retain **59 Master recipes** as the canonical base.
- Link the **3 A duplicates** and **2 B cross-ID duplicates** to their Master records; do not add them again.
- Add the other **15 category records** as distinct recipes: 3 Fish, 2 Parippu/Dhal, 1 Polos, 2 Chicken, 2 Jackfruit, 3 Potato, 2 Pumpkin.
- Result: a proposed canonical list of **74 recipes** — 59 Master + 15 additions.
- Proposed new IDs: CHI-009/010, JAC-009/010/011, DHA-009/010, POT-009/010/011, PUM-008/009, FIS-001/002/003. All are **provisional** and require approval.
- Use `Sri_Lankan_Recipes_Master_Final.xlsx` as the authoritative base. Treat All-Ingredients as a downstream flattened projection, not as a second source of truth.

**Decisions needed**

Ten decisions are listed in section 9 (U-01 to U-10). The most important are approval of the identity mappings, approval of the 15 additions and their provisional IDs, Fish as a customer category, and the BRI-003 total-time value.

> Approval of this report is an **identity and listing decision only**. It does not constitute food-safety, nutrition, cultural-authenticity or quantity validation by an expert.

---

## 2. Method and evidence

### 2.1 Read-only handling

- A SHA256 baseline was recorded for all 10 originals before inspection (`work/originals_sha256_before.txt`).
- Excel 16.0 COM was used read-only for nine workbooks.
- The Potato workbook has a Mark-of-the-Web flag and Excel refuses to open it (`0x800A03EC`). It was parsed with a custom XML reader from a byte-identical hash-verified copy. That parser was validated by re-reading the Pumpkin workbook and comparing every cell against the Excel dump: **zero differences**.
- All 44 worksheets were exported to JSON. The final hashes were re-checked against the baseline; all 10 originals are unchanged.

### 2.2 Comparison scope

For every category record the following were compared with its Master counterpart: title, main ingredient, recipe type, cooking variation, description, prep/cook/total minutes, serving yield, source title, source URL, method paragraph, ordered instruction text, and every ingredient row's name, quantity, unit, preparation, required flag and notes.

Category workbooks have no separate publisher or attribution columns; their attribution is the recorded source title and URL, which were compared. The Master-only `Publisher` and `Attribution_Notes` fields are therefore treated as a structural difference, not as a content conflict.

Differences are recorded verbatim in [RECIPE_DATA_DIFFERENCE_REPORT.xlsx](../RECIPE_DATA_DIFFERENCE_REPORT.xlsx). Normalisation was used only to compare whitespace and ingredient synonyms; recorded values in the deliverables are the original workbook values.

### 2.3 Match classes

| Class | Meaning | Rule applied |
|---|---|---|
| **A** | Exact duplicate | Same source URL and title; all ingredient rows and quantities identical; instructions identical |
| **B** | Probable duplicate | Same source; ingredient quantities align; wording/metadata differ. Not merged automatically |
| **C** | Related variation | Different source and recipe, but same dish family with meaningful overlap. Keep separate |
| **D** | Different recipe | Shares an ID only; different source, title and content. Keep both |
| **E** | No reliable counterpart | No Master candidate (Fish category is absent). Unique in the inspected set |

B, C and E are **proposals**. Nothing was auto-merged. No record was deleted or renumbered in an original workbook.

### 2.4 Limitations

- Identity was judged from source URL, title and ingredient content, not from an external authority.
- Instruction similarity was compared as normalised text, not by semantic equivalence.
- Ingredient Jaccard and title similarity are supporting indicators, not proof.
- No food-safety, nutrition, authenticity or quantity validation was performed.

---

## 3. Verified inventory

| Workbook | Worksheets | Recipes | Recipe ingredient rows |
|---|---:|---:|---:|
| Brinjal_Recipes_Final_Completed.xlsx | 3 | 3 | included in 337 |
| Chicken_Recipes_Final_Completed.xlsx | 3 | 2 | included in 337 |
| Fish_Recipes_Final_Completed.xlsx | 3 | 3 | included in 337 |
| Jackfruit_Recipes_Final_Completed.xlsx | 3 | 2 | included in 337 |
| Parippu_Recipes_Final_Completed.xlsx | 3 | 2 | included in 337 |
| Polos_Recipes_Final_Completed.xlsx | 3 | 1 | included in 337 |
| Potato_Recipes_Final_Completed.xlsx | 4 | 5 | included in 337 |
| Pumpkin_Recipes_Final_Completed.xlsx | 3 | 2 | included in 337 |
| **Category total** | **25** | **20** | **337** |
| Sri_Lankan_Recipes_Master_Final.xlsx | 14 | 59 | 889 |
| Sri_Lankan_Recipes_All_Ingredients.xlsx | 5 | 59 | 889 |
| **Grand total** | **44** | **59 canonical recipes (Master)** | — |

The Master additionally holds 388 ordered instruction rows, 125 canonical ingredients, 59 source records and 889 age-portion data rows. Its seven internal categories are Brinjal 11, Dhal 8, Chicken 8, Potato 8, Rice 9, Pumpkin 7 and Jackfruit 8; **Fish is excluded** by the owner decision of 2026-12-07.

Every category workbook has a `Quality_Audit` sheet stating the same policy: estimates are flagged and **expert approval remains pending**.

---

## 4. Identity reconciliation results

All 20 category recipes are accounted for. Full evidence is in [RECIPE_IDENTITY_MAPPING.xlsx](../RECIPE_IDENTITY_MAPPING.xlsx).

### 4.1 Class A — exact duplicates (3)

| Category record | Master record | Recipe-field diffs | Ingredient rows | Result |
|---|---|---|---:|---|
| BRI-001 Wambatu Curry - Fried Brinjal with Coconut Milk | BRI-001 | 0 | 17/17 identical | Link; retain Master |
| BRI-002 Wambatu Curry / Brinjal Stew | BRI-002 | 0 | 17/17 identical | Link; retain Master |
| BRI-003 Batu Moju | BRI-003 | 1 (`Total_Minutes` 30 vs 45) | 20/20 identical | Link; retain Master; time decision required |

BRI-001/002 fields, ingredients and instructions are identical. BRI-003 is identical except for total time. Its category value of 30 is the source-stated total; the Master value of 45 equals prep 15 + cook 30. This is a data decision (U-06), not an identity question.

### 4.2 Class B — probable duplicates under different IDs (2)

| Category record | Matching Master | Source URL | Jaccard | Aligned quantity/unit | Ingredients | Recipe fields differing | Result |
|---|---|---|---|---:|---|---:|---:|---|
| POT-003 Ala Thel Dala (Sri Lankan Potato Fry) | **POT-004** | Same after `www.` normalisation | 0.667 | 12/12 | 13 vs 12 (category adds Water) | 8 | Link; retain Master POT-004 |
| POT-004 Devilled Potatoes (Ala Thel Dala - SBS Version) | **POT-006** | Exact | 0.786 | 11/12 | 13 vs 12 (category adds Water) | 7 | Link; retain Master POT-006 |

These are duplicates with **shifted IDs**. The category record POT-003 shares its literal ID with a *different* Master recipe; its content matches Master POT-004. The category record POT-004 shares its literal ID with the Master recipe that matches category POT-003; its content matches Master POT-006. Quantities agree, but titles, descriptions, method wording and some metadata differ, hence class B rather than A. Instructions are not textually identical and were not treated as sufficient to merge without approval.

### 4.3 Class C — related variations (3) — keep separate

| Category record | Closest Master | Jaccard | Recipe fields differing | Ingredients | Proposed action |
|---|---|---:|---:|---|---|
| PAR-001 Sri Lankan Parippu Curry - Coconut Milk and Tempering | DHA-003 | 0.421 | 10 | 15 vs 12 | Add as DHA-009 |
| PAR-002 Parippu Curry - Tempered Coconut Dhal | DHA-004 | 0.304 | 10 | 18 vs 12 | Add as DHA-010 |
| POL-001 Polos Curry - Young Jackfruit Curry | JAC-001 | 0.571 | 12 | 15 vs 18 | Add as JAC-011 |

Different sources, different ingredient sets and different methods. Parippu is the customer-facing name for the Master's Dhal range. Polos keeps its own identity rather than being folded into a Jackfruit recipe.

### 4.4 Class D — same ID, different recipe (9) — keep both

| Category record | Same-ID Master | Jaccard vs same-ID Master | Recipe fields differing | Ingredients (cat/master) |
|---|---|---:|---:|---|
| CHI-001 Sri Lankan Kukul Mas Curry - Embassy Recipe | CHI-001 Sri Lankan Chicken Curry (Roasted Curry Powder) | 0.345 | 9 | 21/19 |
| CHI-002 Kukul Mas Curry - Roasted Spice Version | CHI-002 Sri Lankan Chicken Curry with Tomato and Coconut Milk | 0.200 | 11 | 19/17 |
| JAC-001 Kiri Kos Maluwa - Mature Jackfruit Curry | JAC-001 Sri Lankan Jackfruit Curry - Polos Curry | 0.321 | 11 | 19/18 |
| JAC-002 Kos Ata Kalu Pol Maluwa - Jackfruit Seed Curry | JAC-002 Polos Curry (Sri Lankan Jackfruit Coconut Curry) | 0.235 | 11 | 27/15 |
| POT-001 Ala Kiri Hodi (Creamy Coconut-Milk Potato Curry) | POT-001 Creamy Sri Lankan Potato Curry (Ala Curry) | 0.364 | 10 | 17/14 |
| POT-002 Ala Hodi (Everyday Potato Curry) | POT-002 Sri Lankan Creamy Potato Curry (Ala Kiri Hodi) | 0.316 | 10 | 12/13 |
| POT-005 Potato Tempered (Pulse Recipe) | POT-005 Deviled Potatoes - Sri Lankan Potato Fry | 0.333 | 11 | 11/9 |
| PUM-001 Wattakka Maluwa - Coconut Milk and Roasted Coconut Paste | PUM-001 Sri Lankan Pumpkin Curry with Coconut Milk | 0.286 | 10 | 20/16 |
| PUM-002 Wattakka Kalu Pol Maluwa | PUM-002 Sri Lankan Pumpkin Curry with Mustard Coconut Milk | 0.524 | 11 | 16/16 |

In every case the source URL, title, ingredient set and instructions differ. Nine to eleven recipe-level fields differ and 11–27 ingredient rows are affected. Same ID is not evidence of the same dish.

### 4.5 Class E — no Master counterpart (3) — Fish

| Category record | Title | Ingredients | Finding |
|---|---|---:|---|
| FIS-001 | Maalu Kirata - White Fish Curry with Coconut Milk | 14 | No Fish category in Master |
| FIS-002 | Ambul Thiyal - Sour Fish Curry | 14 | No Fish category in Master; total time conflict (see 6) |
| FIS-003 | Kiri Malu Curry - Sailfish Coconut Milk Curry | 19 | No Fish category in Master; YouTube source; yield assumed |

The closest non-Fish Master recipes score only 0.35–0.565 ingredient Jaccard and are different dishes, so no cross-category match is proposed. These three records exist only if Fish is approved as a customer category (U-08).

---

## 5. Specific investigations requested

### 5.1 The 11 shared IDs with different titles

The 11 are CHI-001, CHI-002, JAC-001, JAC-002, POT-001, POT-002, POT-003, POT-004, POT-005, PUM-001 and PUM-002. Every one has a different source URL and different content from its same-ID Master record. Nine are class D ID collisions. Two (POT-003 and POT-004) are class B duplicates of **other** Master IDs.

**Verified conclusion:** these are not retitles. A global ID-based merge would have overwritten nine distinct recipes and would still have missed the two genuine duplicates.

### 5.2 The six category-only IDs

- **Fish — FIS-001/002/003:** Master deliberately excludes Fish (owner decision 2026-12-07), so these IDs cannot exist there. They are unique recipes. Adding them requires a scope decision.
- **Parippu — PAR-001/002:** the Master uses the internal category "Dhal". Both Parippu recipes are related but distinct from the closest Dhal recipes (class C) and are proposed as DHA-009/010.
- **Polos — POL-001:** the Master's Jackfruit range includes polos-style dishes, but this record has a different source, 15 ingredients and a distinct method. It is proposed as JAC-011 so polos remains individually identifiable.

### 5.3 Content differences in the same-ID records

- Class A records: no content differences except BRI-003 total time.
- Class B records: quantities agree; titles, descriptions, method/instruction wording and minor metadata differ; the category version adds a "Water as needed" row.
- Class C/D records: 9–12 recipe-level fields differ and 11–27 ingredient rows differ, including different ingredient sets. Instructions differ in every C/D/E case.
- Several records carry estimated or interpreted values. These are flagged in section 6 and in [RECIPE_DATA_DIFFERENCE_REPORT.xlsx](../RECIPE_DATA_DIFFERENCE_REPORT.xlsx).

### 5.4 The two consolidated workbooks

`Sri_Lankan_Recipes_Master_Final.xlsx` and `Sri_Lankan_Recipes_All_Ingredients.xlsx` were compared record by record.

**Verified identical:** 59 IDs, 59 titles, main ingredients, descriptions, prep/cook/total times, yields, source IDs/titles/URLs, method paragraphs, ingredient counts, all 889 ingredient rows across 11 compared fields, normalised instruction text (388 Master steps), and age-portion values. **Zero differences** in recipe values.

**Verified different:** structure and governance.

| Area | Master | All-Ingredients |
|---|---|---|
| Worksheets | 14 | 5 |
| Shape | One row per recipe + separate ingredient/instruction tables | One row per recipe-ingredient (889 rows), recipe values repeated |
| Canonical ingredient table | 125-row `Ingredients` sheet | Absent; flattened |
| Instructions | 388 ordered step rows with IDs | One `Steps` text column; step rows lost |
| Age portions | Separate 889-row age-portion table | Embedded age columns |
| Governance | README, Issues_Log, Categories, Data_Dictionary, Lookup_Values | Absent |
| Extra sheet | — | `Main_Ingredient_Review` (60 × 14) |
| Time summary | `Time_Summary` | `Time_Average` with different source-count rules |
| Audit counts | Estimated prep 9, cook 12, yield 6; interpreted yield 9; 20 open issues | 10 recipes with estimated time; 7 with estimated yield; no Issues_Log |

Four dish-group time summaries also disagree because they use different source-count definitions (Brinjal salad/sambol, red chicken curry, kaha bath, polos curry). These summary differences do **not** indicate different recipe values; they are downstream aggregation artefacts.

**Conclusion:** All-Ingredients is a downstream ML projection. It is not an independent source of truth and cannot serve as the ingredient master because it has no canonical ingredient table or governance sheets.

---

## 6. Data-quality findings and contradictions

| Scope | Record(s) | Finding | Status |
|---|---|---|---|
| Category | BRI-003 | Total 30 conflicts with prep 15 + cook 30 = 45; Master uses 45; source states total 30 | Owner + expert decision |
| Category | FIS-002 | Total 80 conflicts with prep 10 + cook 20 = 30; likely includes 1 hour marinating | Clarify time basis |
| Category | POT-005 | Source does not state prep/frying time or yield; workbook contains 15/25/40 and yield 4 | Mark as estimated |
| Category | PAR-002 | No explicit serving yield in source; record uses 4 | Mark yield as estimated |
| Category | FIS-003 | YouTube source; no explicit serving yield; record uses 4 | Mark yield as estimated |
| Category | JAC-002 | Quantities stated for 50 seeds; no serving yield; per-person values intentionally not calculated | Document and retain |
| Category | POT-003 | "Water as needed" row exists in category record but not in master counterpart | Covered by duplicate link proposal |
| Master | BRI-001..003 | These are the only 3 of 59 with a supplied method paragraph; the other 56 are paraphrased | Documented (ISS-018) |
| Master | All 59 | No recipe or quantity is expert-approved; 20 open issues, 4 high severity | Expert validation required |
| Master | Several | Dataset total omits soaking/marinating/resting/additional time for BRI-005, DHA-001, CHI-001, POT-003, POT-007, RIC-009 | Documented in Time_Notes |
| Master | All | Age-based portion factors are provisional and must not be customer-facing yet | Documented (ISS-017) |
| Master | All | Method steps are paraphrased summaries, not verbatim source text | Documented; attribution constraints apply |

---

## 7. Proposed authoritative workbook

**Recommendation:** keep `Sri_Lankan_Recipes_Master_Final.xlsx` as the authoritative base. Apply approved identity links and add approved records in the Master schema. Do not promote All-Ingredients to master status.

**Proposed canonical total: 74 recipes** (59 existing + 15 additions).

| Customer category | Existing Master | Proposed additions | Proposed total |
|---|---:|---:|---:|
| Brinjal | 11 | 0 | 11 |
| Chicken | 8 | 2 | 10 |
| Fish | 0 | 3 | 3 |
| Jackfruit | 8 | 3 | 11 |
| Parippu | 8 | 2 | 10 |
| Potato | 8 | 3 | 11 |
| Pumpkin | 7 | 2 | 9 |
| Rice | 9 | 0 | 9 |
| **Total** | **59** | **15** | **74** |

### 7.1 The 15 proposed additions

| Proposed ID | Original ID | Title | Customer category | Class | Ingredients |
|---|---|---|---|---|---:|
| CHI-009 | CHI-001 | Sri Lankan Kukul Mas Curry - Embassy Recipe | Chicken | D | 21 |
| CHI-010 | CHI-002 | Kukul Mas Curry - Roasted Spice Version | Chicken | D | 19 |
| FIS-001 | FIS-001 | Maalu Kirata - White Fish Curry with Coconut Milk | Fish | E | 14 |
| FIS-002 | FIS-002 | Ambul Thiyal - Sour Fish Curry | Fish | E | 14 |
| FIS-003 | FIS-003 | Kiri Malu Curry - Sailfish Coconut Milk Curry | Fish | E | 19 |
| JAC-009 | JAC-001 | Kiri Kos Maluwa - Mature Jackfruit Curry | Jackfruit | D | 19 |
| JAC-010 | JAC-002 | Kos Ata Kalu Pol Maluwa - Jackfruit Seed Curry | Jackfruit | D | 27 |
| JAC-011 | POL-001 | Polos Curry - Young Jackfruit Curry | Jackfruit | C | 15 |
| DHA-009 | PAR-001 | Sri Lankan Parippu Curry - Coconut Milk and Tempering | Parippu | C | 15 |
| DHA-010 | PAR-002 | Parippu Curry - Tempered Coconut Dhal | Parippu | C | 18 |
| POT-009 | POT-001 | Ala Kiri Hodi (Creamy Coconut-Milk Potato Curry) | Potato | D | 17 |
| POT-010 | POT-002 | Ala Hodi (Everyday Potato Curry) | Potato | D | 12 |
| POT-011 | POT-005 | Potato Tempered (Pulse Recipe) | Potato | D | 11 |
| PUM-008 | PUM-001 | Wattakka Maluwa - Coconut Milk and Roasted Coconut Paste | Pumpkin | D | 20 |
| PUM-009 | PUM-002 | Wattakka Kalu Pol Maluwa | Pumpkin | D | 16 |

These are **proposed records**, not existing Master records. Their category-workbook values have not yet been converted to the Master schema, and they inherit the data-quality gaps in section 6.

### 7.2 What is linked rather than added

| Category record | Canonical Master record | Class |
|---|---|---|
| BRI-001 | BRI-001 | A |
| BRI-002 | BRI-002 | A |
| BRI-003 | BRI-003 | A |
| POT-003 | POT-004 | B |
| POT-004 | POT-006 | B |

---

## 8. Deliverables

| File | Contents |
|---|---|
| `RECIPE_RECONCILIATION_REPORT.md` | This report: method, findings, proposals, decisions |
| [RECIPE_IDENTITY_MAPPING.xlsx](../RECIPE_IDENTITY_MAPPING.xlsx) | All 20 category records with Master counterpart, A–E class, evidence, confidence, disposition; plus duplicate links, shared IDs, category-only IDs, class summary |
| [RECIPE_MASTER_APPROVAL_REGISTER.xlsx](../RECIPE_MASTER_APPROVAL_REGISTER.xlsx) | All 74 proposed canonical records with provenance, identity status, approval request, approval state and open issues; plus category summary and 10 decisions |
| [RECIPE_DATA_DIFFERENCE_REPORT.xlsx](../RECIPE_DATA_DIFFERENCE_REPORT.xlsx) | 20 category-vs-Master comparisons, 142 recipe-field differences, 240 ingredient-row differences, 59 Master-vs-AllIngredients checks, structural and time-summary differences, inventory and hashes |
| [PROPOSED_CANONICAL_RECIPE_LIST.xlsx](../PROPOSED_CANONICAL_RECIPE_LIST.xlsx) | The full 74-record proposed canonical list, the 15 new records, and category totals |

Every recipe is represented in the identity mapping or canonical list. No category recipe was omitted.

---

## 9. Unresolved decisions requiring approval

| ID | Decision requested | Area | Records | Owner |
|---|---|---|---|---|
| U-01 | Approve the 3 A duplicate links and retain Master versions | Identity | BRI-001..003 | Owner |
| U-02 | Approve the 2 B cross-ID duplicate links (POT-003→POT-004, POT-004→POT-006) | Identity | 2 category + 2 Master records | Owner |
| U-03 | Approve adding the 15 distinct category records to the canonical list | Canonical list | See 7.1 | Owner |
| U-04 | Approve the 9 provisional ID reassignments for colliding records: CHI-009/010, JAC-009/010, POT-009/010/011, PUM-008/009 | Canonical IDs | 9 records | Owner |
| U-05 | Approve provisional IDs for the 6 category-only records: DHA-009/010, JAC-011, FIS-001..003 | Canonical IDs | 6 records | Owner |
| U-06 | Decide BRI-003 total time: 30 (source-stated total) or 45 (prep + cook, current Master) | Data correction | BRI-003 | Owner + expert |
| U-07 | Confirm Master_Final.xlsx as the authoritative base and All-Ingredients as a downstream projection | Authority | Master vs All-Ingredients | Owner |
| U-08 | Approve Fish as a new customer-facing category and its 3 records | Scope | FIS-001..003 | Owner |
| U-09 | Resolve FIS-002 total-time basis, POT-005 estimated times/yield, PAR-002 and FIS-003 assumed yields before any import | Data quality | 4 records | Owner + expert |
| U-10 | Confirm that identity/listing approval is not expert validation; all 74 remain pending expert review | Governance | All 74 | Owner |

---

## 10. Integrity and scope statement

- All 10 original workbooks were hashed before and after. **All 10 hashes are unchanged.**
- Every original was opened read-only. The Potato workbook was read from a byte-identical verified copy because Excel refuses to open the flagged original.
- No package was installed, no migration was created, no data was imported, no original was modified or overwritten, and no record was merged or deleted.
- No repository commit or push was performed.
- All xlsx deliverables in `D:\Rasa_Lanka` are newly created analysis files. They are not a new production master and must not be used as one until the owner approves the mappings and additions.

---

## 11. Approval request

Please review the five deliverables and decide U-01 to U-10.

If the proposals are accepted, the next controlled step would be to produce an approved canonical workbook using the Master schema. That step is **not** started. Work stops here pending approval.

---

## Appendix A — Full proposed canonical list (74 records)

The table below is the same list held in [PROPOSED_CANONICAL_RECIPE_LIST.xlsx](../PROPOSED_CANONICAL_RECIPE_LIST.xlsx). IDs marked *proposed* are provisional. "Master" provenance means the record already exists in `Sri_Lankan_Recipes_Master_Final.xlsx`.

| Canonical ID | Title | Customer category | Master category | Provenance | Identity status |
|---|---|---|---|---|---|
| BRI-001 | Wambatu Curry – Fried Brinjal with Coconut Milk | Brinjal | Brinjal | Master_Final.xlsx | Master record; linked duplicate in category workbook |
| BRI-002 | Wambatu Curry / Brinjal Stew | Brinjal | Brinjal | Master_Final.xlsx | Master record; linked duplicate in category workbook |
| BRI-003 | Batu Moju | Brinjal | Brinjal | Master_Final.xlsx | Master record; linked duplicate in category workbook |
| BRI-004 | Sri Lankan Eggplant Moju | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-005 | Wambatu Moju – Sri Lankan Brinjal Pickle (Tamarind Style) | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-006 | Batu Moju / Wambatu Moju – Brinjal Relish with Coconut Milk | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-007 | Wambatu Moju – Brinjal Moju with Whole Spices | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-008 | Sri Lankan Eggplant Curry – Brinjal Curry with Coconut Milk | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-009 | Brinjal Pahi – Sweet and Sour Eggplant Curry | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-010 | Sri Lankan Eggplant Salad (Fried Brinjal Salad) | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| BRI-011 | Brinjal Sambal – Roasted Aubergine Sambol | Brinjal | Brinjal | Master_Final.xlsx | Master record |
| CHI-001 | Sri Lankan Chicken Curry (Roasted Curry Powder) | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-002 | Sri Lankan Chicken Curry with Tomato and Coconut Milk | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-003 | Kalupol Chicken Curry – Spicy Black Chicken Curry | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-004 | Chicken Curry with Roasted Coconut (Kalu Pol) | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-005 | Sri Lankan Devilled Chicken (Spicy Chicken Stir Fry) | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-006 | Sri Lankan Devilled Chicken (Air-Fried) | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-007 | Sri Lankan Chicken Curry with Coconut Milk and Lemongrass | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-008 | Sri Lankan Chicken Curry with Home-Toasted Curry Powder | Chicken | Chicken | Master_Final.xlsx | Master record |
| CHI-009 | Sri Lankan Kukul Mas Curry – Embassy Recipe | Chicken | Chicken | Category workbook: Chicken | New record (ID collision resolved by renumbering) |
| CHI-010 | Kukul Mas Curry – Roasted Spice Version | Chicken | Chicken | Category workbook: Chicken | New record (ID collision resolved by renumbering) |
| FIS-001 | Maalu Kirata – White Fish Curry with Coconut Milk | Fish | Fish | Category workbook: Fish | New record (no Master counterpart) |
| FIS-002 | Ambul Thiyal – Sour Fish Curry | Fish | Fish | Category workbook: Fish | New record (no Master counterpart) |
| FIS-003 | Kiri Malu Curry – Sailfish Coconut Milk Curry | Fish | Fish | Category workbook: Fish | New record (no Master counterpart) |
| JAC-001 | Sri Lankan Jackfruit Curry – Polos Curry | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-002 | Polos Curry (Sri Lankan Jackfruit Coconut Curry) | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-003 | Green Jackfruit Curry in Coconut Milk (Kiri Kos) | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-004 | Slow-Cooked Young Jackfruit Curry (Polos) | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-005 | Kolamba's Polos (Young Jackfruit Curry) | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-006 | Young Jackfruit Curry (Fresh Polos, Clay Pot) | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-007 | Polos Curry (Baby Jackfruit Curry) – Toasted Spice Mix | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-008 | Kos Mallum (Jackfruit-Coconut Sambol) | Jackfruit | Jackfruit (incl. Polos) | Master_Final.xlsx | Master record |
| JAC-009 | Kiri Kos Maluwa – Mature Jackfruit Curry | Jackfruit | Jackfruit (incl. Polos) | Category workbook: Jackfruit | New record (ID collision resolved by renumbering) |
| JAC-010 | Kos Ata Kalu Pol Maluwa – Jackfruit Seed Curry | Jackfruit | Jackfruit (incl. Polos) | Category workbook: Jackfruit | New record (ID collision resolved by renumbering) |
| JAC-011 | Polos Curry – Young Jackfruit Curry | Jackfruit | Jackfruit (incl. Polos) | Category workbook: Polos | New record (related variation) |
| DHA-001 | Sri Lankan Red Lentil Curry (Parippu) | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-002 | Sri Lankan Red Lentil Dal with Tempering | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-003 | Sri Lankan Parippu Curry with Tomato Tempering | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-004 | Sri Lankan Dhal Curry (Parippu) – Tempering First | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-005 | Dhal with Maldive Fish and Temper | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-006 | Kolamba's Parippu (Lentil Curry) | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-007 | Authentic Sri Lankan Parippu (Dal Curry) | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-008 | Paruppu Vada – Lentil Fritters | Parippu | Dhal | Master_Final.xlsx | Master record |
| DHA-009 | Sri Lankan Parippu Curry – Coconut Milk and Tempering | Parippu | Dhal | Category workbook: Parippu | New record (related variation) |
| DHA-010 | Parippu Curry – Tempered Coconut Dhal | Parippu | Dhal | Category workbook: Parippu | New record (related variation) |
| POT-001 | Creamy Sri Lankan Potato Curry (Ala Curry) | Potato | Potato | Master_Final.xlsx | Master record |
| POT-002 | Sri Lankan Creamy Potato Curry (Ala Kiri Hodi) | Potato | Potato | Master_Final.xlsx | Master record |
| POT-003 | Sri Lankan Potato Curry with Coconut Milk (Ala Kiri Hodi, Tempered) | Potato | Potato | Master_Final.xlsx | Master record |
| POT-004 | Sri Lankan Potato Fry (Ala Thel Dala) | Potato | Potato | Master_Final.xlsx | Master record; linked duplicate in category workbook |
| POT-005 | Deviled Potatoes – Sri Lankan Potato Fry | Potato | Potato | Master_Final.xlsx | Master record |
| POT-006 | Devilled Potatoes (Ala Thel Dala) with Maldive Fish | Potato | Potato | Master_Final.xlsx | Master record; linked duplicate in category workbook |
| POT-007 | Sri Lankan Devilled Potato Curry (Ala Thel Dala, Spicy Dry Curry) | Potato | Potato | Master_Final.xlsx | Master record |
| POT-008 | Sri Lankan Devilled Potatoes with Coconut Cream and Lime | Potato | Potato | Master_Final.xlsx | Master record |
| POT-009 | Ala Kiri Hodi (Creamy Coconut-Milk Potato Curry) | Potato | Potato | Category workbook: Potato | New record (ID collision resolved by renumbering) |
| POT-010 | Ala Hodi (Everyday Potato Curry) | Potato | Potato | Category workbook: Potato | New record (ID collision resolved by renumbering) |
| POT-011 | Potato Tempered (Pulse Recipe) | Potato | Potato | Category workbook: Potato | New record (ID collision resolved by renumbering) |
| PUM-001 | Sri Lankan Pumpkin Curry with Coconut Milk | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-002 | Sri Lankan Pumpkin Curry with Mustard Coconut Milk | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-003 | Creamy Sri Lankan Pumpkin Curry – Wattakka Kalu Pol | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-004 | Pumpkin Curry (Wattaka Kalu Pol) | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-005 | Sri Lankan Pumpkin Curry (Wattakka Curry) with Tempering | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-006 | Sri Lankan Pumpkin Curry in a Clay Pot | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-007 | Sri Lankan Pumpkin Curry with Homemade Curry Powder | Pumpkin | Pumpkin | Master_Final.xlsx | Master record |
| PUM-008 | Wattakka Maluwa – Coconut Milk and Roasted Coconut Paste | Pumpkin | Pumpkin | Category workbook: Pumpkin | New record (ID collision resolved by renumbering) |
| PUM-009 | Wattakka Kalu Pol Maluwa | Pumpkin | Pumpkin | Category workbook: Pumpkin | New record (ID collision resolved by renumbering) |
| RIC-001 | Traditional Kiribath (Sri Lankan Milk Rice) | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-002 | Kiri Bath (Milk Rice) with Cardamom | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-003 | Two-Ingredient Kiribath | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-004 | Easy Sri Lankan Yellow Rice (Kaha Bath) | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-005 | Sri Lankan Yellow Rice (Kaha Bath) – One-Pot | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-006 | Sri Lankan Yellow Rice (Kaha Bath) with Ghee and Lemongrass | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-007 | Fragrant Sri Lankan Ghee Rice | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-008 | Sri Lankan Chicken Biryani (Buriyani) | Rice | Rice | Master_Final.xlsx | Master record |
| RIC-009 | Sri Lankan Chicken Biriyani with Potatoes and Eggs | Rice | Rice | Master_Final.xlsx | Master record |
