# Phase 2 Approval Preparation — Expert Review Package

**Status:** Open — awaiting specialist review. **No item here is an approval.**
**Prepared:** 2026-12-08
**For:** Sri Lankan recipe expert (R) and qualified nutrition reviewer/dietitian (N)
**Companion:** [`00_OWNER_DECISION_SHEET.md`](00_OWNER_DECISION_SHEET.md)
**Rules:** all answers are **advisory evidence** that feed an owner decision. Expert-supplied values must be labelled **expert-supplied**, never source-stated. Do not edit any workbook.

---

## 1. What the reviewer is being asked to do

1. Read the evidence excerpt for each item.
2. Answer the specific question with a clear choice and, where relevant, a value.
3. State confidence (High / Medium / Low) and any caveat.
4. Sign and date each item.
5. Return the completed tracker (`EXPERT_REVIEW_TRACKER.csv`) or this document with answers filled in.

**Do not** silently reconcile list-vs-method, card-vs-prose, or range endpoints. If the source is genuinely ambiguous, say so and give the safest practical interpretation separately from the source fact.

---

## 2. Sri Lankan recipe expert queue (R-1 ... R-13; R-12 not required after P2-05 A)

### R-1 — POT-007: oil and curry leaves, list vs method
- **Recipe:** POT-007 — Sri Lankan Devilled Potato Curry (Ala Thel Dala)
- **Source:** https://islandsmile.org/?p=1905
- **Evidence:** Master/list: coconut oil **6 tbsp**, curry leaves **4–5 leaves**. Method: oil **4 tbsp** plus “a few tablespoons” later, curry leaves **5–8 leaves**. Source total 80 min; master 65.
- **Question:** Which quantities best represent the intended dish for one published batch — the ingredient list, the method, or a documented combination?
- **Options:**
  - A. List: 6 tbsp oil; 4–5 curry leaves.
  - B. Method: 4 tbsp oil (+ “a few tbsp” as needed); 5–8 curry leaves.
  - C. Combination: 6 tbsp total oil (4 tbsp initial + up to 2 tbsp later); 5–8 curry leaves.
  - D. Other (state).
- **Impact:** fat content and tempering flavour; affects nutrition and scaling.
- **Feeds:** P2-08.

### R-2 — PUM-007: teaspoons vs tablespoons across the spice rows
- **Recipe:** PUM-007 — Sri Lankan Pumpkin Curry with Homemade Curry Powder
- **Source:** https://cookingtheglobe.com/?p=10842
- **Evidence:** The recipe card/JSON-LD uses **teaspoons**; the visible ingredient prose uses **tablespoons** for the rows below (≈3× difference). Master follows the card (tsp).
- **Rows in conflict (master / card → prose):** basmati rice 2 tsp → 2 tbsp; mustard seeds 1 tsp → 1 tbsp; coriander seeds 2 tsp → 2 tbsp; cumin seeds 1 tsp → 1 tbsp; black pepper 3 tsp → 3 tbsp; oil 2 tsp → 2 tbsp; grated coconut 2 tsp → 2 tbsp; curry powder 2 tsp → 2 tbsp; chilli powder 1 tsp → 1 tbsp; green chilli 2 tsp → 2 tbsp.
- **Question:** Which unit statement represents the intended dish? Is the prose a systematic typo, or are the card values scaled down?
- **Options:**
  - A. Card teaspoons (current master).
  - B. Prose tablespoons (≈3× stronger).
  - C. Mixed — some rows tsp, some tbsp (state which).
  - D. Other (state).
- **Impact:** a 3× change in spice/rice/coconut; directly changes taste and nutrition.
- **Feeds:** P2-08.

### R-3 — DHA-004: salt and water
- **Recipe:** DHA-004 — Sri Lankan Dhal Curry (Parippu), Tempering First
- **Source:** https://www.islandsmile.org/?p=1899
- **Evidence:** Card: **1 tsp salt**; **½ cup water, increase to 1 cup if needed**. Prior issue log records a body-text **½ tsp salt** variant. Master: salt 1 tsp; water ½–1 cup.
- **Question:** Is the intended salt 1 tsp, ½ tsp, or “to taste”? Is the water a fixed ½ cup with a documented adjustment, or a genuine ½–1 cup range?
- **Options:**
  - A. Salt 1 tsp; water ½–1 cup (current master).
  - B. Salt ½ tsp; water ½–1 cup.
  - C. Salt “to taste”; water ½–1 cup.
  - D. Other (state).
- **Impact:** salt level and consistency; salt is a child-nutrition concern.
- **Feeds:** P2-08.

### R-4 — JAC-008: total time and cook time
- **Recipe:** JAC-008 — Kos Mallum (Jackfruit-Coconut Sambol)
- **Source:** https://www.islandsmile.org/jackfruit-coconut-sambol/
- **Evidence:** Card: prep **25**, total **25**, **no cook time**. Method: boil ~15 min, then 1–3 min. Master: 25 / 10 / 35.
- **Question:** Which time representation should be published?
- **Options:**
  - A. Card-faithful: prep 25, cook not stated, total 25.
  - B. Current: 25 / 10 / 35, flagged “exceeds source total”.
  - C. Method-based: prep 25, cook ~16–18, total ~41–43.
  - D. Other (state).
- **Impact:** time accuracy; option B is internally inconsistent, option C contradicts the card total.
- **Feeds:** P2-11.

### R-5 — BRI-002: curry leaves without an amount
- **Recipe:** BRI-002 — Wambatu Curry / Brinjal Stew
- **Source:** https://foodcnr.com/wambatu-currystew-brinjal-currystew/
- **Evidence:** Live page lists “Curry leaves” with **no amount**; master row is `unspecified`.
- **Question:** Is a typical amount appropriate for this dish, and if so, how much? (Recorded as **expert-supplied**, not source.)
- **Options:**
  - A. Leave `unspecified`; exclude from scaling.
  - B. Expert-supplied amount: ______ (e.g. sprigs / leaves).
  - C. Remove the row.
- **Impact:** scaling and completeness.
- **Feeds:** P2-07.

### R-6 — JAC-004: method-only ginger and salt practice
- **Recipe:** JAC-004 — Slow-Cooked Young Jackfruit Curry
- **Source:** https://hungrylankan.com/recipes/slow-cooked-young-jackfruit-curry/
- **Evidence:** Ginger is **only in the method**, no amount, absent from the list. Salt is “to your taste” in the list; method adds about ½ tsp then about ¼ tsp (~¾ tsp total). Time 10/720/730 is confirmed correct.
- **Question:** Should the method-only ginger be kept, and at what amount? Is the method salt traditional for this dish, and should it remain “to taste”?
- **Options:**
  - A. Keep ginger `unspecified`; salt `to taste`; record method salt as evidence.
  - B. Remove ginger row; salt `to taste`.
  - C. Keep ginger with expert-supplied amount: ______; salt `to taste`.
  - D. Fix salt at ~¾ tsp (not recommended unless clearly intended).
- **Impact:** authenticity and scaling; salt is a nutrition concern.
- **Feeds:** P2-06.

### R-7 — Seven interpreted yields
- **Recipes / current values:** BRI-001 **2.5** (source 2–3); BRI-006 **3.5** (card 3, page 3–4); BRI-007 **4.5** (4–5); JAC-006 **7** (card 6, page 6–8); JAC-007 **5.5** (5–6); DHA-006 **4** (“serves 2 or 4 as a side”); POT-008 **3.5** (“2 servings”; also 3–4 as a side).
- **Evidence:** `04_YIELD_AND_TIME_RECONCILIATION.md` §2.
- **Question:** For each, confirm the current value or specify the value you would publish (main-dish basis).
- **Options per recipe:** keep current / set lower bound / set upper bound / other.
- **Impact:** all per-person and scaled quantities.
- **Feeds:** P2-10.

### R-8 — Five assumed yields
- **Recipes / current values:** BRI-005 **4**; DHA-003 **4**; CHI-001 **4** (4 bone-in thighs ≈680 g); CHI-007 **6** (3 lb chicken); POT-005 **4** (4 large potatoes). No source yield stated.
- **Evidence:** `04_…` §2.
- **Question:** Are these realistic for a main serving? If not, what should they be, using a consistent main-ingredient-per-person basis?
- **Options per recipe:** keep / revise to ______.
- **Impact:** yield and scaling.
- **Feeds:** P2-10.

### R-9 — CHI-003 yield: 4 or 5?
- **Recipe:** CHI-003 — Kalupol Chicken Curry
- **Source:** https://islandsmile.org/kalupol-sri-lankan-chicken-curry
- **Evidence:** Recipe card yield **4**; nutrition panel reports **5**. Master uses 4 and records both.
- **Question:** Which is the correct yield for this dish as written?
- **Options:** A. 4; B. 5; C. Range 4–5.
- **Impact:** per-person quantities and nutrition.
- **Feeds:** P2-10.

### R-10 — Seven main-ingredient ranges
- **Rows:** BRI-005 brinjal **4–6 small**; BRI-007 brinjal **1–2 large**; PUM-001 pumpkin **450–500 g** (publisher conversion of 1 lb); PUM-007 pumpkin **150–200 g**; JAC-003 jackfruit **20–25 pods**; JAC-007 polos **500–600 g**; JAC-008 jackfruit **200–300 g**.
- **Evidence:** `03_…` §3.8; master `Ingredient_Row_Accounting`.
- **Question:** For each, is a single planning value needed, and what is it? Or should the range be preserved for display/scaling?
- **Options:** keep range / planning value ______ / min-max fields.
- **Impact:** scaling of the main ingredient; PUM-001 is a conversion, not a cooking choice.
- **Feeds:** P2-09.

### R-11 — Passive and step time
- **Cases:** BRI-005 +10 min rest/pickle; CHI-001 +30 min marinate/rest; DHA-001 +20–30 min lentil soak; POT-003 +15–20 min potato boil; POT-007 ~15 min extra simmer/evaporation.
- **Evidence:** `04_…` §3.2.
- **Question:** Should each be shown as passive time, folded into active time, or excluded? Is the stated duration realistic?
- **Options per case:** passive / active / exclude / adjust to ______.
- **Impact:** total-time accuracy and “quick recipe” claims.
- **Feeds:** P2-11.

### R-12 - CHI-008: salt/pepper split - NOT REQUIRED (P2-05 Alternative A, 2026-12-09)
- **Recipe:** CHI-008 — Sri Lankan Chicken Curry with Home-Toasted Curry Powder
- **Sources:** cited `sbs.com.au/food/recipes/sri-lankan-chicken-curry` → redirects to The Cook Up edition. Current card: “salt and black pepper, to taste”. Earlier SBS edition: salt separately + **½ tsp black pepper**.
- **Question:** If the owner selects the earlier edition, is a split of salt `to taste` + ½ tsp pepper authentic and appropriate for this dish?
- **Options:** A. Yes, split as stated; B. No, keep combined “to taste”; C. Other.
- **Impact:** seasoning precision.
- **Feeds:** P2-05.

### R-13 — Dhal → Parippu terminology
- **Scope:** DHA-001…DHA-007 (7 recipes).
- **Evidence:** `02_…` §2.1.
- **Question:** Is `Parippu` the correct customer-facing term for these dishes, and is a display-only mapping from the source label `Dhal` acceptable to a Sri Lankan audience?
- **Options:** A. Yes — map display only; B. Use `Dhal`; C. Use both (`Dhal / Parippu`); D. Other.
- **Impact:** category naming and search/filter consistency.
- **Feeds:** P2-01.

---

## 3. Nutrition reviewer queue (N-1 … N-3)

### N-1 — Age/portion factors
- **Evidence:** `CHI-004_APPROVED_CHANGE_LOG_v3.md`; issue register Area 4; 44 v2 age formulas were removed as unvalidated; arithmetic matched 651 values.
- **Question:** Are the four age-based portion factors and their ingredient-specific application nutritionally valid? Define rounding, minimum/maximum portions, and any ingredient exclusions (salt, chilli, oil).
- **Options:** A. Valid as-is; B. Valid with stated changes; C. Not valid — replace with ______; D. Out of scope.
- **Impact:** any child/age-based serving feature.
- **Feeds:** P2-12.

### N-2 — Salt, chilli and oil per serving
- **Evidence:** `03_INGREDIENT_QUANTITY_EVIDENCE.md` §3; high-variance rows include DHA-004 salt 1 tsp, POT-007 oil 6 tbsp, CHI-008 oil 100 ml, PUM-007 spice units under a 3× ambiguity.
- **Question:** Are these levels appropriate per serving for adults and children? Which rows need a warning, reduction or exclusion?
- **Options:** A. Acceptable; B. Acceptable with warnings; C. Requires change (state which); D. Out of scope.
- **Impact:** nutrition safety and customer guidance.
- **Feeds:** P2-12 and, indirectly, P2-08.

### N-3 — Nutrition scope
- **Evidence:** `phase-2-deliverables/00_README.md` §7 — no nutrition values are asserted in the evidence package.
- **Question:** Is per-recipe nutrition calculation in scope for RasaLanka 2.0 at this stage? If yes, what method and validation standard apply?
- **Options:** A. In scope now; B. In scope after data approval; C. Out of scope; D. Other.
- **Impact:** whether nutrition data is a release requirement.
- **Feeds:** P2-12 / roadmap.

---

## 4. Reviewer declaration

By signing an item, the reviewer confirms:

- the answer is their professional judgement, not a claim about what the source says;
- any value they supply is **expert-supplied** and is not represented as source-stated;
- they have seen the cited evidence excerpt and the relevant source URL;
- they have stated confidence and any caveat.

```
Reviewer name: ______________________
Role: Sri Lankan recipe expert / Nutrition reviewer (delete one)
Registration / affiliation (optional): ______________________

R-1  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-2  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-3  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-4  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-5  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-6  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-7  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-8  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-9  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-10 Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-11 Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
R-12 Not required - P2-05 Alternative A (2026-12-09) selected the current edition and combined row.
R-13 Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________

N-1  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
N-2  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________
N-3  Answer: ______  Confidence: H/M/L  Date: ______  Notes: ______________________

Signature: ______________________
```

---

## 5. Return and handling

- Return the completed tracker or this document's declaration section.
- The owner records the corresponding decision (P2-xx) separately with name and date.
- Expert input does **not** itself change any recipe value; it only informs the owner decision.
- Until the owner decides, every affected recipe stays **Open**.
