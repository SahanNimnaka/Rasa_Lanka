# RasaLanka 2.0 — Phase 2 Evidence Package

**Status:** Evidence complete for owner/specialist review. **No recipe data is approved or changed by this package.**
**Prepared:** 2026-12-08
**Authoritative source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`
**SHA-256:** `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` (re-verified unchanged before and after this pass)
**Scope:** 47 active recipes, 6 customer-facing categories, 744 ingredient rows.

This package replaces no earlier artifact. It consolidates the Phase 2 evidence into the five deliverables requested for approval and records where earlier reports/workbooks agree, add evidence, or leave a gap.

---

## 1. The five deliverables

| # | Deliverable | File | What it settles |
|---|---|---|---|
| 1 | Source verification | [`01_SOURCE_VERIFICATION.md`](01_SOURCE_VERIFICATION.md) | Access status, live-source facts and source classification for all 47 recipes; machine-readable ledger in `SOURCE_VERIFICATION_LEDGER.csv` |
| 2 | Identity and category reconciliation | [`02_IDENTITY_AND_CATEGORY_RECONCILIATION.md`](02_IDENTITY_AND_CATEGORY_RECONCILIATION.md) | 47 active identities, 5 duplicate links, 9 same-ID collisions, 3 related variations, 3 Fish exclusions and the removed-record note error |
| 3 | Ingredient quantity evidence | [`03_INGREDIENT_QUANTITY_EVIDENCE.md`](03_INGREDIENT_QUANTITY_EVIDENCE.md) | 744-row quantity inventory; the 131 row-level issues; evidence tables for CHI-004, CHI-008, JAC-004, POT-007, PUM-007, DHA-004 and BRI-002; 3 unresolved items |
| 4 | Yield and cooking-time reconciliation | [`04_YIELD_AND_TIME_RECONCILIATION.md`](04_YIELD_AND_TIME_RECONCILIATION.md) | Full 47-row master-vs-live-source comparison; 8 time discrepancies and 5 yield-basis conflicts; passive-time findings |
| 5 | Consolidated decision and expert-review register | [`05_DECISION_AND_EXPERT_REVIEW_REGISTER.md`](05_DECISION_AND_EXPERT_REVIEW_REGISTER.md) | P2-01…P2-15 consolidated with new evidence, priorities, owners, gates and the specialist-review queue |

`SOURCE_VERIFICATION_LEDGER.csv` is the machine-readable backing for deliverables 1 and 4. The earlier controlled registers (`RECIPE_DATA_ISSUE_REGISTER.xlsx`, `REMAINING_46_INGREDIENT_QUANTITY_DETAILED_REVIEW.md`, `RECIPE_IDENTITY_MAPPING.xlsx`, `RECIPE_SOURCE_VERIFICATION.xlsx`) remain the row-level evidence of record and are not overwritten.

---

## 2. What was newly done in this pass

1. **All 47 source pages were attempted live on 2026-12-08**, not just the 18 previously rechecked. 44 returned HTTP 200; DHA-007 and PUM-003 returned HTTP 403 bot challenges; JAC-007 returned 200 on the first request and 403 on a later one.
2. **Structured schema.org recipe cards (JSON-LD) were extracted from 41 of 47 pages.** This produced a consistent live reading of yield, prep/cook/total time and ingredient lists. Four pages are text-only but accessible (BRI-001, BRI-002, BRI-007, PUM-006); two are blocked (DHA-007, PUM-003).
3. **Every named issue was rechecked against the live page and confirmed**, not merely carried forward:
   - CHI-004: all 11 “unspecified” quantities are present on the live card; method-only onion still missing from the list.
   - CHI-008: the cited URL now redirects to The Cook Up edition; current card combines salt and black pepper “to taste”.
   - JAC-004: 10 min prep / 12 h cook / 12 h 10 min total confirmed; salt and method-only ginger remain unresolved.
   - POT-007: 6 tbsp oil and 4–5 curry leaves in the list vs 4 tbsp and 5–8 leaves in the method confirmed.
   - PUM-007: visible ingredient prose uses tbsp for about 7 spice rows while the recipe card uses tsp confirmed.
   - DHA-004: card states 1 tsp salt and ½ cup water (increase to 1 cup); prior ½ tsp salt body-text variant recorded, not silently resolved.
   - BRI-002: curry leaves still listed without an amount.
4. **A direct master-vs-live-source yield/time comparison was built for all 47 recipes.** It found 8 time discrepancies and 5 yield-basis conflicts, including two not previously captured (POT-005 prep/total and the passive-time nature of five source totals).
5. **The removed-recipes rice note was checked against the 744 rows.** Two IDs are still wrong: the note names CHI-004 and PUM-002; the rice-bearing active rows are in CHI-003, PUM-003, PUM-004 and PUM-007.

---

## 3. Headline results

| Area | Result | Evidence |
|---|---|---|
| Active inventory | 47 recipes; 744 ingredient rows; no duplicate active ID, name or URL | Authoritative workbook, unchanged |
| Source access | 44 accessible, 2 unavailable (403), 1 intermittent (200 then 403) | `01_SOURCE_VERIFICATION.md`, ledger |
| Source classification | 26 accessible/consistent, 18 conflicting, 1 outdated, 2 unavailable | Ledger `Source_Classification` |
| Quantity inventory | 625 numeric, 50 ranges, 26 size/length, 24 to taste, 13 unspecified, 6 as needed | 744-row accounting |
| Row-level quantity issues | 131 rows; 211 register issues (189 active-recipe, 22 cross-cutting/removed) | `RECIPE_DATA_ISSUE_REGISTER.xlsx` |
| Issue disposition | 27 verified, 111 proposed, 37 expert-validation, 3 unresolved, 33 not applicable | Same register |
| Identity | 5 duplicate links, 9 same-ID collisions, 3 related variations, 3 Fish exclusions | `02_…`, `RECIPE_IDENTITY_MAPPING.xlsx` |
| Yield/time | 8 time discrepancies; 5 yield-basis conflicts; 5 assumed and 7 interpreted yields | `04_…` |
| Decisions | P2-01…P2-15 remain open; no recommendation is an approval | `05_…` |

---

## 4. Governing rules (unchanged)

- The authoritative master is the file and hash above. It is not modified by this package.
- CHI-004 v3 is a recipe-specific approved artifact and is **not** merged into the master.
- Exact source quantity wording, units and source references are preserved. No quantity is invented, no range endpoint is selected, and no unsupported conversion is made.
- The six customer-facing categories are Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos remain Jackfruit subtypes.
- `Dhal` → `Parippu` is a proposed display mapping only; the source label is preserved.
- Rice and Fish remain excluded as main categories.
- No import, schema finalisation, application development or AI training is authorised.
- No Git staging, commit or push is authorised.

---

## 5. Stop gate

**Phase 2 existing-dataset preservation and structural-validation scope is formally approved 2026-12-09.** The following external expert/nutrition or broader recipe-release items remain open outside that approval:

- owner approval of the Dhal→Parippu display mapping and the identity dispositions;
- owner decisions on CHI-004 v3 handling, CHI-008 authoritative edition, JAC-004 method-only ginger, and the removed-record note;
- Sri Lankan recipe-expert decisions on POT-007, PUM-007, DHA-004, JAC-008, the 5 assumed and 7 interpreted yields, and the 6 main-ingredient ranges;
- nutrition-reviewer validation of the age/portion factors;
- owner approval before any substantive master edit, import, schema or development work.

Do not change recipe data, merge CHI-004 v3, or start schema/import work until those decisions are recorded with a date and named approver. See `05_DECISION_AND_EXPERT_REVIEW_REGISTER.md`.
