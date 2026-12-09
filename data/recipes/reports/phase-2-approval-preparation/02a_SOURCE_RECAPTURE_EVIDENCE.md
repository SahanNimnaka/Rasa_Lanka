# P2-16 Source Recapture Evidence — DHA-007 and PUM-003

**Status:** **RECAPTURE COMPLETED 2026-12-09.** Read-only evidence collection only. **No recipe data was changed.**
**Authorisation:** P2-16, approved by Sahan Nimnaka (Project Owner) on 2026-12-09.
**Procedure:** `02_SOURCE_RECAPTURE_PLAN.md`.
**Master under comparison:** `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx`, SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4` — re-hashed after capture, unchanged.
**Evidence location:** `research/provenance/recapture_2026-12-09/`.

**Independent verification at completion:** 2026-12-09 00:43 Asia/Colombo. Direct origin rechecks again returned HTTP 403 for both sites. DHA-007 was re-fetched through `r.jina.ai` and yielded the full recipe text. PUM-003 remained blocked by the live origin and the 2025-10-13 Wayback text was re-fetched successfully as corroboration.

**Owner decision P2-16 — 2026-12-09:** Sahan Nimnaka (Project Owner) explicitly accepted the DHA-007 reader-proxy evidence as sufficient for the P2-16 recapture, while preserving the caveat that direct Eat Healthy 365 origin access remains unavailable. No recipe correction or workbook edit followed.

---

## 1. Captures made

All timestamps are local `Asia/Colombo (UTC+05:30)`. Files are stored under `research/provenance/recapture_2026-12-09/`.

| Recipe | Capture time | Method | URL actually retrieved | Result |
|---|---|---|---|---|
| **PUM-003** | 2026-12-09 00:34 | Live page rendered in the in-app Chromium browser; viewport screenshots of the recipe card | `https://www.wandercooks.com/sri-lankan-pumpkin-curry/` | **Live page captured.** Direct `webfetch`/`curl` still returned HTTP 403, but the browser loaded the real page (title, JSON-LD and recipe card present). No redirect. |
| **PUM-003 (corroboration)** | 2026-12-09 00:37 | Wayback Machine snapshot rendered in the same browser | `http://web.archive.org/web/20251013040837/https://www.wandercooks.com/sri-lankan-pumpkin-curry/` | **Archived copy captured (2025-10-13).** Used as corroboration only. |
| **DHA-007** | 2026-12-09 00:34 | Reader-proxy retrieval (`r.jina.ai`) because the origin is behind a Cloudflare challenge; full text saved and full-page screenshot taken | `https://r.jina.ai/https://eathealthy365.com/authentic-sri-lankan-parippu-dal-curry/` (content source: `https://eathealthy365.com/authentic-sri-lankan-parippu-dal-curry/`) | **Content captured via secondary proxy. Direct origin remains HTTP 403.** No recipe-page Wayback snapshot exists. |

**Direct-origin checks made on 2026-12-09:**

| URL | `webfetch` | `curl` HEAD | In-app browser |
|---|---|---|---|
| `https://eathealthy365.com/authentic-sri-lankan-parippu-dal-curry/` | 403 | `HTTP/1.1 403 Forbidden` (`Cf-Mitigated: challenge`) | Cloudflare "Just a moment…" challenge; did not clear |
| `https://www.wandercooks.com/sri-lankan-pumpkin-curry/` | 403 | `HTTP/1.1 403 Forbidden` | **Page rendered normally** |

**Redirect chain:** none observed for either canonical URL. PUM-003's canonical link is the same URL. DHA-007's content URL is the same URL; only the retrieval path differs (proxy).

### Evidence files

| File | Bytes | SHA-256 |
|---|---:|---|
| `recapture_PUM-003_20261209_live-browser_part1.png` | 139,075 | `3d4a22713604e671346e1747b0ffce45984a49ce20747dfc00fd2b1d886c3559` |
| `recapture_PUM-003_20261209_live-browser_part2.png` | 157,994 | `68fcd64c35eaa530ce86ba93acfac82bdb8a5b5d32029e108e5693bf7dca2297` |
| `recapture_PUM-003_20261209_live-browser_part3.png` | 553,272 | `9542c37f3fe6389eb60f12ba1134bddd4e6355fa8e382f31f938355148a16eab` |
| `recapture_PUM-003_20261209_live-browser_part4.png` | 221,448 | `47ce822d36574c72e01d91d2335de5e4e31cc4dcdab9b817698b28bc9ee12dc0` |
| `recapture_PUM-003_20261209_live-browser_part5.png` | 78,026 | `f227fab09a804c1ce247b2ac486c8996faa4767a6e8af1a3e1ea9214651ba87d` |
| `recapture_PUM-003_20261209_live-browser_part6.png` | 196,055 | `e528f9264b89d3b7f46fac2280f077f91a9536bf0e8e738fa6baae911aa673c3` |
| `recapture_PUM-003_20261209_live-browser_part7.png` | 172,304 | `d157a2acb2f6ea4f490d99c22c79d86f00cf44c77d2cc9f9735fc71d54000e53` |
| `recapture_PUM-003_20261209_wayback-corroboration.png` | 214,511 | `98ba0cb46784db67ec1749101540e656fa178ca42022a7b491e065d47fd8c9d7` |
| `recapture_DHA-007_20261209_reader-proxy_fullpage.png` | 781,880 | `25ab3ab7023fde9b2e581a05eb6116612bfdd2431101a18daf282ec44011120b` |
| `recapture_DHA-007_20261209_reader-proxy.md` | 10,101 | `2379055a6ffee886975d37fccc8329814e7dfc23fedba92224972dc77a0a72bc` |

The PUM-003 screenshots are sequential viewport captures of the recipe card (ingredients through method/notes). The DHA-007 screenshot is a full-page capture of the reader-proxy rendering; the `.md` file is the captured text.

---

## 2. DHA-007 — captured facts (verbatim)

**Page:** Authentic Sri Lankan Parippu (Dal Curry)
**Publisher:** Eat Healthy 365 (author bio refers to Flavor365)
**Author:** Silas
**Canonical/content URL:** `https://eathealthy365.com/authentic-sri-lankan-parippu-dal-curry/`
**Published (as shown in capture):** 2026-01-20T04:33:36-05:00
**Capture provenance:** secondary reader proxy; direct origin blocked. **Not an origin-server capture.**

| Field | Source text (verbatim) |
|---|---|
| Yield | `4 servings` |
| Prep time | `10 minutes` |
| Cook time | `25 minutes` |
| Total time | `35 minutes` |
| Nutrition panel | `385 kcal`; fat `22 g`; carbs `35 g`; protein `15 g` |
| Rating shown | `4.86 / 5 (7 votes)` |
| Ingredient rows | 16 |

### Ingredient list (verbatim quantity text and units)

| # | Source line |
|---:|---|
| 1 | `1 cup` **red lentils** (Masoor Dal), picked over and rinsed well |
| 2 | `3 cups` **water** or thin coconut milk (see notes) |
| 3 | `1/2` **yellow onion**, finely chopped |
| 4 | `2 cloves` **garlic**, minced |
| 5 | `1-inch piece` of **ginger**, minced |
| 6 | `1-2` **green chilies**, slit lengthwise (adjust to taste) |
| 7 | `1/2 tsp` **turmeric powder** |
| 8 | `1 sprig` **fresh curry leaves** (about 10-12 leaves) |
| 9 | `1/2 tsp` **kosher salt**, or to taste |
| 10 | `1 cup` **full-fat coconut milk** (the thick cream) |

**For the Tempering (Tadka):**

| # | Source line |
|---:|---|
| 11 | `1 tbsp` **coconut oil** or ghee |
| 12 | `1/2 tsp` **black mustard seeds** |
| 13 | `1/2 tsp` **cumin seeds** |
| 14 | `2-3` **dried red chilies** |
| 15 | `1 sprig` **fresh curry leaves** (about 10-12 leaves), extra for tempering |
| 16 | `1 small` **shallot** or `1/4` onion, thinly sliced |

### Method captured

Six numbered steps: *Rinse and Cook the Lentils; Simmer to Perfection; Add the Creamy Finish; Prepare the Tempering (Tadka); Bloom the Spices; Combine and Serve.* Step-stated times: simmer `15-20 minutes`; warm the coconut milk `2-3 minutes`; sauté the tempering `1-2 minutes`. The captured text is retained in the `.md` evidence file; this report quotes only the facts needed for reconciliation.

### Source vs master — DHA-007

| Field | Source | Master | Status |
|---|---|---|---|
| Title | Authentic Sri Lankan Parippu (Dal Curry) | Same | **Consistent** |
| Yield | 4 servings | 4 (`4 servings`) | **Consistent** |
| Prep / cook / total | 10 / 25 / 35 minutes | 10 / 25 / 35 | **Consistent** |
| Ingredient count | 16 | 16 | **Consistent** |
| Method step count | 6 | 6 | **Consistent** |
| Author | Silas | Not recorded | Captured; no master conflict |
| Nutrition | 385 kcal; 22 g fat; 35 g carbs; 15 g protein | Not recorded | Captured only; no master field |

**Ingredient-level result:** every source quantity and unit matches the master, including the ranges `1-2` green chilies and `2-3` dried red chilies, the `1-inch` ginger descriptor, and the `1/4 onion` alternative. Two descriptive (not quantity) differences are noted:

- Master row 9 is named `Salt`; the source says `kosher salt` (quantity `1/2 tsp` matches).
- Master row 10 is named `Thick coconut milk`; the source says `full-fat coconut milk (the thick cream)` (quantity `1 cup` matches; master preparation records `Full-fat`).

No quantity, unit, yield or time discrepancy was found.

---

## 3. PUM-003 — captured facts (verbatim)

**Page:** Sri Lankan Pumpkin Curry (H1: `SRI LANKAN PUMPKIN CURRY`; video title: *Creamy Sri Lankan Pumpkin Curry – Wattakka Kalu Pol*)
**Publisher / author:** Wandercooks
**Canonical URL:** `https://www.wandercooks.com/sri-lankan-pumpkin-curry/`
**Published / modified:** 2021-06-08 / 2024-06-06
**Capture provenance:** **live page**, rendered in-browser.

| Field | Source text (verbatim) |
|---|---|
| Yield | `6` / `6 servings` |
| Prep time | `5 minutes` (JSON-LD `PT5M`) |
| Cook time | `25 minutes` (JSON-LD `PT25M`) |
| Total time | `30 minutes` (JSON-LD `PT30M`) |
| Nutrition panel | `2144 kcal`; carbohydrate `111 g`; fat `195 g`; fibre `17 g`; protein `31 g`; saturated fat `168 g`; sodium `127 mg`; sugar `31 g`; serving size `1 serving` |
| Ingredient rows | 15 |

### Ingredient list (verbatim quantity text and units)

| # | Source line |
|---:|---|
| 1 | `850 g` **pumpkin** (Kent or butternut pumpkin, skin on, in large chunks) |
| 2 | `3 cups` **coconut milk** (750ml / 1.58 pts) |
| 3 | `1 1/2 tbsp` **curry powder** (Sri-lankan roasted curry powder such as Wijaya brand, sub regular curry powder) |
| 4 | `6-8` **curry leaves** (fresh, whole) |
| 5 | `2` **pandan leaves** (torn into 2-3 pieces, sub 1-2 drops pandan flavouring (note: will turn your curry slightly green though)) |
| 6 | `1` **shallot** (chopped, sub brown onion) |
| 7 | `3 tsp` **garlic** |
| 8 | `1 tsp` **ginger** |
| 9 | `1` **red chilli** (sliced) |
| 10 | `1 tsp` **mustard seeds** |
| 11 | `2 tsp` **fenugreek seeds** |
| 12 | `1 tsp` **turmeric powder** |
| 13 | `⅓ cup` **desiccated coconut** (25g / 1 oz) |
| 14 | `1 tbsp` **toasted rice powder** |
| 15 | `2 tbsp` **vegetable oil** |

### Method captured

Five steps: dry-fry the desiccated coconut `2-3 minutes`; fry aromatics `1-2 minutes`; add pumpkin and spices, fry `1-2 minutes`; add coconut milk, toasted coconut and rice powder, boil then simmer `15-20 minutes`; optionally remove pandan and curry leaves. The full text is visible in the screenshots.

### Source vs master — PUM-003

| Field | Source | Master | Status |
|---|---|---|---|
| Title | Sri Lankan Pumpkin Curry (page H1); video title includes *Creamy … Wattakka Kalu Pol* | Creamy Sri Lankan Pumpkin Curry - Wattakka Kalu Pol | **Consistent** (display-title variant) |
| Yield | 6 servings | 6 (`6 servings`) | **Consistent** |
| Prep / cook / total | 5 / 25 / 30 minutes | 5 / 25 / 30 | **Consistent** |
| Ingredient count | 15 | 15 | **Consistent** |
| Method step count | 5 | 5 | **Consistent** |
| Nutrition | 2144 kcal etc. | Not recorded | Captured only; no master field |

**Ingredient-level result:** every source quantity and unit matches the master, including `850 g`, `3 cups`, `1 1/2 tbsp`, `6-8` curry leaves, `⅓ cup` desiccated coconut, `1 tbsp` rice powder and `2 tbsp` oil. Descriptive (not quantity) differences:

- Master preparation for pumpkin says `Cut into pieces`; source says `in large chunks, skin on`.
- Master preparation for pandan says `Fresh`; source says `torn into 2-3 pieces`.
- Master preparation for red chilli says `Chopped`; source says `sliced`.
- Master preparation for garlic and ginger says `Chopped`; the ingredient list states no cut for either (the method only says to fry them).

These are preparation-note inferences, not quantity conflicts. No quantity, unit, yield or time discrepancy was found.

### Wayback corroboration (PUM-003 only)

| Field | Wayback snapshot 2025-10-13 | Live capture 2026-12-09 | Master |
|---|---|---|---|
| Yield | 6 servings | 6 servings | 6 |
| Prep / cook / total | 5 / 25 / 30 | 5 / 25 / 30 | 5 / 25 / 30 |
| Ingredients | Same 15 lines and quantities | Same 15 lines and quantities | Same 15 rows |
| Verdict | **Corroborates** both the live page and the master | **Consistent** | **Consistent** |

The archive is treated as corroboration only, not as sole authority.

---

## 4. Discrepancies and unresolved items

| Item | Result |
|---|---|
| DHA-007 quantity/yield/time discrepancies | **None found.** All 16 ingredients, yield 4, and 10/25/35 match. |
| PUM-003 quantity/yield/time discrepancies | **None found.** All 15 ingredients, yield 6, and 5/25/30 match; Wayback corroborates. |
| Ingredient preparation descriptors | Minor source-vs-master wording differences listed above; no quantity impact. Worth a future tidiness pass, not a data correction under P2-16. |
| DHA-007 provenance | **Open for owner acceptance.** Content was captured through a third-party reader proxy because the origin is Cloudflare-blocked and no recipe-page archive exists. The captured values match the master, but this is not a direct-origin capture. |
| PUM-003 provenance | **Resolved for evidence purposes.** Live page captured in-browser; direct `curl`/`webfetch` still 403, but the rendered page, JSON-LD and recipe card were all present; archive corroborates. |

**No inferred or converted values were used.** All quantities above are quoted as displayed, including ranges and descriptors. The master workbook, CHI-004 v3, schemas, application code and imports were not modified.

---

## 5. Owner review requested

1. **Accept or reject the DHA-007 secondary capture** as sufficient evidence for source verification. If rejected, the remaining option in the plan is publisher contact; DHA-007 stays "source unverified — cannot sign off" until then.
2. Note that **PUM-003 is now live-recaptured and consistent** with the master; it no longer needs a source-access exclusion.
3. Confirm that **no data change** is requested from this recapture. Any correction (for example, preparation-descriptor tidying) would require a separately approved change batch under P2-14.
