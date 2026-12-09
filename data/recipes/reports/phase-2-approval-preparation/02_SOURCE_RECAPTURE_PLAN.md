# Phase 2 Approval Preparation — Source Recapture Plan

**Status:** **AUTHORISED 2026-12-09 (P2-16) — recapture PERFORMED 2026-12-09.** Evidence is recorded in [02a_SOURCE_RECAPTURE_EVIDENCE.md](02a_SOURCE_RECAPTURE_EVIDENCE.md) and the 10 tracked files under `research/provenance/recapture_2026-12-09/`. **No data was changed automatically.**
**Prepared:** 2026-12-08
**Scope:** the only two active recipes whose sources could not be re-verified live on 2026-12-08.
**Rule:** recapture is **read-only evidence collection**. It does not authorise any recipe-data edit.

---

## 1. Why these two

All 47 active source URLs were requested on 2026-12-08. Forty-four returned usable content; one was intermittent (JAC-007); **two returned HTTP 403 bot challenges** and could not be verified live:

| Recipe | Publisher | Source URL | 2026-12-08 result | Last recorded check |
|---|---|---|---|---|
| **DHA-007** | Eat Healthy 365 | https://eathealthy365.com/authentic-sri-lankan-parippu-dal-curry/ | HTTP **403** (Cloudflare) | 2026-12-07 (prior) |
| **PUM-003** | Wandercooks | https://www.wandercooks.com/sri-lankan-pumpkin-curry/ | HTTP **403** (Cloudflare) | 2026-12-07 (prior) |

Their master values were therefore **not independently re-verified on 2026-12-08**. **Update 2026-12-09:** the authorized read-only recapture was performed. DHA-007 was captured through a reader proxy (direct origin remains Cloudflare-blocked); PUM-003 was recaptured live with Wayback corroboration. The evidence comparison found matching yield, time and quantities with no discrepancies. These are evidence records, not a data change or release approval.

---

## 2. What must be recaptured

| Field | DHA-007 current master | PUM-003 current master |
|---|---|---|
| Yield | 4 | 6 |
| Prep / cook / total (min) | 10 / 25 / 35 | 5 / 25 / 30 |
| Ingredient rows | all | all |
| Source title / author | — | — |

For each recipe, capture at minimum:

1. Page title, publisher, author (if shown).
2. Canonical URL and redirect chain.
3. Yield / servings statement.
4. Prep, cook and total time exactly as stated.
5. Full ingredient list with **exact quantity text and units**.
6. Method steps (for list-vs-method checks).
7. Any nutrition panel or serving note.
8. Capture timestamp, method, and evidence file name.

---

## 3. Archive availability check (done 2026-12-08)

| Recipe | Wayback Machine | Finding |
|---|---|---|
| **PUM-003** | **Available** — `http://web.archive.org/web/20251013040837/https://www.wandercooks.com/sri-lankan-pumpkin-curry/` (snapshot 2025-10-13) | Usable as **corroboration**, not sole authority. Compare with the live page if it can be reached. |
| **DHA-007** | **No recipe-page snapshot found** (CDX returned none for the recipe slug; only 2009 snapshots of the domain root) | Needs another capture method. |

A Wayback capture is a legitimate historical record but may differ from the current live page. Record it separately and label it **archived copy (date)**.

---

## 4. Capture methods, ranked

| # | Method | How | Pros | Cons / caveats |
|---|---|---|---|---|
| 1 | **Manual browser capture** | Open the URL in a normal desktop browser; save page as PDF and full-page screenshot; copy ingredient/method text | Bypasses most bot challenges; captures visible prose | Manual; must record timestamp and URL |
| 2 | **Wayback snapshot** (PUM-003) | Fetch the 2025-10-13 snapshot; save PDF/screenshot; extract facts | Already available; dated provenance | Historical, not current; may lag the live page |
| 3 | **archive.today / other archive** | Search `archive.ph` for the URL | Independent snapshot | Coverage uncertain; may also block |
| 4 | **Publisher contact** | Email the publisher requesting the recipe text or access | Authoritative | Slow; may not respond |
| 5 | **Search-engine cached/AMP view** | Try AMP or text-only variants | Sometimes bypasses | Unreliable; may not be current |
| 6 | **Automated retry** | Repeat the fetch with different headers/proxy | Cheap | Already failed twice; likely to fail again |

**Recommendation:** method 1 for both, plus method 2 for PUM-003 as corroboration; method 4 only if method 1 fails.

---

## 5. Acceptance criteria

A recapture is accepted only if it includes:

- [ ] A timestamped capture (PDF and/or full-page screenshot) stored under `research/` with a clear filename.
- [ ] The exact URL and any redirect chain.
- [ ] The method used (manual browser / Wayback / publisher).
- [ ] Yield and time quoted verbatim, or explicitly marked “not stated”.
- [ ] Full ingredient list with exact quantity text and units.
- [ ] A comparison table: **source value vs master value vs status** (consistent / conflict / not stated).
- [ ] No inferred or converted values presented as source facts.

Suggested filename pattern:
`recapture_<RECIPE_ID>_<YYYYMMDD>_<method>.pdf` / `.png`

---

## 6. Recapture worksheet

| Item | DHA-007 | PUM-003 |
|---|---|---|
| Capture date | | |
| Method | | |
| Canonical URL | | |
| Redirect chain | | |
| Page title / author | | |
| Yield (verbatim) | | |
| Prep / cook / total (verbatim) | | |
| Ingredient list captured? | | |
| Method captured? | | |
| Nutrition panel captured? | | |
| Evidence file(s) | | |
| Source vs master result | | |
| Reviewer initials | | |

---

## 7. What happens after recapture

1. The captured facts are added to a **recapture evidence note** (no workbook edit).
2. If a source value conflicts with the master, it is logged as a new evidence row and referred to the owner under P2-16; it does **not** auto-change the recipe.
3. If the page is still unreachable and no archive exists, the recipe is marked **“source unverified — cannot sign off”** and stays out of the approved set.
4. Any subsequent data change requires a separate approved change batch (P2-14).

---

## 8. Owner decision — recorded 2026-12-09

**P2-16: APPROVED** by Sahan Nimnaka (Project Owner) on 2026-12-09, authorising the read-only recapture of DHA-007 and PUM-003 using the methods above.

- Evidence collection may proceed; no data change follows.
- **Recapture has not yet been performed.** The acceptance checklist in §5 and the worksheet in §6 remain blank.
- Any later data change requires a separate approved change batch (P2-14).

## 9. Execution update — completed 2026-12-09

P2-16 was executed read-only. Timestamped evidence and the evidence note are stored in `research/provenance/recapture_2026-12-09/` and `02a_SOURCE_RECAPTURE_EVIDENCE.md`.

- **DHA-007:** captured through a reader proxy because the origin remained Cloudflare-blocked; no recipe-page Wayback snapshot was available. The 16 source ingredient lines, yield 4, prep 10, cook 25 and total 35 match the master. Direct-origin authority remains unavailable.
- **PUM-003:** live rendered page, JSON-LD and recipe card captured; the 15 source ingredient lines, yield 6 and 5/25/30 match the master. The 2025-10-13 Wayback snapshot corroborates and was not used as sole authority.

No workbook, CHI-004 v3, schema, application code, import or recipe correction was changed.
