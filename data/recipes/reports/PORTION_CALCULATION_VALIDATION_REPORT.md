# Portion Calculation Validation Report

**Project:** RasaLanka 2.0
**Date:** 2026-12-08
**Status:** Investigation complete. **No factor is expert-approved.** This report checks the evidence behind the factors and sets out what an expert must decide.
**Master workbook:** `D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx` (SHA-256 `8c563c75…131d6ff4`). The workbook was not modified.

---

## 1. Summary

| Age group | Factor in workbook | Reproduced from cited source? | Assessment |
|---|---:|---|---|
| Small kids 1–4 | 0.46 | Yes: FAO/WHO/UNU 2004 gives 1,122 kcal → 0.46 | Supported as an energy ratio |
| Kids 5–12 | 0.77 | Yes: FAO/WHO/UNU 2004 gives 1,867 kcal → 0.77 | Supported as an energy ratio |
| Adults and teens 13–59 | 1.00 | Yes: ICMR-NIN 2020 moderate man/woman mean = 2,420 kcal | Reference is reproducible; teens are under-represented |
| Elderly 60+ | 0.80 | Partly: one FAO example ratio (2,450 / 3,050) | Reasonable but not a published elderly factor |

**Conclusion:** the numbers are calculated correctly from the cited references. However, they are **energy-requirement ratios**, and applying them unchanged to every recipe ingredient (salt, chilli, whole spices, leaves, frying oil) has **no validating evidence**. The workbook already marks them "Research-based, provisional … Not expert-approved", and that status should stay until a Sri Lankan culinary or nutrition expert signs off using the framework in section 7.

---

## 2. What the workbook says

From the `Portion_Factors` sheet:

- Adults (incl. teens) 13–59: 2,420 kcal/day, factor 1.00
- Elderly 60+: 1,936 kcal/day, factor 0.80
- Kids 5–12: 1,867 kcal/day, factor 0.77
- Small kids 1–4: 1,125 kcal/day, factor 0.46
- Status: "Research-based, provisional (FAO/WHO/UNU 2004; ICMR-NIN 2020). Not expert-approved; factors are applied equally to every ingredient, including salt and spices."

Intended calculation:

`total_adult_equivalents = (small_kids × 0.46) + (kids × 0.77) + (adults × 1.00) + (elderly × 0.80)`

`required_quantity = per-person quantity × total_adult_equivalents`, where per-person quantity = source quantity ÷ source yield.

The derivation is described in the FYP report draft (`fyp/chapters/ch5.md`, section 5.5.4): children's values were averaged year by year for boys and girls from the FAO/WHO/UNU tables; the adult reference is the mean of a moderately active man and woman from ICMR-NIN 2020; the elderly factor uses the FAO example of a 70 kg man (about 2,450 kcal at 60+ against about 3,050 kcal at 18–29 years).

---

## 3. Research evidence checked

| Reference | What was checked | Finding |
|---|---|---|
| ICMR-NIN (2020) *Nutrient Requirements for Indians*, summary Table 1a ([brief note](https://www.nin.res.in/rdabook/brief_note.pdf)) | Adult and child energy requirements | Men: sedentary 2,110, moderate 2,710, heavy 3,470. Women: 1,660 / 2,130 / 2,720. Children 1–3 y 1,070 (Table 1b lists 1,110), 4–6 y 1,360, 7–9 y 1,700; boys/girls 10–12 y 2,220/2,060; 13–15 y 2,860/2,400; 16–18 y 3,320/2,500. **No separate 60+ group** in the summary table. |
| FAO/WHO/UNU (2004) *Human energy requirements*, ch. 4, Tables 4.5–4.6 ([chapter 4](https://www.fao.org/4/y5686e/y5686e06.htm)) | Year-by-year child requirements | Boys (moderate) 1–2 y 950 … 12–13 y 2,550; girls 850 … 2,275. |
| FAO/WHO/UNU (2004) ch. 5, Tables 5.4–5.6 ([section 5.4](https://www.fao.org/4/y5686e/y5686e08.htm)) | Adult and older-adult example values | 70 kg man, PAL 1.75: 3,050 (18–29.9 y), 2,950 (30–59.9 y), 2,450 (≥60 y) kcal/day. |
| FAO/WHO/UNU (2004) section 5.5, older adults ([section 5.5](https://www.fao.org/4/y5686e/y5686e09.htm)) | Guidance on elderly requirements | Requirements "should be calculated on the basis of PALs, just as they are calculated for younger adults"; allowances for active older people should be made "rather than using age as the single cut-off point". |
| WHO (2012) *Guideline: sodium intake for adults and children* ([eLENA summary](https://www.who.int/tools/elena/interventions/sodium-bp-children)) | Whether salt can be scaled by energy | The adult maximum of 2 g/day sodium is to be adjusted downward for children "based on the energy requirements of children relative to those of adults". |

Pages were read on 2026-12-08 with an automated web fetch (some from a stored copy). The values should be confirmed against the full PDF reports before the thesis is finalised.

---

## 4. Factor-by-factor assessment

### 4.1 Adults and teens (1.00, 2,420 kcal)

- **Reproduced:** (2,710 + 2,130) ÷ 2 = 2,420.
- **Assumption:** "moderate" activity. Using sedentary values (2,110 and 1,660) gives a reference of 1,885 kcal, which would raise every other factor (e.g. kids to about 0.99). The reference activity level therefore matters more than any single factor.
- **Teen issue:** 13–18-year-olds are counted as adults. FAO moderate values for boys 13–18 are about 2,775–3,400 kcal and for girls about 2,375–2,500 (mean ≈2,830, ratio ≈1.17). ICMR-NIN gives boys 2,860 (13–15) and 3,320 (16–18). Grouping teens with adults under-estimates teenage boys' needs by roughly 15–35%. The report's statement that energy needs reach adult level by 12–13 years holds for girls but not for boys.

### 4.2 Small kids 1–4 (0.46, ~1,125 kcal)

- **Reproduced:** FAO Tables 4.5/4.6, ages 1–2, 2–3, 3–4 and 4–5, boys and girls: (950 + 1,125 + 1,250 + 1,350 + 850 + 1,050 + 1,150 + 1,250) ÷ 8 = 1,122 → 1,122 ÷ 2,420 = 0.46.
- **Inconsistency:** the child value comes from FAO (international reference body weights), while the adult reference comes from ICMR (Indian reference body weights). Using ICMR child values throughout gives ≈1,143 kcal → 0.47. The difference is small.
- **Age band:** 1–4 matches the under-five grouping used in Sri Lankan nutrition surveys (as cited in the report). Infants under 1 are excluded, which is appropriate for family meals.

### 4.3 Kids 5–12 (0.77, ~1,867 kcal)

- **Reproduced exactly:** FAO moderate activity, ages 5–6 to 12–13, boys and girls: (15,600 + 14,275) ÷ 16 = 1,867 → 0.77.
- **ICMR-consistent alternative:** weighting ICMR 4–6 y (1,360), 7–9 y (1,700) and 10–12 y (mean 2,140) by years gives ≈1,780 → 0.74.
- **Spread inside the band:** a 5-year-old (≈1,400 kcal) and a 12-year-old boy (≈2,550 kcal) differ by more than 80%. One factor for the whole band is a planning average, not an individual portion.

### 4.4 Elderly 60+ (0.80, 1,936 kcal)

- **Derived, not tabulated:** 0.80 comes from one FAO example (70 kg man, PAL 1.75): 2,450 ÷ 3,050 = 0.80. Compared with men aged 30–59.9 (2,950), the ratio is 0.83.
- **No ICMR-NIN 2020 value** for 60+ in the summary table.
- **FAO guidance** says older adults' needs should follow activity level rather than age alone. A 20% reduction is a reasonable planning assumption for less active older adults, but it is not a published factor.
- The 60+ cut-off follows the WHO definition of older people (as cited in the report).

---

## 5. Applying energy factors to recipe ingredients

| Ingredient type | Is energy-proportional scaling reasonable? | Evidence and reasoning | Recommendation |
|---|---|---|---|
| Main ingredient (brinjal, dhal, chicken, potato, pumpkin, jackfruit) | Reasonable | Main ingredients supply most of a curry's energy and bulk | Apply factors (after expert approval) |
| Coconut milk, grated coconut, cooking oil used in the dish | Reasonable | Energy-dense ingredients eaten with the dish | Apply factors |
| Salt | Partly supported | WHO adjusts children's sodium maximum by relative energy requirement | Apply factors **or** keep "to taste"; expert decides |
| Ground spices and chilli powder | Not validated | Heat tolerance in children is not proportional to energy; small children may need less chilli than 0.46 × adult | Expert rule; consider a lower factor or "reduce for children" note |
| Whole aromatics (curry leaves, pandan, cinnamon sticks, cardamom pods, cloves) | Not appropriate | Flavour comes from a minimum amount in the pot, not per mouth; 0.46 of a pandan leaf is meaningless | Do not scale per person; scale by pot size or keep source amount |
| Frying oil ("as needed", "2–3 cups") | Not appropriate | Oil is the cooking medium and mostly not eaten | Exclude from scaling |
| "To taste", "as needed", "unspecified" | Not possible | No number exists | Exclude from scaling |
| Ranges | Not until resolved | A range has no single base value | Scale min and max separately, or use an expert planning value |

Other limitations:

- The factors describe healthy population averages, not individual needs, and are not dietary advice.
- Per-person quantities depend on source yields, 12 of which are assumed or interpreted (see the resolution report). An error in yield is multiplied by every factor.
- Recipe quantities and household serving habits (rice-and-curry meals, curries as side dishes) are not energy-based, so a curry's "adult portion" is a share of a meal, not a full day's energy.
- Rounding: `Main_Ingredient_Review` uses ROUNDDOWN for "Serves" counts, which slightly under-states servings.

---

## 6. Is expert validation required?

**Yes.** None of the following can be settled from the literature alone:

1. Choice of reference activity level for adults (moderate vs sedentary).
2. Whether to use FAO or ICMR child values consistently (0.46/0.77 vs 0.47/0.74).
3. Whether teenagers need their own factor.
4. Whether 0.80 is acceptable for older adults in Sri Lankan households.
5. Which ingredient types are scaled, and how (section 5).
6. Whether age-based quantities are shown to customers at all, and with what disclaimer.

No document in the project records expert approval of any factor. The workbook and the previous master both say "Not expert-approved", and this report keeps that status.

---

## 7. Recommended validation framework

**Who:** one Sri Lankan nutritionist or dietitian (for factors and age groups) and one experienced Sri Lankan home or professional cook (for ingredient-type rules and realistic quantities). Record each reviewer's name, qualification and date.

**Step 1 – Factor review (nutrition expert).** Provide sections 3–4 of this report and the two reference tables. Ask the expert to approve, adjust or reject each factor and the teen grouping, and to choose the adult reference activity level. Record the decision in `Portion_Factors` (new columns: Approved_Factor, Approved_By, Approved_Date, Rationale).

**Step 2 – Ingredient-type rules (culinary expert).** Using the table in section 5, the expert assigns every ingredient category in the master (`Spice`, `Herb`, `Aromatic`, `Fat`, `Liquid`, `Main ingredient`, `Seasoning`, etc.) one rule: *scale by factor*, *scale by pot size*, *fixed amount*, or *do not scale*. Record as a lookup table.

**Step 3 – Test cases.** Calculate quantities for 6 recipes (one per category, e.g. BRI-004, DHA-002, CHI-005, POT-001, PUM-005, JAC-001) for three household mixes:
  - 2 adults
  - 2 adults + 2 kids (5–12)
  - 1 adult + 1 elderly + 1 small kid
The culinary expert marks each result "realistic", "too much" or "too little", with a corrected amount where needed.

**Step 4 – Optional cooking trial.** Cook 2–3 of the test cases and record leftovers or shortfalls.

**Step 5 – Decision.** The owner records the final decision for each factor and rule:
  - **Approved** (expert evidence attached)
  - **Approved with changes** (new value and reason)
  - **Rejected** (approach not used; e.g. show adult quantities only)

**Step 6 – Display rule.** Until Step 5 is complete, show age-based quantities only as "provisional estimates" (or not at all), as the previous master recommended.

**Acceptance criteria (suggested):** at least 5 of 6 test recipes judged realistic for all three household mixes, with no main-ingredient quantity off by more than about 20% in the expert's judgement.

---

## 8. Recommended final decision process

1. Owner reads this report and the `Area 4` rows in `RECIPE_DATA_ISSUE_REGISTER.xlsx` (6 items, all "Expert validation required").
2. Owner appoints the reviewers and sends them the framework (section 7).
3. Reviewers return decisions with signatures or emails; these are filed in the project as evidence.
4. Owner updates the factor table in a new approved workbook version (not the current master) and records the version, date and approver.
5. Only then is any factor marked "Approved" or used for customer-facing quantities.

---

## 9. References

- FAO, WHO and UNU (2004). *Human energy requirements: Report of a Joint FAO/WHO/UNU Expert Consultation*, Rome, 17–24 October 2001. FAO Food and Nutrition Technical Report Series 1. https://www.fao.org/4/y5686e/y5686e00.htm
- ICMR-NIN (2020). *Nutrient Requirements for Indians: Recommended Dietary Allowances and Estimated Average Requirements*. Short report: https://www.nin.res.in/rdabook/brief_note.pdf
- WHO (2012). *Guideline: Sodium intake for adults and children*. Geneva: World Health Organization. Summary: https://www.who.int/tools/elena/interventions/sodium-bp-children
