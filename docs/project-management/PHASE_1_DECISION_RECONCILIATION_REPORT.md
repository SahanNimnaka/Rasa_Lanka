# RasaLanka 2.0 Phase 1 Decision Reconciliation Report

**Date:** 2026-12-08
**Status:** **Phase 1 formally approved 2026-12-09; documentation reconciliation complete.**
**Scope:** Records the owner's 16 supplied decisions, cross-references the 47 open questions, and reconciles related Markdown. It does not authorize implementation.

## 1. Summary of the 16 owner decisions

| # | Owner decision | Recorded status |
|---:|---|---|
| 1 | Accept React 19, Vite 8, Laravel 13, PHP 8.5, PostgreSQL 18.7 provisionally. | **Provisional.** Compatibility recheck required before implementation and deployment. |
| 2 | Maintain separate customer and admin frontend applications using one shared Laravel API. | **Owner decision recorded.** |
| 3 | Use Node 24, PHP 8.5, PostgreSQL 18 provisionally; defer Docker and exact CI configuration. | **Provisional / deferred.** Targets provisional; Docker and CI configuration deferred to Phase 3. |
| 4 | Assign each recipe exactly one main category. | **Owner decision recorded.** |
| 5 | Let admins edit display order and descriptive display details only; no create/delete/rename of canonical categories. | **Owner decision recorded.** |
| 6 | Use `localhost` consistently for local browser/API development. | **Owner decision recorded.** Existing example files were not changed. |
| 7 | Defer production domains until hosting is selected. | **Deferred to Phase 3.** |
| 8 | Use a small set of named, least-privilege admin roles. | **Owner decision recorded.** Exact roles/actions required before admin implementation. |
| 9 | Require MFA for all admins. Finalize session expiry, recovery, and revocation before implementation. | **Owner decision recorded.** MFA selected; operational details are a pre-implementation gate. |
| 10 | Require customer email verification and password reset; define suspension/deletion/export before public release. | **Owner decision recorded.** Lifecycle direction selected; remaining behavior due before release. |
| 11 | Keep approved public recipe media separate from private temporary customer uploads; finalize access/retention before uploads. | **Owner decision recorded.** High-level boundary selected; details due before upload implementation. |
| 12 | Defer hosting provider, region, and budget until Phase 3 assessment. | **Deferred to Phase 3.** |
| 13 | Defer numeric RPO/RTO until hosting/production needs are known; require successful restore test before release. | **Deferred / release gate.** Targets deferred; restore-test requirement recorded. |
| 14 | Defer exact branch/PR/review/CI settings until Phase 3; prohibit force-push and history rewriting. | **Superseded by owner decision 2026-12-09 (P1-14/P3-13).** Private single-developer project: direct commits/pushes to `main` allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. No GitHub settings changed by this record. |
| 15 | Owner is final accountable decision-maker for requirements, UAT, and releases. | **Owner decision recorded.** |
| 16 | Technical and recipe-data specialists provide evidence-based recommendations but do not automatically have overall approval authority. | **Owner decision recorded.** |

The exact six customer-facing categories remain **Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin**. Jack and Polos remain under Jackfruit. This fixed scope was already confirmed and was not reopened.

**Numbering reconciliation:** The 16 owner decisions in the register retain P1-01–P1-16 and their original wording. In that set, P1-11 is the approved media boundary. The existing user decision sheet separately labels ingredient quantity representation as its item 11 (DATA-11); the owner has now explicitly approved its preservation principles and Phase 2 schema deferral. These are different records and must not be shifted, merged, or treated as equivalent.

## 2. Status of the 47-item `OPEN_QUESTIONS.md` crosswalk

All 47 numbered questions were located in `docs/project-management/OPEN_QUESTIONS.md`. Their original numbered entries remain present. The appended crosswalk gives each item a status, supporting direction/evidence, remaining action, and phase gate.

Crosswalk totals (questions may also contain a recorded direction with later details still due):

- **Confirmed:** 1 item (#31, mock/manual recognition only; real AI requires a separate approval).
- **Owner decision recorded:** 16 items, with provisional or future-detail qualifiers retained in each row.
- **Deferred to Phase 2:** 5 items (#2–3, #17, #35, #47).
- **Deferred to Phase 3:** 24 items (#1, #9–10, #13–14, #16, #18–20, #22–24, #27–30, #32, #34, #36–40, #42–43).
- **Superseded:** 1 item (#4, older Rice/Fish direction).
- The five status totals above sum to all 47 numbered items. Qualifiers such as provisional targets and deferred implementation details remain in the evidence/action cells; they do not replace the primary status. No item was deleted. DATA-11 is an additional recorded owner decision outside these original 47 questions; its final schema remains deferred to Phase 2.

Phase 2 data questions DATA-02 through DATA-10 remain open: production-source approval, row-level quantity/source decisions, 50 numeric ranges, source identity/mapping, and serving/yield evidence. Decision Sheet item 11 / DATA-11 preservation principles are now approved; final quantity schema design is deferred to Phase 2.

## 3. Documents reviewed and updated

### Reviewed as requested

- `docs/project-management/PHASE_1_COMPLETION_REPORT.md`
- `docs/project-management/PHASE_1_COMPLETION_CHECKLIST.md`
- `docs/project-management/DECISION_REGISTER.md`
- `docs/project-management/OPEN_QUESTIONS.md` (current path; 47 questions verified)
- `docs/architecture/TECHNICAL_ARCHITECTURE_REVIEW.md`
- `docs/project-management/DOCUMENTATION_REVIEW_REPORT.md`
- `docs/project-management/REPOSITORY_AUDIT_REPORT.md`
- `docs/project-management/ENVIRONMENT_VERIFICATION_REPORT.md`

### Related documents reconciled

- `docs/architecture/SYSTEM_ARCHITECTURE.md`
- `docs/architecture/TECH_STACK.md`
- `docs/database/DATABASE_DESIGN.md`
- `docs/api/API_DESIGN.md`
- `docs/security/SECURITY_REQUIREMENTS.md`
- `docs/requirements/FUNCTIONAL_REQUIREMENTS.md`
- `docs/architecture/PROJECT_STRUCTURE.md`
- `docs/project-management/DEVELOPMENT_ROADMAP.md`
- `docs/project-management/PROJECT_OVERVIEW.md`
- `docs/project-management/PHASE_1_USER_DECISION_SHEET.md` (marked superseded by recorded decisions)
- The decision sheet was clarified: its quantity item 11 is now owner-approved as DATA-11; its numbering differs from owner register P1-11 (media).

### Created or revised in this reconciliation

- `docs/project-management/DECISION_REGISTER.md` — 16 individually numbered owner decision records plus outstanding data/integration items.
- `docs/project-management/OPEN_QUESTIONS.md` — 47-item status crosswalk appended without removing the original questions.
- `docs/project-management/PHASE_1_COMPLETION_CHECKLIST.md` and `PHASE_1_COMPLETION_REPORT.md` — updated to reflect recorded decisions and remaining gates.
- `docs/project-management/BACKGROUND_SETUP_STATUS_REPORT.md`, `DOCUMENTATION_REVIEW_REPORT.md`, `REPOSITORY_AUDIT_REPORT.md`, `ENVIRONMENT_VERIFICATION_REPORT.md`, and `docs/architecture/TECHNICAL_ARCHITECTURE_REVIEW.md` — reconciled to current decisions/evidence.
- Related architecture, requirements, security, structure, stack, API, database, and roadmap documents listed above were corrected where they contradicted recorded directions.
- This reconciliation report was created.

## 4. Contradictions found and corrections made

1. **Category relation was still described as open/many-to-many.** The owner selected one main category per recipe. The database/API/requirements/architecture notes now record this conceptual direction and the admin display-only permissions. No database schema or API contract was frozen.
2. **Local hostname and production domains were both open.** `localhost` is now recorded for local browser/API use. Production domains remain deferred until hosting is chosen; existing example config was not changed.
3. **Stack and runtime selections were described as unapproved.** They are now recorded as provisional. Compatibility recheck is still required before implementation/deployment; package versions were not changed.
4. **Admin security/account behavior was treated as wholly undecided.** Mandatory admin MFA, least-privilege named roles, email verification, and password reset are recorded. Exact role matrix/session rules and customer suspension/deletion/export remain at their stated gates.
5. **Media and deployment topics were treated as wholly undecided.** The public recipe/private temporary customer upload boundary is recorded. Access/retention details remain due before upload implementation; hosting and numeric recovery targets remain deferred to Phase 3.
6. **The question bank had no item-level crosswalk.** All 47 items now have status, evidence/direction, remaining action, and a phase gate. Historical eight-category statements are marked superseded.
7. **Decision 11 was ambiguously referenced.** The register's P1-11 is recorded media handling; the sheet's item 11 / DATA-11 is quantity representation. The owner has now approved DATA-11. Both identifiers remain distinct.

## 5. Deferred decisions and completion gates

- **Phase 2:** approve or reject the candidate as the production source after data review; resolve DATA-03–DATA-09 source/quantity cases, DATA-10 ranges, and source identity/yield/time issues. Do not infer quantities or apply portion factors.
- **Phase 1 owner sign-off:** DATA-11 preservation principles are approved, with final schema/API shape deferred until Phase 2 review of the 57 records and 50 ranges. No schema is frozen in Phase 1.
- **Before implementation:** recheck provisional stack compatibility; define exact admin roles/actions; finalize mandatory MFA enrollment/recovery, session expiry/revocation; align local examples to `localhost` in an authorized configuration task.
- **Before uploads:** set access and retention/expiry rules for temporary private customer uploads and select media handling details.
- **Phase 3:** select production domains after hosting; decide provider/region/budget, exact Docker/CI and Git workflow settings, dashboard/recommendation/guest/offline details, and numerical RPO/RTO.
- **Before public release:** define account suspension/deletion/export and complete a successful backup restore test.
- Force-push/history rewriting remain prohibited. No repository settings were changed.

## 6. Outstanding technical verification tasks

- Before API/database integration, verify the selected PostgreSQL connection with SQL using credentials available through the approved local setup, and confirm the RasaLanka database/role. Local service/install binaries identify PostgreSQL 18.7 and 19.0; SQL confirmation was not performed because credentials were absent. No credentials were requested and no services/configuration were changed.
- Recheck framework/runtime and package compatibility before implementation/deployment; provisional acceptance is not a permanent version pin.
- Align example browser/API host values to `localhost` only in a separately authorized configuration task, then validate cookie/CSRF behavior when implementation work is approved.
- Define and run the successful backup restore test before release after hosting and recovery policy are selected.

## 7. Outstanding gates after Phase 1

- The database document still contains a required numeric `amount` proposal, which is incompatible with observed qualitative/ranged source data; it is labeled unapproved. DATA-11 preservation principles are approved, but final schema is deferred to Phase 2. No schema was changed.
- The project owner formally approved Phase 1 on 2026-12-09. The checklist criteria are supported by the report, crosswalk and recorded decisions.

Phase 2 data approvals and Phase 3 deferrals are not marked resolved and do not need to be completed during Phase 1 if their gates remain explicit. They do not block Phase 1 owner sign-off.

## 8. Recommendation on formal Phase 1 sign-off

**Phase 1 is formally approved complete.** All 16 P1 decisions, all 47 crosswalk statuses, and DATA-11 are recorded. The owner approved the preservation principles and deferred final schema design to Phase 2. This does not authorize implementation.

## Preservation and Git status

This reconciliation modified Markdown documentation only. No application source, recipe workbook/source dataset, database schema, package manifest/lockfile, PostgreSQL configuration/service, GitHub setting, or Git history was changed. Nothing was staged, committed, or pushed. Existing unrelated changes remain preserved.
