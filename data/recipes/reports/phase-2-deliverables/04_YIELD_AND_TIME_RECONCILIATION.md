# Deliverable 4 — Yield and Cooking-Time Reconciliation

**Status:** Evidence complete; **no yield or time value was changed.**
**Date:** 2026-12-08
**Authoritative source:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75…d6ff4`)
**Live evidence:** all 47 source pages attempted 2026-12-08; 41 structured recipe cards extracted. See `SOURCE_VERIFICATION_LEDGER.csv`.
**Scope:** 47 active recipes.

---

## 1. Method

For each recipe the verifier compared:

- master `yield_people`, `yield_text`, `yield_basis`;
- master `prep_min`, `cook_min`, `total_min` and their basis labels;
- live source `recipeYield`, `prepTime`, `cookTime`, `totalTime` from the schema.org card, plus method text where the card was silent or inconsistent.

ISO-8601 durations were converted to minutes (e.g. `PT12H0M` = 720). A blank live value means “not stated on the card”, not zero. This distinction matters for BRI-003, whose card shows `PT0M` prep: that is treated as **prep not stated**, not as a measured zero-minute preparation.

---

## 2. Yield reconciliation

### 2.1 Classification of the 47 yields

| Basis | Count | Recipes |
|---|---:|---|
| Source-stated single number | 34 | Includes BRI-003 (“4 portions”) and CHI-003 (card 4) |
| Explicitly assumed | 5 | BRI-005, DHA-003, CHI-001, CHI-007, POT-005 |
| Interpreted (range midpoint or side-dish choice) | 7 | BRI-001, BRI-006, BRI-007, JAC-006, JAC-007, DHA-006, POT-008 |
| Source conflict (two values) | 1 | CHI-003 — card 4 vs nutrition panel 5 |
| **Total** | **47** | |

The 7 interpreted yields are the main yield-basis risk: the current master does not always flag them. The prior master had `Yield_Basis` and `Source_Yield_Text` fields that the current master dropped; restoring them is proposed, not approved.

### 2.2 Yield findings that need a decision

| Recipe | Master | Live source | Finding | Proposed disposition |
|---|---|---|---|---|
| BRI-003 | 4, “4 portions”, source-stated | 4 Portions | **Verified**; the earlier “basis undocumented” gap is closed | Keep 4; record source-stated basis |
| CHI-003 | 4, card value, note says nutrition 5 | Card 4; nutrition panel “Yield: 5” | Genuine source conflict | Keep 4; retain both values; expert/owner confirms which is authoritative |
| BRI-006 | 3.5 | Card “3” / “3–4” | Midpoint of a range, not a single source number | Keep 3.5; flag `Interpreted – range midpoint`; record min/max |
| JAC-006 | 7 | Structured card 6; page text “serves 6–8” | Midpoint of 6–8; the card alone would give 6 | Keep 7; flag interpreted; record min/max; expert confirms |
| POT-008 | 3.5 | “2 servings”; also “3–4 as a side” | Master uses a side-dish midpoint, not the main yield | Keep 3.5; flag `Side-dish value chosen`; owner confirms side-vs-main basis |
| DHA-006 | 4 | “Serves 2 or 4 as a side” | Master chooses the side value | Keep 4; flag `Side-dish value chosen`; owner confirms |
| BRI-001, BRI-007, JAC-007 | 2.5, 4.5, 5.5 | No live structured card captured this pass | Values rest on the prior source text (“2–3”, “4–5”, “5–6”) | Keep; flag interpreted; re-verify if a card becomes available |
| BRI-005, DHA-003, CHI-001, CHI-007, POT-005 | 4, 4, 4, 6, 4 | No yield stated | Assumed, not source-stated | Keep as assumed; recipe expert confirms using a consistent main-ingredient amount per person |

**No yield value is wrong on its face** except where two source values conflict (CHI-003). The problem is **basis documentation**, not arithmetic. A yield chosen by midpoint or side-dish policy must not be presented as source-stated.

---

## 3. Time reconciliation

### 3.1 Eight time discrepancies

| Recipe | Master P/C/T | Live source P/C/T | Difference | Finding |
|---|---|---|---|---|
| BRI-003 | 15/30/**45** | 0/30/**30** | Total −15 | Source total is 30; master 45 contradicts it. Prep is not stated on the card. |
| BRI-005 | 15/20/**35** | 15/20/**45** | Total +10 | Source total includes a 10-minute rest/pickle period. |
| CHI-001 | 10/45/**55** | 10/45/**85** | Total +30 | Source total includes 30 minutes marinating/resting. |
| DHA-001 | 5/10/**15** | 5/10/**35** | Total +20 | Source total includes a 20–30 minute lentil soak. |
| JAC-008 | 25/10/**35** | 25/–/**25** | Total −10 | Source total is 25 with no cook time; master adds an estimated 10-minute cook that exceeds the source total. |
| POT-003 | 10/30/**40** | 10/30/**55** | Total +15 | Source total includes a 15–20 minute potato boil. |
| POT-005 | **10**/15/**25** | **5**/15/**20** | Prep −5; total −5 | Master prep and total are both 5 minutes higher than the source. |
| POT-007 | 10/55/**65** | 10/55/**80** | Total +15 | Source total includes about 15 minutes extra simmering. |

These are **not all errors**. Five are passive/step-time presentation gaps: the master records active prep + cook but omits soaking, resting or boiling time that the source includes in its total. Two are genuine master overstatements (BRI-003 and JAC-008). One is a master overstatement of both prep and total (POT-005).

### 3.2 Passive-time and step-time evidence

| Recipe | Source total | Active prep + cook | Passive/step time | Evidence |
|---|---:|---:|---:|---|
| BRI-005 | 45 | 35 | 10 | Pickle rests 10 minutes before serving |
| CHI-001 | 85 | 55 | 30 | Marinate “overnight or at least half an hour” |
| DHA-001 | 35 | 15 | 20 | Lentils soak 20–30 minutes |
| POT-003 | 55 | 40 | 15 | Potatoes boil 15–20 minutes before tempering |
| POT-007 | 80 | 65 | 15 | Potatoes boil, then extra simmer/water evaporation |
| JAC-004 | 730 | 10 + 720 | 20–30 extra | 12-hour slow cook then 20–30 minutes uncovered to thicken |
| BRI-003 | 30 | 30 | 0 | Source card has no separate prep |
| JAC-008 | 25 | method ~16–18 | — | Card total 25; method boils ~15 min then 1–3 min |

**Recommendation (not applied):** add three fields in a future approved version — `Source_Stated_Total_Min`, `Passive_Time_Min` and `Hands_On_Time_Min` — so the source total and the active total can both be shown. This resolves five discrepancies without changing the active prep/cook values. It is a schema/presentation proposal, not a data edit, and requires owner approval (P2-11).

### 3.3 JAC-004 — the 12-hour slow cook is correct

The live card confirms prep 10, cook 720, total 730. The master matches. The recipe is a slow-cooker/Instant Pot recipe with a long unattended phase and a 20–30 minute thickening finish. It should be **flagged as unattended/slow-cooker** and either excluded from time averages or given a separate hands-on time. No value change is proposed.

### 3.4 Time estimates and derived values

| Pattern | Recipes | Current status | Proposed basis label |
|---|---|---|---|
| No source times at all | BRI-001, BRI-002, BRI-007 | Prep/cook estimated | `Estimated – no source time` |
| Source total only; split estimated | DHA-006, JAC-005 | Total source-stated; prep/cook estimated | `Estimated split of source total` |
| Source prep + total; cook derived | CHI-007 | Cook 30 = 75 − 45 | `Derived (source total − prep)` |
| No source total; master total = prep + cook | CHI-008, DHA-003, DHA-005, POT-006, PUM-004 | Total is arithmetic, not source-stated | `Derived – prep + cook` |
| Method-derived cook | JAC-007 | Cook 60 from 30 + 30 minutes; prep estimated | `Derived from method` |
| Source card inconsistent with method | JAC-008 | Card 25 total; method ~16–18 cook | Expert chooses option (a), (b) or (c) below |

**JAC-008 options for the expert:**

- (a) Use the card: prep 25, cook not stated, total 25. Most faithful to the card, but hides the method’s cooking phase.
- (b) Keep the current 25/10/35 and flag “exceeds source total”. Transparent but internally inconsistent.
- (c) Use the method: cook ~16–18, total ~41–43. Most realistic, but the card’s 25-minute total is contradicted.

No option is chosen here.

---

## 4. Full 47-recipe comparison

`Master P/C/T` and `Live source P/C/T` are minutes. `–` means not stated/captured. Full machine-readable detail, including source URLs and evidence notes, is in `SOURCE_VERIFICATION_LEDGER.csv`.

| ID | Master yield (text / basis) | Live source yield | Master P/C/T | Live source P/C/T | Finding |
|---|---|---|---|---|---|
| BRI-001 | 2.5 (2–3 servings / Source range – midpoint used) | – | 15/25/40 | – | no source times; yield from prior source check |
| BRI-002 | 2 (2 servings / Source-stated) | – | 15/25/40 | – | no source times; yield 2 confirmed live |
| BRI-003 | 4 (4 portions / Source-stated) | 4 Portions | 15/30/45 | 0/30/30 | source total 30 vs master 45; prep 0 vs 15 |
| BRI-004 | 6 (6 servings / Source-stated) | 6 | 10/30/40 | 10/30/40 | consistent |
| BRI-005 | 4 (Not stated / Estimated (not stated in source)) | – | 15/20/35 | 15/20/45 | source total 45 includes 10 min rest; master 35 |
| BRI-006 | 3.5 (3–4 servings / Source range – midpoint used) | 3 / 3 -4 | 5/30/35 | 5/30/35 | interpreted midpoint of 3–4; card also shows 3 |
| BRI-007 | 4.5 (4–5 servings / Source range – midpoint used) | – | 15/25/40 | – | no source times; yield from prior source check |
| BRI-008 | 4 (4 / Source-stated) | 4 | 10/30/40 | 10/30/40 | consistent |
| BRI-009 | 5 (5 / Source-stated) | 5 | 20/60/80 | 20/60/80 | consistent |
| BRI-010 | 1 (1 serving / Source-stated) | 1 | 10/10/20 | 10/10/20 | consistent |
| CHI-001 | 4 (Not stated (4 bone-in thighs, about 680 g) / Estimated (not stated in source)) | – | 10/45/55 | 10/45/85 | source total 85 includes 30 min marinate/rest; master 55 |
| CHI-003 | 4 (4 (recipe card); 5 in nutrition panel / Source-stated (recipe card value used)) | 4 | 15/60/75 | 15/60/75 | card 4 vs nutrition panel 5; master uses 4 |
| CHI-004 | 6 (6 servings / Source-stated) | 6 | 10/60/70 | 10/60/70 | times consistent; 11 quantities recovered from live card |
| CHI-005 | 4 (4 servings / Source-stated) | 4 | 35/20/55 | 35/20/55 | consistent |
| CHI-006 | 4 (4 servings / Source-stated) | 4 | 15/20/35 | 15/20/35 | consistent |
| CHI-007 | 6 (Not stated (3 lb chicken) / Estimated (not stated in source)) | – | 45/30/75 | 45/–/75 | card prep 45/total 75; cook 30 derived (75−45) |
| CHI-008 | 4 (4 people / Source-stated) | 4 | 40/40/80 | 40/40/– | no source total; card prep 40/cook 40; edition conflict on salt/pepper |
| DHA-001 | 4 (4 servings / Source-stated) | 4 | 5/10/15 | 5/10/35 | source total 35 includes 20–30 min soak; master 15 |
| DHA-002 | 4 (4 servings / Source-stated) | 4 | 10/20/30 | 10/20/30 | consistent |
| DHA-003 | 4 (Not stated / Estimated (not stated in source)) | – | 10/30/40 | 10/30/– | no source total; master total = prep + cook |
| DHA-004 | 4 (4 servings / Source-stated) | 4 | 10/20/30 | 10/20/30 | consistent |
| DHA-005 | 8 (8 people / Source-stated) | 8 | 15/25/40 | 15/25/– | no source total; master total = prep + cook |
| DHA-006 | 4 (2 as a main, 4 as a side / Source gives main/side – side value used) | Serves 2 or 4 as a side | 10/30/40 | –/–/40 | side value 4; source "2 or 4 as a side"; split estimated |
| DHA-007 | 4 (4 servings / Source-stated) | – | 10/25/35 | – | source unavailable today (HTTP 403); prior check only |
| JAC-001 | 6 (6 servings / Source-stated) | 6 | 10/70/80 | 10/70/80 | consistent |
| JAC-002 | 4 (4 servings / Source-stated) | 4 / 4 Servings | 20/30/50 | 20/30/50 | consistent |
| JAC-003 | 4 (4 servings / Source-stated) | 4 | 30/60/90 | 30/60/90 | consistent |
| JAC-004 | 4 (4 servings / Source-stated) | 4 | 10/720/730 | 10/720/730 | source 10 min prep + 12 h cook; master matches; salt/ginger unresolved |
| JAC-005 | 4 (4 servings / Source-stated) | Serves 4 | 15/60/75 | –/–/75 | source total 75; split estimated |
| JAC-006 | 7 (6–8 people / Source range – midpoint used) | 6 | 30/120/150 | 30/120/– | interpreted midpoint of 6–8; structured card shows 6 |
| JAC-007 | 5.5 (Serves 5–6 / Source range – midpoint used) | – | 20/60/80 | – | no source times; cook 60 derived from method |
| JAC-008 | 4 (4 servings / Source-stated) | 4 | 25/10/35 | 25/–/25 | source total 25 with no cook; master 35 exceeds it |
| POT-001 | 4 (4 servings / Source-stated) | 4 / 4 servings | 10/20/30 | 10/20/30 | consistent |
| POT-002 | 4 (4 servings / Source-stated) | 4 | 10/25/35 | 10/25/35 | consistent |
| POT-003 | 4 (4 servings / Source-stated) | 4 | 10/30/40 | 10/30/55 | source total 55 includes 15–20 min boil; master 40 |
| POT-004 | 3 (3 servings / Source-stated) | 3 | 20/20/40 | 20/20/40 | consistent |
| POT-005 | 4 (Not stated / Estimated (not stated in source)) | 4 / 4 sides | 10/15/25 | 5/15/20 | source prep 5/total 20; master prep 10/total 25 |
| POT-006 | 6 (6 people / Source-stated) | 6 | 15/25/40 | 15/25/– | consistent |
| POT-007 | 4 (4 / Source-stated) | 4 | 10/55/65 | 10/55/80 | source total 80 includes ~15 min extra simmer; master 65 |
| POT-008 | 3.5 (2 as a main, 3–4 as a side / Source gives main/side – side range midpoint used) | 2 servings | 5/8/13 | 5/8/– | card main yield 2; 3–4 as a side; master 3.5 side midpoint |
| PUM-001 | 4 (4 servings / Source-stated) | 4 | 10/20/30 | 10/20/30 | consistent |
| PUM-002 | 6 (6 servings / Source-stated) | 6 | 8/20/28 | 8/20/28 | consistent |
| PUM-003 | 6 (6 servings / Source-stated) | – | 5/25/30 | – | source unavailable today (HTTP 403); prior check only |
| PUM-004 | 6 (6 people / Source-stated) | 6 | 15/20/35 | 15/20/– | consistent |
| PUM-005 | 4 (4 servings / Source-stated) | 4 | 5/45/50 | 5/45/50 | consistent |
| PUM-006 | 4 (4 / Source-stated) | – | 10/20/30 | – | no structured card; prior check only |
| PUM-007 | 4 (4 servings / Source-stated) | 4 / 4 Servings | 10/30/40 | 10/30/40 | times consistent; unit conflict on spice rows (see 03) |

---

## 5. Recommended dispositions (proposed only)

| # | Recipe | Field | Current | Proposed | Evidence | Approval |
|---|---|---|---|---|---|---|
| 1 | BRI-003 | Total time | 45 | 30 | Live card total 30; steps sum to 30 | Owner + expert (split) |
| 2 | BRI-003 | Prep/cook basis | Estimated | Prep not stated; cook 30 source-stated | Live card | Owner |
| 3 | JAC-008 | Total time | 35 | One of options (a)/(b)/(c) | Card vs method conflict | Recipe expert |
| 4 | POT-005 | Prep, total | 10 / 25 | 5 / 20 | Live card | Owner + expert |
| 5 | BRI-005, CHI-001, DHA-001, POT-003, POT-007 | Total time basis | Active total only | Add source total + passive/step time | Live cards and method | Owner (schema/presentation) |
| 6 | 7 interpreted yields | Yield basis | Not flagged | Flag `Interpreted`; record source text and min/max | Cards/prior source text | Owner + expert |
| 7 | 5 assumed yields | Yield basis | Assumed | Keep assumed; expert confirms | No source yield | Recipe expert |
| 8 | CHI-003 | Yield | 4 | Keep 4; record card 4 vs nutrition 5 | Live card + nutrition panel | Owner + expert |
| 9 | JAC-004 | Time | 10/720/730 | No value change; flag slow-cooker/unattended | Live card | Owner (presentation) |
| 10 | CHI-007, JAC-007 | Cook basis | “As stated” | `Derived` | Source total/method | Owner |

None of these is approved. Item 1 is the highest-confidence correction; item 3 is the most genuinely ambiguous.

---

## 6. Time policy recommendation

Adopt one policy for all recipes before any time edit:

1. Record the source-stated total exactly as the source gives it.
2. Record active prep and active cook separately where the source supports the split.
3. Record passive time (marinate, soak, rest, boil, slow-cook, thicken) separately.
4. Derive a total only when the source gives no total, and label it `Derived`.
5. Do not average a 12-hour slow cook with 30-minute curries without a separate hands-on field.
6. Do not treat a card’s `PT0M` prep as a measured zero; treat it as “not stated”.

This policy is a proposal for owner approval (P2-11); it changes no current value.

---

## 7. Decisions required

| ID | Decision | Owner / expert | Affected |
|---|---|---|---|
| P2-10 | Accept 5 assumed and 7 interpreted yields; resolve CHI-003 4-vs-5; confirm side-dish policy | Recipe expert + owner | 13 recipes |
| P2-11 | Choose the time policy; approve passive-time and source-total fields; resolve BRI-003, JAC-008, POT-005 and the five passive-time cases | Recipe expert + owner | 10 recipes |
| P2-11a | Decide whether JAC-004 is offered by default or flagged as a 12-hour unattended recipe | Owner | JAC-004 |
| P2-13 | Name the approval authority for yield/time changes | Owner | Governance |

See `05_DECISION_AND_EXPERT_REVIEW_REGISTER.md`. No yield or time value is authorised to change by this deliverable.
