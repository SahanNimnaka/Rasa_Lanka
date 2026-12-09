# RasaLanka 2.0 Phase 1 Completion Report

**Review date:** 2026-12-08
**Status:** **FORMALLY APPROVED 2026-12-09 — DATA-11 is approved with final schema design deferred to Phase 2.**
**Formal approval scope:** Phase 1 foundation, recorded P1-01–P1-16 decisions, the 47-item crosswalk and DATA-11 preservation principles. This approval does not authorize development.
**Authorization boundary:** This review changes planning documents only. It does not authorize development, package installation, migrations, imports, service changes, or Git history changes.

> **Later status update:** A separate M1 authorization was subsequently granted on 2026-12-09. Under that authorization the repository was made private and CI was enabled; GitHub Free then left `main` unprotected. This report's row 14 records the decision/documentation state at Phase 1 review time. See [BACKGROUND_SETUP_FINAL_REPORT.md](BACKGROUND_SETUP_FINAL_REPORT.md) for current repository state.

## Executive result

The six-category scope is confirmed and supersedes the older eight-category statements. PostgreSQL installation/service versions can be established locally without credentials: Windows service metadata points to separate PostgreSQL 18 and 19 installations/data directories, and the corresponding `postgres.exe --version` binaries report 18.7 and 19.0. SQL confirmation of the active application connection and provisioning of the RasaLanka database/role remain separate integration checks. A numbering discrepancy is recorded: register P1-11 is media; the earlier decision sheet's item 11 is quantity representation. Neither identifier is renumbered or merged.

The six Phase 1 reports have been reviewed and corrected where new evidence or owner instructions changed their conclusions. The local repository and live GitHub `main` head match. All 16 owner decisions are recorded with their provisional and deferred qualifications; the 47-item crosswalk assigns one primary status to each original question. The owner has now approved DATA-11 preservation principles and deferred final schema design to Phase 2. Phase 1 formal completion approval was recorded on 2026-12-09. See [the completion checklist](PHASE_1_COMPLETION_CHECKLIST.md) and [final sign-off review](PHASE_1_SIGNOFF_REVIEW.md).

## Confirmed decisions and facts

- **Customer-facing categories:** exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. No concrete evidence of a new Rice/Fish requirement was found. Do not reopen the older eight-category taxonomy without such evidence.
- **Local category-adjacent rules:** recipe identity/source lineage must remain distinct from the public category label. This preserves Jack/Polos identity without creating extra categories.
- **Candidate workbook:** current read-only candidate is `data/recipes/Sri_Lankan_Recipes_Master_Final_CHI004_Approved_v3.xlsx`; its SHA-256 is `549c074ccab2dede91aff7cb86cb8e3c00b63b3f5db5aa6afb0d1ad723096db5`; inspected count is 47 active recipes and 744 ingredient rows. This does not approve production import.
- **GitHub:** public repository `SahanNimnaka/Rasa_Lanka`, default branch `main`, current remote head `0d035151b8801c86a6f255c3395b15823f547614`, matching the local commit. The branch API reports it is not protected and has no required status checks.
- **Local service installations:** PostgreSQL 18 service is configured to its 18 installation/data directory, whose server binary reports 18.7; PostgreSQL 19 service is configured to its 19 installation/data directory, whose server binary reports 19.0. Both services report Running and their ports pass readiness checks.
- **No implementation authorization:** existing customer/API code is an observed repository fact, not approval to extend it. The explicit development gate remains.

## Review of the six reports

| Report | Contradiction/assumption found | Correction and remaining evidence limit |
|---|---|---|
| Background setup status | It treated the six-vs-eight taxonomy as an open question and described PostgreSQL versions only as a credential-blocked SQL check. | The six categories are now confirmed. Installed service versions are established from service paths/data directories and matching server binaries; SQL server-version and application database/role checks remain gated. |
| Documentation review | It proposed interpreting six main categories and eight browse categories as separate taxonomies. | Removed that unsupported interpretation. Older eight-category text is superseded; no new Rice/Fish requirement was found. |
| Environment verification | It did not report the inspected Windows service command, data directory, or binary version evidence. | Added `sc.exe qc/queryex` and binary evidence. CIM denied active child-process inspection; no SQL credentials were present or requested. |
| Repository audit | It said no remote check had been performed, relying only on local `origin/main`. | Added a read-only GitHub API check of repository visibility/default branch/head/protection. Remote and local heads match. No remote writes. |
| Technical architecture review | It framed category assignment/admin behavior as unsettled and service versions as unsupported without SQL. | Updated to the owner's single-category/admin-display decisions; clarified service/install versions versus SQL connection verification. |
| Decision register | It had pending entries for choices now answered by the owner. | Recorded the 16 owner decisions with their provisional/deferred statuses and DATA-11 preservation approval; final quantity schema remains Phase 2 work. |

Other claims remain bounded by their evidence: no Git fetch, GitHub write, or push occurred; GitHub metadata is a point-in-time read; database credentials were not accessed; the one-category assignment is an explicit owner decision, not an inference from the six names; and no package/build/test execution was performed.

## Decisions versus proposals

### Confirmed decisions and facts

- The six categories are fixed and each recipe has exactly one main category. Jack and Polos belong under Jackfruit; admins may edit display order/descriptive display details only.
- The owner is final accountable decision-maker. Technical and recipe-data specialists provide evidence-based recommendations, not automatic overall approval.
- Admin MFA is required for all admins; customer email verification and password reset are required; recipe media is public and separate from private temporary customer uploads.
- No application implementation, package installation, migrations, or data import is authorized by the decisions in this document.

### Provisional decisions

- Observed stack accepted provisionally: React 19, Vite 8, Laravel 13, PHP 8.5, PostgreSQL 18.7.
- Runtime targets accepted provisionally: Node 24, PHP 8.5, PostgreSQL 18. Recheck compatibility before implementation/deployment. Docker and exact CI configuration are deferred.

### Deferred decisions

- Production domains until hosting is selected.
- Hosting provider, region, and budget until Phase 3 requirements/usage assessment.
- Numerical RPO/RTO until hosting and production requirements are known; a successful restore test is required before release.
- Git workflow direction decided 2026-12-09 (P1-14/P3-13): direct commits/pushes to `main` allowed for the private single-developer project; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. GitHub settings/CI configuration and authenticated verification remain later implementation-stage actions; development authorization remains separate.
- Session expiry/recovery/revocation before implementation; suspension/deletion/export before public release; media access/retention before upload implementation.

### All 16 owner decision statuses

| # | Decision | Recorded status |
|---:|---|---|
| 1 | Technical baseline | Provisional; compatibility recheck required before implementation/deployment. |
| 2 | Separate customer/admin frontends and one API | Owner decision recorded. |
| 3 | Node 24/PHP 8.5/PostgreSQL 18; Docker/CI | Targets provisional; Docker/exact CI deferred to Phase 3. |
| 4 | Exactly one main category per recipe | Owner decision recorded. |
| 5 | Admin category display edits only | Owner decision recorded; no canonical create/delete/rename. |
| 6 | Local hostname | `localhost` owner decision recorded; examples not changed. |
| 7 | Production domains | Deferred until hosting selection in Phase 3. |
| 8 | Small named least-privilege admin roles | Direction recorded; exact role/action matrix before admin implementation. |
| 9 | MFA all admins | Recorded; session expiry/recovery/revocation due before implementation. |
| 10 | Email verification/password reset | Recorded; suspension/deletion/export due before public release. |
| 11 | Public recipe media/private temporary customer uploads (P1-11) | Direction recorded; access/retention due before upload implementation. Decision Sheet item 11 / DATA-11 is the distinct quantity question. |
| 12 | Hosting/region/budget | Deferred to Phase 3. |
| 13 | RPO/RTO | Numeric targets deferred; successful restore test required before release. |
| 14 | Branch/PR/review/CI settings | Owner decision recorded 2026-12-09 (P1-14/P3-13): direct commits/pushes to `main` allowed (solo private project); PRs/reviewer approval not required; CI checks required on pushes to `main`; force pushes and branch deletion must be blocked. GitHub settings not changed. |
| 15 | Final approval authority | Owner decision recorded. |
| 16 | Specialist validation authority | Owner decision recorded; specialist advice does not replace owner approval. |

### Unresolved questions and verification

- **Decision Sheet item 11 / DATA-11 quantity contract:** owner approved on 2026-12-08: preserve exact original quantity wording, units and source references; create parsed numeric values only when supported by evidence; do not invent missing quantities, automatically select range endpoints, or perform unsupported unit conversions. Final database/API schema design is deferred until Phase 2 review of recipe data and outstanding quantity issues. This is distinct from P1-11 (media). No schema, import, transformation, or application development is authorized.
- **Phase 2:** candidate production-source approval, row-level data/source decisions (DATA-03–DATA-09), 50 numeric ranges (DATA-10), workbook identity/source mapping, yields/times, and portion methodology remain open.
- **Technical integration gate:** before API/database integration, use approved local credentials to verify SQL `server_version` and the RasaLanka database/role. This does not block identifying the configured local installations (18.7/19.0), and no credentials were requested here.
- Exact browser/device, accessibility, privacy/retention, guest recommendation, dashboard, pantry, and media details remain in the crosswalk at their Phase 2/3 gates.

The detailed unresolved source quantity dispositions, numeric-range review, workbook identity/source reconciliation, serving/yield/time approvals, and portion methodology belong to Phase 2. They are not treated as approved by this Phase 1 report.

## Work completed and preserved state

Updated planning documents: `DECISION_REGISTER.md`, `OPEN_QUESTIONS.md` (47-item crosswalk), `PROJECT_OVERVIEW.md`, `FUNCTIONAL_REQUIREMENTS.md`, `DATABASE_DESIGN.md`, `API_DESIGN.md`, `SYSTEM_ARCHITECTURE.md`, `SECURITY_REQUIREMENTS.md`, `DEVELOPMENT_ROADMAP.md`, `PROJECT_STRUCTURE.md`, `TECH_STACK.md`, `ENVIRONMENT_VERIFICATION_REPORT.md`, `REPOSITORY_AUDIT_REPORT.md`, `DOCUMENTATION_REVIEW_REPORT.md`, `TECHNICAL_ARCHITECTURE_REVIEW.md`, and the Phase 1 decision sheet/checklist. Created the reconciliation report.

No application code, recipe workbook, database schema, PostgreSQL configuration/service, or Git history was changed. No files were staged, committed, or pushed. Existing unrelated working-tree changes were preserved. The review did not run tests, builds, or installs.

## Phase 1 conclusion

**Phase 1 is formally approved complete for its recorded scope.** The 47-item crosswalk, 16 P1 owner decisions, and DATA-11 approval are recorded. Phase 2/3 deferrals remain open by design and do not authorize implementation.
