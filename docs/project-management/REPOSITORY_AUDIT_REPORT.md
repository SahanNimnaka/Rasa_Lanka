# GitHub and Repository Audit

**As of:** 2026-12-08
**Working directory:** `D:\Rasa_Lanka`
**Requested repository:** `SahanNimnaka/Rasa_Lanka`

> **Superseded repository state (2026-12-09):** the repository is now **private**, `main` = `1c27c271cb57823b2663c94998aa4e83007af3a5`, the worktree was committed clean at that commit, CI `.github/workflows/ci.yml` is active (first run passed), and the `protect-main` ruleset became unavailable after the private switch under GitHub Free. The 2026-12-08 details below are the audit baseline only.

## Repository state

- Git worktree on `main`, tracking `origin/main`.
- `origin` is `https://github.com/SahanNimnaka/Rasa_Lanka.git` for fetch and push. A read-only GitHub API check on 2026-12-08 confirmed the repository is public, default branch `main`, and branch head `0d035151b8801c86a6f255c3395b15823f547614`, matching the local commit. The `main` branch API reports `protected: false` and no required status checks. No remote write was performed.
- Latest local commit observed: `0d03515 docs: establish RasaLanka project foundation`.
- Staged changes: none.
- Working tree: modified `.gitignore`; deleted old root-level tracked docs/spreadsheets; untracked `.github/`, `README.md`, `api/`, `apps/`, `data/`, `docs/`, and `research/` trees.
- This dirty state pre-existed the audit. No reset, clean, stage, commit or push occurred.

## Relocation check

Every old root-level deleted document/workbook name was found under the new directory structure. Examples: `API_DESIGN.md` under `docs/api/`, `DATABASE_DESIGN.md` under `docs/database/`, `PROJECT_OVERVIEW.md` under `docs/project-management/`, and recipe reconciliation/audit files under `data/recipes/`. The current commit retains the old paths; the working tree shows old paths deleted and new paths untracked. This is consistent with the stated migration. Do not discard either side to “fix” status.

## Structure and implementation inventory

- `apps/customer/`: React 19 PWA, source, tests, manifest/lockfile and installed dependencies.
- `apps/admin/`: pending README only.
- `api/`: Laravel 13 scaffold, Composer lock/vendor, Sanctum config, baseline framework/Sanctum migrations, and one authenticated `/api/v1/user` endpoint; no recipe/catalog domain controllers or migrations found.
- `data/recipes/`: original master copy, CHI-004 candidate versions and reports.
- `docs/`: requirements, architecture, database, API, security and management documents.
- `research/`: scripts, provenance, workbook JSON exports and derived/reconciliation data.
- `.github/workflows/`: `.gitkeep` only; no CI workflow.

## `.gitignore`

The file is modified relative to the current commit. Its current rules cover nested `.env` files, dependencies, build outputs/caches, local provenance, private data, database dumps and model artifacts. The change is uncommitted and untouched. Nested `.env` files are ignored and `.env.example` files are allowed. No local API/customer `.env` exists.

## Recommendations

1. Preserve the dirty worktree; review exact changed files before any future commit.
2. Distinguish relocated originals from actual deletions. Review untracked paths for private/generated artifacts before approving Git changes.
3. Add CI only after branch/build/test requirements are approved.
4. Owner decision recorded 2026-12-09 (P1-14/P3-13): private single-developer project; direct commits and pushes to `main` are allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. No branch protection or workflow configuration was changed by this record.

**Result:** Local branch, configured remote, staged/unstaged/untracked state, last commit, structure and relocation mappings were verified. The live GitHub default branch/head and protection status were also checked read-only. The pre-existing worktree remains intact.
