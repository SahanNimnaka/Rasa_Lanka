# RasaLanka 2.0 Background Setup Status

**As of:** 2026-12-08 (historical snapshot)
**Scope:** Read-only project audit and planning reports; no application or recipe source data was changed.

> **Superseded status (2026-12-09):** this 2026-12-08 snapshot is retained as historical evidence. Phase 1, Phase 2 (existing-dataset preservation/structural validation scope) and Phase 3 are now owner-approved. A separate foundation-scoped M1 authorization was granted and implemented on 2026-12-09: repository is private, CI is active with a successful first run, customer auth + `/api/v1` envelope + OpenAPI foundation exist, and framework/Sanctum migrations were applied locally. GitHub Free disabled rulesets on the private repository, so enforced branch protection is deferred. Recipe import, recipe-domain implementation, admin implementation and production deployment remain excluded. See [DECISION_REGISTER.md](DECISION_REGISTER.md), [PHASE_3_TECHNICAL_READINESS_REPORT.md](PHASE_3_TECHNICAL_READINESS_REPORT.md) and [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

## Executive status

**Development readiness: NOT READY.** The owner has recorded 16 Phase 1 decisions, with provisional/deferred statuses, and all 47 open questions now have a crosswalk. DATA-11 preservation principles are approved, while final quantity schema design and Phase 2 recipe/data decisions remain deferred or pending. Phase 3 designs exist as proposals, while the customer frontend and API scaffold are already present. The explicit no-development approval gate remains in force.

## Verified project state

- The local project is a Git worktree on `main`, tracking `origin/main`; `origin` points to `SahanNimnaka/Rasa_Lanka`. Current status shows a modified `.gitignore`, root-level tracked files deleted from their old locations, and new paths untracked. Staged changes are empty. The old Markdown/spreadsheet names were found at their new `docs/` or `data/recipes/` paths. No files were staged, committed, pushed, reset, or cleaned.
- The repository contains `apps/customer/`, `apps/admin/`, `api/`, `data/`, `docs/`, `research/`, and `.github/`. `apps/customer/` is a substantial React PWA. `api/` is a Laravel 13 scaffold with Sanctum and one `/api/v1/user` route. `apps/admin/` contains only its pending-status README. No CI workflow exists beyond `.github/workflows/.gitkeep`.
- The current candidate `data/recipes/Sri_Lankan_Recipes_Master_Final_CHI004_Approved_v3.xlsx` has SHA-256 `549c074ccab2dede91aff7cb86cb8e3c00b63b3f5db5aa6afb0d1ad723096db5`; direct workbook inspection found 47 active recipes and 744 ingredient rows. The preserved original master hash is `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`.
- The detailed quantity review is present in [the Markdown review](../../data/recipes/reports/REMAINING_46_INGREDIENT_QUANTITY_DETAILED_REVIEW.md) and [the approval workbook](../../data/recipes/reports/REMAINING_46_INGREDIENT_QUANTITY_DETAILED_APPROVAL.xlsx). They cover 57 records across 32 recipes, identify 7 owner approval areas, and put 50 numeric ranges in a separate category. The candidate remains unchanged.

## Phase status

| Phase | Status | Verified state | Main blocker / next action |
|---|---|---|---|
| **1. Foundation and technical architecture** | **In progress** | Core project, architecture, requirements, API, database, security, roadmap, environment and Git materials exist and were reviewed. Current tool versions and repository state were checked. | Reconcile stale project/environment claims; resolve category scope, API/auth origin, schema and security decisions; then approve document corrections. |
| **2. Recipe data preparation** | **In progress; awaiting decisions** | The current CHI-004 candidate hash and 47/744 counts are verified. The 57-row quantity review exists. | Resolve the 7 quantity decision areas; review 50 numeric ranges, yields/times, identity/source lineage, measurement representation and portion methodology. Do not treat the dataset as production-ready. |
| **3. Technical finalisation and readiness** | **Not ready to begin implementation** | Proposed database/API/security/deployment plans exist. Customer frontend code and a Laravel scaffold are already in the worktree; admin application and domain API are not implemented. | Complete Phase 1/2 approvals first; then finalize API/database contracts, security, product workflows, infrastructure and acceptance criteria. No additional implementation was done in this audit. |

## Environment snapshot

- Node.js `24.23.0`, npm `11.21.3`; customer dependencies resolve from the lockfile (`npm ls --depth=0` showed the installed package tree).
- PHP `8.5.13`, Composer `2.11.3`, Laravel `13.45.0`, Sanctum `4.5.0`; Composer's non-development platform requirements pass, and `pdo_pgsql` is loaded.
- PostgreSQL 18 and 19 services are both Running. `sc.exe qc/queryex` identifies their configured `pg_ctl.exe` paths and data directories; the corresponding installed `postgres.exe --version` binaries report 18.7 and 19.0. Readiness checks accept connections on ports 5433 and 5432. This establishes the configured service/install versions, but not SQL-reported `server_version` for the active connection or the RasaLanka database/role. A read-only SQL query was not authenticated because project credentials are absent; no credentials were requested or configuration/services changed.
- Docker and `psql` are not on `PATH` (the PostgreSQL client exists inside versioned installation folders). No packages were installed and no tests or builds were run.

## Highest-priority findings

1. `PROJECT_OVERVIEW.md`, `OPEN_QUESTIONS.md`, `DEVELOPMENT_ROADMAP.md`, `PROJECT_STRUCTURE.md`, and parts of `TECH_STACK.md` still state that the local folder/GitHub repository are empty, tools are unavailable, or code/data do not exist. These claims conflict with the inspected worktree.
2. The current candidate has 47 recipes and 744 ingredient rows; older reports describe different workbook snapshots (including 59 recipes/889 rows). Historical reports should remain preserved but labelled by source version.
3. The approved customer-facing category scope is exactly six: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. Each recipe has exactly one main category; admins may change display order/descriptive display details only. Older eight-category statements are superseded.
4. The proposed `recipe_ingredients` schema requires a numeric amount, which cannot faithfully store qualitative quantities, ranges, omissions, or source wording without additional fields.
5. The owner selected `localhost` consistently for local browser/API development. Existing `.env.example` values still mix `localhost` and `127.0.0.1`; align them only in an authorized configuration task. Production domains are deferred until hosting selection.

## Decisions and dependencies

The updated [decision register](DECISION_REGISTER.md) records all 16 owner directions and DATA-11. Provisional targets remain provisional and deferred items remain open. Phase 2 data approvals and final quantity schema design remain pending; preservation principles are approved. Local and production auth, media, account, and operational details have recorded gates in the [47-item crosswalk](OPEN_QUESTIONS.md).

## Readiness conclusion

The current project is **not ready for new software development** under the stated gate. The 47-item crosswalk, 16 owner directions, and DATA-11 preservation principles are recorded; final quantity schema design and Phase 2 recipe-data decisions remain pending. The domain API/schema are not complete; the admin application is absent; and the RasaLanka database/role is not verified. The completion report/checklist name the remaining technical and phase-level sign-off gates.

Phase 1 is formally approved complete for its recorded scope. See [the Phase 1 completion report](PHASE_1_COMPLETION_REPORT.md), [completion checklist](PHASE_1_COMPLETION_CHECKLIST.md), and [decision register](DECISION_REGISTER.md). Phase 2/3 scope and implementation remain separately governed.
