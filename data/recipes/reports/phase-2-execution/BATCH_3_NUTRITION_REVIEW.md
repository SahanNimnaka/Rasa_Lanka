# Batch 3 — Nutrition Review Package

**Status:** AWAITING NUTRITION REVIEW — N-1…N-3 issued; **0 responses recorded**. The age/portion factors remain **provisional and hidden**.
**Date prepared:** 2026-12-08
**Reviewer type required:** qualified dietitian/nutritionist with experience in child and adult serving guidance.
**Authority:** under Phase 1 **P1-16**, nutrition review is evidence; the owner remains the final approver (P1-15). This batch does **not** implement a portion calculator.
**Evidence base:** `Portion_Factors` worksheet; `PORTION_CALCULATION_VALIDATION_REPORT.md`; `CHI-004_APPROVED_CHANGE_LOG_v3.md`; `phase-2-deliverables/03`.
**Response tracker:** [`../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv`](../phase-2-approval-preparation/EXPERT_REVIEW_TRACKER.csv) (N-1…N-3)
**Owner decision fed:** P2-12.

---

## 1. What exists today

The workbook contains a `Portion_Factors` sheet with four age groups and a single adult-equivalent factor applied equally to every ingredient row.

| Age group | Ages | Average energy (kcal/day) | Adult-equivalent factor | Arithmetic check |
|---|---:|---:|---:|---|
| Adults (including teens) | 13–59 | 2,420 | 1.00 | reference |
| Elderly | 60+ | 1,936 | 0.80 | 1,936 ÷ 2,420 = 0.800 |
| Kids | 5–12 | 1,867 | 0.77 | 1,867 ÷ 2,420 = 0.772 |
| Small kids | 1–4 | 1,125 | 0.46 | 1,125 ÷ 2,420 = 0.465 |

**Babies under 1 year are excluded.**

The workbook also states:

- `Quantity_Per_Person_Calculated` = source quantity ÷ source yield, treated as one adult portion.
- Portion columns = adult portion × factor.
- Required quantity for a group = adult portion × (1.0 × adults + 0.80 × elderly + 0.77 × kids + 0.46 × small kids).
- Status: **research-based, provisional** (FAO/WHO/UNU 2004; ICMR-NIN 2020). **Not expert-approved**; factors are applied equally to every ingredient, including salt and spices.

**What this means:** the factors are arithmetically consistent energy ratios. They are **not** evidence that the same ratio is appropriate for every ingredient, nor that the resulting amount is a safe or realistic individual serving.

---

## 2. Questions the reviewer must answer

### N-1 — Are the age/portion factors valid for recipe serving estimation?

**Evidence supplied:** the four factors and their energy basis above; the 44 v2 age formulas were removed as unvalidated; arithmetic matched 651 values.

**Specific questions:**

1. Are energy-based adult equivalents an appropriate basis for **recipe serving estimation** (as opposed to dietary assessment)?
2. Are the four factors acceptable as provisional estimates, or should any be changed?
3. Is applying one factor to **every ingredient** defensible? If not, which ingredient groups need separate rules?
4. What rounding, minimum and maximum portions should apply?
5. Should the output be described as an **estimate of food quantity**, not individual nutrient intake?
6. Are there age groups or health conditions for which the calculation must be suppressed?

**Options:**

- A. Valid as-is for recipe serving estimation.
- B. Valid with stated changes (specify factors, groups, rounding, exclusions).
- C. Not valid — replace with ______.
- D. Out of scope for the current release.

### N-2 — Salt, chilli, oil and taste-dependent ingredients

**Evidence supplied (source quantities, not nutrition claims):**

| Recipe | Row | Source quantity | Why it needs review |
|---|---|---|---|
| DHA-004 | Salt | 1 tsp for 4 servings | Fixed salt; source also has a ½ tsp variant |
| POT-007 | Coconut oil | 6 tbsp for 4 servings (method also uses 4 tbsp + extra) | High fat; list-vs-method conflict |
| CHI-008 | Oil | 100 ml for 4 servings | High fat; edition conflict |
| PUM-007 | Chilli powder, curry powder, mustard, cumin, pepper, oil | Card teaspoons vs prose tablespoons (~3×) | Unit conflict changes spice/oil level |
| JAC-004 | Salt | “to taste”; method ~¾ tsp total | Qualitative vs method amount |
| BRI-002 | Curry leaves | No amount | Taste/aromatic; no numeric basis |
| Multiple | `to taste` / `as needed` rows | 24 + 6 rows | Legitimate qualitative; should not be linearly scaled |

**Specific questions:**

1. Are these levels appropriate per serving for adults?
2. Are they appropriate for children (1–4, 5–12) and elderly diners?
3. Which rows need a warning, a reduction, a cap, or exclusion from scaling?
4. Should salt be scaled linearly at all, or handled as a cap / “to taste” instruction?
5. Should chilli and spices follow the energy factor, a lower child factor, or a taste-based rule?
6. Should oil be scaled linearly, or reduced for children?
7. What user-facing wording is appropriate without making medical claims?

**Options:**

- A. Acceptable as-is.
- B. Acceptable with warnings (specify wording).
- C. Requires change (specify ingredient group and rule).
- D. Out of scope.

### N-3 — Is per-recipe nutrition calculation in scope now?

**Evidence supplied:** the Phase 2 evidence package asserts **no** nutrition values. No calorie, macronutrient or micronutrient calculation has been validated.

**Specific questions:**

1. Is per-recipe nutrition calculation in scope for RasaLanka 2.0 at this stage?
2. If yes, what method, food-composition database and validation standard apply?
3. If later, what must be true before it starts?
4. Should the application avoid nutrition claims until that validation exists?

**Options:**

- A. In scope now.
- B. In scope after recipe-data approval.
- C. Out of scope.
- D. Other.

---

## 3. Technical assessment prepared for the reviewer (not a nutrition opinion)

This section is the assistant's structured analysis, not expert validation.

### 3.1 Energy ratios vs culinary servings

The factors answer “what fraction of an adult's average energy intake does this age group need?” They do **not** answer “how much of this specific dish is a realistic portion?” A 0.46 factor applied to a recipe's total edible quantity may be a reasonable starting estimate for total food volume, but it ignores:

- appetite variation within an age band;
- the recipe's energy density (a coconut-heavy curry vs a lentil curry);
- serving as a side vs a main;
- the fact that recipe yield is a culinary yield, not a measured individual portion.

**Implication:** the calculation should be labelled a **planning estimate**, not a nutritional prescription or a statement of individual consumption.

### 3.2 Why one factor for every ingredient is questionable

Energy scaling is not the same as ingredient scaling:

| Ingredient group | Linear scaling by energy factor | Concern |
|---|---|---|
| Main energy ingredients (lentils, chicken, potato, pumpkin, jackfruit, coconut milk, rice) | Broadly plausible as a starting point | Still needs a per-recipe sanity check |
| Salt | **Not appropriate** | Sodium needs are not proportional to energy; children have lower tolerance; “to taste” is not a number |
| Chilli and strong spices | **Not appropriate** | Tolerance and safety differ sharply; a linear child factor can still be too hot |
| Oil / ghee | Questionable | Fat needs differ; high-oil recipes may need a cap or reduction |
| Aromatics (onion, garlic, ginger, curry leaves, pandan, lemongrass) | Low risk but low precision | Scaling may be unnecessary; source amounts are often qualitative |
| `to taste` / `as needed` | **Must not be scaled** | They are instructions, not quantities |
| Optional garnish | Optional | Scaling should preserve optionality |

**Implication:** a single factor is defensible only for a **total-portion estimate**, not for ingredient-level scaling of salt, chilli, oil or qualitative rows.

### 3.3 Rounding and presentation

If the owner later authorises a calculator, the minimum safe design would include:

- round to a practical measure (e.g. 0.25 or 0.5 of the stated unit), not false precision;
- show a range where the source amount is a range;
- never display more precision than the source supports;
- suppress the calculation for babies under 1;
- label the result “estimated portion for planning, not medical or dietary advice”;
- keep the source quantity visible beside the estimate;
- exclude or cap salt/chilli/oil per N-2;
- do not present the factor as scientifically validated until N-1 says so.

---

## 4. Proposed portion-calculation policy (for review; not approved)

| Option | Description | Consequence |
|---|---|---|
| **A. Hide the feature** | Keep factors in the workbook but do not expose age servings | Safest; no child-serving risk; age feature unavailable |
| **B. Total-portion estimate only** | Apply the factor to the recipe's total edible quantity; do not scale salt/chilli/oil/qualitative rows | Defensible as a planning estimate; less precise per ingredient |
| **C. Ingredient-group scaling** | Separate factors/rules for energy ingredients, salt, chilli, oil, aromatics | More defensible; more complex; requires N-1/N-2 rules |
| **D. Publish as-is** | Apply one factor to every ingredient | Not recommended while unvalidated; can misstate salt/spice/oil for children |
| **E. Out of scope** | Remove age servings from the release scope | Requires explicit owner exclusion |

**Assistant recommendation (not an expert opinion):** do not publish any age-based serving until N-1 and N-2 return. If later approved, prefer **Option C** or **B + ingredient restrictions**, with clear estimate labelling. Option D should not be used.

---

## 5. Limitations and unresolved questions

| Limitation | Effect |
|---|---|
| Factors are energy ratios from 2004/2020 sources, not Sri Lanka-specific measured intakes | Population applicability is unverified |
| No nutrition composition calculation exists | No calorie/macronutrient claim can be made |
| Salt/chilli/oil are currently scaled linearly | Potential child-safety and taste problem |
| Qualitative rows cannot be scaled | Any “complete” per-person calculation would be partly missing |
| Recipe yields include assumed/interpreted values (P2-10) | Portion estimates inherit yield uncertainty |
| Quantity conflicts (P2-08) are unresolved | PUM-007 alone could change spice/oil by ~3× |
| No reviewer has responded | No nutrition validation exists today |

**Unresolved questions for the reviewer:** population applicability; age-band cut-offs; rounding; minimum portion; salt cap; chilli rule; oil rule; wording; whether to suppress the feature entirely for children under a stated age.

---

## 6. Structured response template

```
Review ID: N-__
Reviewer name: ______________________
Role / qualification: ______________________
Registration / affiliation (optional): ______________________
Date (YYYY-MM-DD): __________

Answer option: A / B / C / D
Answer details: ________________________________________________
Recommended factor changes (if any): __________________________
Ingredient-group rules: _______________________________________
Rounding / minimum / maximum: _________________________________
Exclusions or suppression: _____________________________________
User-facing wording: __________________________________________
Confidence: High / Medium / Low
Rationale / evidence: _________________________________________
Caveats: ______________________________________________________
Signature: ______________________
```

---

## 7. Batch 3 status

| Criterion | Status |
|---|---|
| Nutrition evidence review prepared | Complete as a package |
| N-1, N-2, N-3 tracker entries | Present; all Open |
| Recommended portion policy options | Prepared as options, not approved |
| Limitations and unresolved questions | Documented |
| Reviewer name / qualification / date | Not supplied |
| Nutrition responses recorded | 0 of 3 |
| Portion calculator implemented | **No — explicitly out of scope** |

**Batch 3 cannot close until a qualified nutrition reviewer returns real, attributable answers.**
