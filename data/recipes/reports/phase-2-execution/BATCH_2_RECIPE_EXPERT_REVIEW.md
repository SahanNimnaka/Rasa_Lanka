# Batch 2 — Sri Lankan Recipe Expert Review Package

**Status:** AWAITING EXPERT REVIEW - **12 required questions** issued (R-12 not required after P2-05 Alternative A); **0 responses recorded**.
**Date prepared:** 2026-12-08
**Reviewer type required:** Sri Lankan recipe/cuisine expert with practical knowledge of the dishes and their regional/home-cooking conventions.
**Authority:** under Phase 1 **P1-16**, the expert's answers are evidence-based recommendations. They do **not** approve a recipe or transfer final authority from the owner (P1-15).
**Evidence base:** `phase-2-deliverables/01`–`05` and `SOURCE_VERIFICATION_LEDGER.csv`.
**Response tracker:** [`../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv`](../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv)
**Owner-facing decisions fed:** P2-01, P2-06, P2-07, P2-08, P2-09, P2-10, P2-11. P2-05 was resolved by the owner as Alternative A on 2026-12-09, so R-12 is not required.

---

## 1. Instructions to the reviewer

For each item:

1. Read the **source fact** and the **current master treatment** separately. Do not treat the current master value as evidence of what the source says.
2. Answer the specific question with one of the listed options, or state a different answer.
3. If you supply a number or a unit that is not in the source, mark it **expert-supplied** so it is never recorded as source-stated.
4. State confidence (High / Medium / Low) and any caveat.
5. Sign and date the item.

Rules for this review:

- Do not silently reconcile a list-versus-method conflict or a card-versus-prose unit conflict.
- If the source is genuinely ambiguous, say so and give the safest practical interpretation **separately** from the source fact.
- Do not edit any workbook or source file.
- The reviewer may decline an item as outside their competence; record that explicitly.

---

## 2. Source facts vs assumptions — review register

Legend: **Source fact** = what the cited page says. **Master** = what the workbook currently stores. **Assumption/interpretation** = a choice made without explicit source support.

| ID | Recipe(s) | Source fact | Current master | Assumption / interpretation | Question |
|---|---|---|---|---|---|
| **R-1** | POT-007 | List: coconut oil 6 tbsp, curry leaves 4–5 leaves. Method: oil 4 tbsp plus “a few tablespoons” later; curry leaves 5–8 leaves. | List values: 6 tbsp oil; 4–5 leaves. | Master follows the ingredient list and does not record the method’s extra oil. | Which statement best represents one published batch: list, method, or a documented combination? |
| **R-2** | PUM-007 | Recipe card/JSON-LD uses **teaspoons** for 10 rows; visible prose uses **tablespoons** for the same rows (≈3×). | Card values (tsp). | Master assumes the card is authoritative. | Is the prose a systematic typo, or are the card values deliberately scaled down? Which unit represents the intended dish? |
| **R-3** | DHA-004 | Card: salt **1 tsp**; water **½ cup**, “increase to 1 cup if needed”. A prior issue log records a **½ tsp** salt body-text variant; current live prose says season and adjust. | Salt 1 tsp; water ½–1 cup. | Master treats the card’s 1 tsp as canonical and keeps the water adjustment as a range. | Is the intended salt 1 tsp, ½ tsp, or “to taste”? Is ½–1 cup a genuine range or a fixed ½ cup with an adjustment? |
| **R-4** | JAC-008 | Card: prep 25, total 25, **no cook time**. Method: boil ~15 min, then 1–3 min. | 25 / 10 / 35. | The 10-minute cook is an estimate; the total 35 exceeds the card’s 25. | Which time representation should be published: card-faithful, current flagged, or method-based? |
| **R-5** | BRI-002 | Live page lists “Curry leaves” with **no amount**. | `unspecified`. | None — the master correctly records the gap. | Is a typical amount appropriate, and if so how much? It would be recorded as expert-supplied, not source-stated. |
| **R-6** | JAC-004 | Ginger appears **only in the method**, with no amount, absent from the list. Salt list: “to your taste”; method adds about ½ tsp then ¼ tsp (~¾ tsp total). Time 10/720/730 confirmed correct. | Ginger row `unspecified`; salt `to taste`. | The method-only ginger row is an editorial addition; salt is kept qualitative. | Keep the ginger row? At what amount? Is the method salt traditional, and should salt remain “to taste”? |
| **R-7** | BRI-001, BRI-006, BRI-007, JAC-006, JAC-007, DHA-006, POT-008 | Source yields: BRI-001 2–3; BRI-006 card 3 / page 3–4; BRI-007 4–5; JAC-006 card 6 / page 6–8; JAC-007 5–6; DHA-006 “serves 2 or 4 as a side”; POT-008 “2 servings” / 3–4 as a side. | 2.5, 3.5, 4.5, 7, 5.5, 4, 3.5. | These are range midpoints or side-dish choices; the basis is not flagged in the master. | For each, confirm the current value or give the value you would publish on a main-dish basis. |
| **R-8** | BRI-005, DHA-003, CHI-001, CHI-007, POT-005 | No source yield stated. CHI-001 has 4 bone-in thighs (~680 g); CHI-007 uses 3 lb chicken; POT-005 uses 4 large potatoes. | 4, 4, 4, 6, 4. | All five are assumed, not source-stated. | Are these realistic main servings? If not, what should each be? |
| **R-9** | CHI-003 | Recipe card yield **4**; nutrition panel reports **5**. | 4, with a note recording both. | Master chooses the card value. | Which is correct for the dish as written: 4, 5, or a 4–5 range? |
| **R-10** | BRI-005, BRI-007, PUM-001, PUM-007, JAC-003, JAC-007, JAC-008 | Main-ingredient ranges: 4–6 small brinjal; 1–2 large brinjal; 450–500 g pumpkin; 150–200 g pumpkin; 20–25 jackfruit pods; 500–600 g polos; 200–300 g jackfruit. PUM-001’s 450–500 g is a publisher conversion of 1 lb. | Exact ranges retained. | No planning value is chosen; PUM-001 is a conversion artefact, not a cooking choice. | Is a single planning value needed, and what is it? Or should the range be retained with min/max fields? |
| **R-11** | BRI-005, CHI-001, DHA-001, POT-003, POT-007 | Source totals include passive/step time: 10 min rest; 30 min marinate; 20–30 min soak; 15–20 min boil; ~15 min extra simmer. | Active prep + cook only; totals omit the passive phase. | The master reports active time but labels it as total. | Should each phase be shown as passive, folded into active, excluded, or adjusted? |
| **R-12** | CHI-008 | Cited SBS URL redirects to The Cook Up edition. Current card: "salt and black pepper, to taste". Earlier SBS edition: salt separately + **½ tsp black pepper**. | Combined "to taste" row. | Master follows the current combined wording. | **Not required** - P2-05 Alternative A (2026-12-09) selected the current edition and combined row. |
| **R-13** | DHA-001…DHA-007 | Source main-ingredient label is `Dhal`; approved customer category is `Parippu`; several recipe names already use “Parippu”. | Source label `Dhal`; no display crosswalk applied. | The display mapping is proposed, not accepted. | Is `Parippu` the correct customer-facing term, and is a display-only mapping from `Dhal` acceptable? |

---

## 3. Focused questions and options

### R-1 — POT-007
**Question:** Which quantities best represent the intended dish for one published batch?
- A. Ingredient list: 6 tbsp oil; 4–5 curry leaves.
- B. Method: 4 tbsp oil plus “a few tablespoons” as needed; 5–8 curry leaves.
- C. Combination: 6 tbsp total oil (4 tbsp initial + up to 2 tbsp later); 5–8 curry leaves.
- D. Other (state exactly).

### R-2 — PUM-007
**Question:** Which unit statement represents the intended dish?
- A. Card teaspoons (current master).
- B. Prose tablespoons (≈3× stronger).
- C. Mixed — state which rows use tsp and which use tbsp.
- D. Other.

### R-3 — DHA-004
**Question:** What salt and water representation should be published?
- A. Salt 1 tsp; water ½–1 cup (current).
- B. Salt ½ tsp; water ½–1 cup.
- C. Salt “to taste”; water ½–1 cup.
- D. Other.

### R-4 — JAC-008
**Question:** Which time representation should be published?
- A. Card-faithful: prep 25, cook not stated, total 25.
- B. Current: 25/10/35, flagged “exceeds source total”.
- C. Method-based: prep 25, cook ~16–18, total ~41–43.
- D. Other.

### R-5 — BRI-002
**Question:** Is a typical curry-leaf amount appropriate for this dish?
- A. Leave `unspecified`; exclude from scaling.
- B. Expert-supplied amount: ______.
- C. Remove the row.
- D. Other.

### R-6 — JAC-004
**Question:** Ginger and salt disposition?
- A. Keep ginger `unspecified`; salt `to taste`; record method salt as evidence.
- B. Remove ginger row; salt `to taste`.
- C. Keep ginger with expert-supplied amount: ______; salt `to taste`.
- D. Fix salt at ~¾ tsp.
- E. Other.

### R-7 — Seven interpreted yields
For each: BRI-001 (2.5), BRI-006 (3.5), BRI-007 (4.5), JAC-006 (7), JAC-007 (5.5), DHA-006 (4), POT-008 (3.5).
- Keep current / set lower bound / set upper bound / other value ______.
- State the main-dish basis for each.

### R-8 — Five assumed yields
For each: BRI-005 (4), DHA-003 (4), CHI-001 (4), CHI-007 (6), POT-005 (4).
- Keep / revise to ______.
- Use a consistent main-ingredient-per-person basis.

### R-9 — CHI-003
- A. 4. B. 5. C. Range 4–5. D. Other.

### R-10 — Seven main-ingredient ranges
For each: keep range / planning value ______ / min-max fields.
- BRI-005 4–6 small; BRI-007 1–2 large; PUM-001 450–500 g; PUM-007 150–200 g; JAC-003 20–25 pods; JAC-007 500–600 g; JAC-008 200–300 g.
- Note: PUM-001 is a publisher conversion of 1 lb.

### R-11 — Passive and step time
For each: BRI-005 +10 rest; CHI-001 +30 marinate; DHA-001 +20–30 soak; POT-003 +15–20 boil; POT-007 +15 simmer.
- Passive / active / exclude / adjust to ______.

### R-12 - CHI-008 split - NOT REQUIRED (P2-05 Alternative A, 2026-12-09)
- A. Yes, salt `to taste` + ½ tsp pepper.
- B. No, keep combined “to taste”.
- C. Other.

### R-13 — Dhal → Parippu
- A. Yes — map display only; keep source `Dhal`.
- B. Use `Dhal` everywhere.
- C. Use both (`Dhal / Parippu`).
- D. Other.

---

## 4. Structured response template

Copy one block per review item. Attach or paste evidence if you consulted an additional source.

```
Review ID: R-__
Reviewer name: ______________________
Role / qualification: ______________________
Affiliation (optional): ______________________
Date (YYYY-MM-DD): __________

Answer option: ____   (or state the full answer)
Answer details: ________________________________________________
Expert-supplied value (if any): ________________________________
Unit / basis: _________________________________________________
Confidence: High / Medium / Low
Rationale: ____________________________________________________
Source fact vs expert opinion: _______________________________
Caveats / limitations: _______________________________________
Signature: ______________________
```

**Mandatory distinctions in every answer:**

| Field | Meaning |
|---|---|
| Source fact | What the cited page says, quoted or closely paraphrased |
| Expert opinion | Your professional judgement about the intended dish |
| Expert-supplied value | A number/unit you provide that is not in the source |
| Recommendation | What you advise the owner to record |

---

## 5. Handling rules after responses return

1. Record the reviewer's **actual name, qualification, date and answer**; never invent or infer a response.
2. Keep the source fact, expert opinion and expert-supplied value in separate fields.
3. A completed R item is **evidence**, not approval. The owner still records the P2 decision separately.
4. If an item is declined or cannot be resolved, mark it **Unresolved — no expert evidence** and keep the affected recipe out of the approved set.
5. Do not change any recipe value until the owner authorises a correction batch (P2-14).
6. Update the tracker status from `Open` to `Answered`, `Declined` or `Unresolved`.

---

## 6. Outstanding questions report

| ID | Recipe(s) | Status | Blocking effect |
|---|---|---|---|
| R-1 | POT-007 | Open — awaiting reviewer | Blocks P2-08 and POT-007 approval |
| R-2 | PUM-007 | Open — awaiting reviewer | Blocks P2-08 and PUM-007 approval |
| R-3 | DHA-004 | Open — awaiting reviewer | Blocks P2-08 and DHA-004 approval |
| R-4 | JAC-008 | Open — awaiting reviewer | Blocks P2-11 and JAC-008 time approval |
| R-5 | BRI-002 | Open — awaiting reviewer | Blocks P2-07 and BRI-002 approval |
| R-6 | JAC-004 | Open — awaiting reviewer | Blocks P2-06 and JAC-004 approval |
| R-7 | 7 recipes | Open — awaiting reviewer | Blocks P2-10 and scaled quantities |
| R-8 | 5 recipes | Open — awaiting reviewer | Blocks P2-10 and scaled quantities |
| R-9 | CHI-003 | Open — awaiting reviewer | Blocks P2-10 and CHI-003 yield |
| R-10 | 7 main ranges | Open — awaiting reviewer | Blocks P2-09 and scaled quantities |
| R-11 | 5 recipes | Open — awaiting reviewer | Blocks P2-11 and time claims |
| R-12 | CHI-008 | Not required - P2-05 Alternative A (2026-12-09) | No longer blocks |
| R-13 | DHA-001…007 | Open — awaiting reviewer | Blocks P2-01 and category closure |

**Who must act:** the project owner must appoint or engage the reviewer. No reviewer has been contacted or has responded in this work. No response has been fabricated.

---

## 7. Batch 2 status

| Criterion | Status |
|---|---|
| Clean review package prepared | Complete |
| Source facts separated from assumptions | Complete |
| Exact conflicting evidence and source refs included | Complete |
| Focused questions and options | Complete |
| Structured response template | Complete |
| Reviewer name / qualification / date recorded | Not supplied |
| R-1...R-11 and R-13 answered | 0 of 12 required |
| Expert recommendations recorded | None |
| Issues that cannot be resolved from available evidence | R-5 (no source amount), R-6 (method-only ginger), R-13 (term acceptability) — pending reviewer |

**Batch 2 cannot close until a qualified reviewer returns real, attributable answers.**
