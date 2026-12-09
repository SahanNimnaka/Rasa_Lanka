# RasaLanka 2.0 — Open Questions and Decisions

**Status (2026-12-09):** This file preserves the historical 47-question bank and its status crosswalk. M1 was subsequently committed/pushed and Step 2 schema implementation was separately authorized and completed locally; the current next-step gate is owner review. Current decisions are governed by [DECISION_REGISTER.md](DECISION_REGISTER.md), [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md), and [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md); do not treat an old question phrasing as an open decision when the current decision register records it as resolved.

Phase 1 and the bounded Phase 2 existing-dataset scope are approved. P3-01 through P3-15 are recorded as owner-approved planning decisions. Phase 2 does not approve recipe content, expert/nutrition validation, corrections, or imports. M1 is committed and CI-verified. The separately authorized Step 2 schema is applied to PostgreSQL 18.7, contains no recipe data, and awaits owner review before Step 3.

The current controlled source for Phase 2 is `data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx` (47 active recipes, 744 ingredient rows, SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`). Older multi-workbook counts below are historical evidence, not the current approved release dataset. Category mapping/publication rights remain open for release.

## Repository and source data

1. **Repository governance (resolved 2026-12-09):** owner decision P1-14/P3-13 records a private, single-developer workflow with direct commits/pushes to `main`, no PR/reviewer requirement, automated CI on pushes to `main`, and blocked force-push/branch deletion. Current state: private repository, `main` at `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`, M1 CI successful. GitHub Free disabled the `protect-main` ruleset after the private-visibility change, so enforced protection remains deferred until a plan upgrade or approved alternative.
2. **Workbook source of truth and authorization:** Ten workbooks (eight category-specific, two consolidated) are now available and audited. Which set is authoritative, are all files final and authorized for publication, and may the consolidated workbooks be used only after reconciliation?
3. **Workbook mapping:** The category workbooks contain 20 unique recipe IDs; the master contains 59. Only 14 IDs overlap and 11 shared IDs have different titles; six category IDs are absent from the master. Approve a row-level mapping and source identity rule before import.
4. **Superseded category note:** An earlier decision recorded Rice and Fish as customer-facing categories. This was superseded by the owner's 2026-12-08 confirmation of exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. Do not add Rice/Fish absent a new requirement. Historical workbook-source questions remain separate from the approved category list.

## Stack and architecture

5. **Laravel major:** Approve Laravel 13/PHP 8.5 as the new-build baseline, or require Laravel 12/PHP 8.3 despite Laravel 12's February 2027 security-support end?
6. **Frontend major versions:** Approve Vite 8 / current compatible React Router and a supported Node 24 environment, or preserve Vite 7 as a hard constraint? React 19 and Tailwind 4 remain compatible directionally.
7. **PostgreSQL:** Use PostgreSQL 18 at its current minor for broad provider maturity, or require PostgreSQL 19.0? Which managed host supports the chosen major?
8. **Frontend topology:** Approve two separate SPA builds in one monorepo, or prefer one React app with separate customer/admin route shells?
9. **Domain/auth topology:** What production domains/origins are planned for customer, admin, and API? Cookie auth/CORS/CSRF configuration depends on this.
10. **Deployment/hosting:** Preferred PHP hosting, frontend hosting/CDN, PostgreSQL provider, object storage, region/data-residency, and CI/CD provider?

## Product behavior

11. **Account lifecycle:** Is email verification required? Is password reset required? What email/SMS provider will deliver messages?
12. **Admin security:** Is MFA mandatory? Which admin roles are needed (e.g. content editor, support, super admin), and who can grant/revoke roles?
13. **Customer management:** Which admin actions are permitted (view, suspend, reactivate, delete, export, reset)? How are actions audited?
14. **Dashboard:** Which statistics and definitions are required (registered customers, published recipes, video count, activity, recommendation use)? Should any metric be time-bounded?
15. **Recognition mock:** What should the mock/manual workflow show (manual candidate entry, seeded fixed mock response, or explicit upload then user-confirmed list)? Should images persist at all? Recommendation: mock output must be visibly labeled and user-editable.
16. **Pantry quantities:** Are multiple entries/lots per ingredient needed, or one aggregate amount? Which units/languages and conversion rules are authoritative?
17. **Serving scale:** How should fractions, ranges, vague amounts (“to taste”), unit conversion, rounding, and quantity-less ingredients display?
18. **Recommendations:** How are recipes ranked? Should exact matches outrank partial matches? Should quantity sufficiency, exclusions, dietary requirements, or recipe time filters be considered?
19. **Cooking flow:** Is step completion/progress saved per user/session? Should progress persist across devices?
20. **Favorites:** Is favorites functionality in MVP or only reserved in the data model?
21. **Category assignment/admin behavior — owner decision recorded (P1-04/P1-05):** Resolved: exactly one main category per recipe; the fixed list is Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin; Jack and Polos belong under Jackfruit. Admins may edit display order and descriptive display details only; they cannot create, delete, or rename canonical categories. The earlier multi-category and admin-edit questions are closed; mapping details and schema/API shape remain subject to later review.

## Media and privacy

22. **Video source:** Must every video be uploaded to owned storage, or may admins register external YouTube/Vimeo/etc. URLs? If external, which providers are allowed?
23. **Video processing:** Supported formats, maximum size/duration, transcoding/adaptive bitrate, thumbnails, captions/subtitles, autoplay, and CDN expectations?
24. **Upload workflow:** Should large videos use resumable/direct-to-object-storage upload, or is bounded server-mediated upload acceptable for the first release?
25. **Images:** Allowed image formats/size, retention, deletion, and whether images may be used for any later model work (recommendation: no without explicit consent and separate approval)?
26. **Customer privacy:** Account deletion/export, pantry retention, anonymization, audit log retention, terms/privacy notice, and applicable jurisdictional obligations?

## Acceptance and operations

27. **Quality targets:** Supported browsers/devices, accessibility target, page/API performance budgets, expected concurrent users, availability target, RPO/RTO?
28. **Offline PWA:** Which public recipes (if any) should be readable offline? Should any authenticated data or changes be cached/synchronized? Recommendation: no private data cache or offline mutation in MVP.
29. **Test/release ownership:** Who approves acceptance/UAT, production deploys, incident response, and rollback?
30. **Milestone pushes:** The brief requires every validated milestone to be committed and pushed. Who can configure branch protection/credentials and authorize repository initialization/push once repository setup is resolved?

## Immediate recommendation

**Historical recommendation, superseded 2026-12-08:** The earlier priority list predates the owner's 16 recorded directions below. Use the item-by-item crosswalk at the end of this file for current status, evidence, and phase gates. The six-category scope is fixed as Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin; Jack and Polos are under Jackfruit.

## Additional questions identified in document review

31. **AI scope conflict:** Does “separate recognition service, integrated at the final stage” supersede the earlier instruction to defer AI integration? Recommendation: keep the current deliverable mock/manual only; if desired, approve a separate future integration milestone, with no training/pipeline unless separately approved.
32. **Recipe images:** Are recipe cover images and admin upload/replace/delete required in addition to customer ingredient-image capture? If yes, one cover or multiple gallery images, alt text, allowed formats/limits, and public/private delivery?
33. **Category administration/cardinality — owner decision recorded (P1-04/P1-05):** This repeats question 21; it is retained as a separate original question ID, not merged. Resolved: exactly one main category per recipe, the same fixed six-category list, and admin edits limited to display order/descriptive details. Creating, deleting, or renaming canonical categories is not allowed. The earlier eight-category statement is superseded; data mapping and final schema/API shape remain later review work.
34. **Guest recommendations:** Can a visitor manually enter ingredients and get recommendations without an account, or must pantry/recommendations require sign-in?
35. **Serving representation:** The audit found free-text/range quantities, nonnumeric per-person values, six estimated yields, and nine interpreted yields in the master. Which source yields and quantities may be approved for scaling, and what rounding/fraction policy should apply? Provisional age-based portion factors must not be used without separate validation.
36. **Recommendation truthfulness:** Should matching only indicate ingredient presence, or compare pantry quantities when compatible unit conversions exist? What threshold/ranking determines the order?
37. **Media delivery:** Approve Cloudflare R2 for recipe images and Cloudflare Stream for videos, or choose another provider? Are public recipe videos allowed to use short-lived signed URLs?
38. **Video ownership:** Must admins upload owned video files, or may they attach third-party hosted URLs? Which hosts are permitted, and how are removal/licensing/availability handled?
39. **Recipe content images:** Are video thumbnails the only video image metadata, or can recipes and instruction steps also have images?
40. **Repository workflow:** Approve one monorepo with `main` as the primary branch and a practical solo-developer workflow. **Owner decision recorded 2026-12-09 (P1-14/P3-13):** private single-developer project; direct commits and pushes to `main` are allowed; pull requests are not required; mandatory reviewer approval is not required; automated CI checks must run on pushes to `main`; force pushes must be blocked; branch deletion must be blocked. This record itself did not change GitHub settings; a separate M1 authorization later made the repository private and enabled CI. GitHub Free currently leaves `main` unprotected.
41. **Supported local/CI environment:** Local tools observed on 2026-12-08: Node 24.23.0/npm 11.21.3; PHP 8.5.13/Composer 2.11.3; Laravel 13.45.0; PostgreSQL 18.7 and 19.0 service installations. Which runtime versions should CI/deployment support, and is Docker/devcontainer support required? PostgreSQL 18.7 service binary is configured at the API example's port 5433; SQL/database-role confirmation remains an integration gate.
42. **Deployment architecture:** Approve Cloudflare Pages + Render Singapore + R2 + Stream as the initial deployment recommendation, or prefer Laravel Cloud/AWS/another host? Confirm monthly budget, region/data-residency and whether paid compute/DB is acceptable.
43. **Availability/recovery targets:** What uptime expectation, maximum data loss (RPO), and recovery time (RTO) are appropriate for a university project and any production demo?
44. **Project images/uploads privacy:** How long may ingredient photos and abandoned uploads remain? Is user consent needed for camera upload even when no AI is called?
45. **Audit and privacy:** What retention is required for customer records/admin audit logs? Who is responsible for data protection/legal review and production incident response?
46. **Acceptance owner:** Who approves requirement traceability, workbook import mapping, browser/device matrix, accessibility target and final UAT?
47. **Workbook discrepancies:** Who will review the 11 shared-ID title differences, six category-only IDs, repeated recipe/ingredient pairs, source conflicts, paraphrased content, and expert-validation status? Is the consolidated master the starting point for this review, or should the category workbooks take precedence?

## 47-item status crosswalk

**Status key:** Each question has one primary status. `Owner decision recorded` can have a provisional choice or later implementation details in the evidence/action columns; it does not mean those details are approved. Items explicitly assigned to a later phase use the corresponding deferred status. DATA-11 is an additional decision outside these 47 original questions; its preservation principles are owner-approved and final schema design is deferred to Phase 2.

The numbered questions and this crosswalk preserve the earlier question-bank snapshot. P3-01 through P3-15 and the Phase 2 owner dispositions were recorded later on 2026-12-09; current status is governed by `DECISION_REGISTER.md`, `PHASE_2_DECISION_REGISTER.md`, and the final background report. In particular, do not treat the table's old “Deferred to Phase 2/3” labels as unapproved owner decisions where a later register records approval. Recipe release/schema/import, implementation, and deployment still require their separate gates.

| # | Topic (question above) | Current status | Evidence / recorded direction | Remaining action and phase gate |
|---:|---|---|---|---|
| 1 | Repository governance | Owner decision recorded (2026-12-09) | P1-14/P3-13: private single-developer project; direct commits/pushes to `main` allowed; CI on pushes; force pushes and branch deletion must be blocked. CI is active; current GitHub Free/private plan does not enforce rulesets. | No setting changes under this task. Owner chooses a plan upgrade or approved alternative if enforcement is required. |
| 2 | Workbook source and publication authority | Bounded Phase 2 scope approved; release pending | Current Phase 2 source-copy master: 47 active recipes/744 rows, preserved unchanged. The v4 workbook is a separate review artifact. No recipe is approved for release. | Preserve source; expert/nutrition evidence, owner release decisions and separate schema/import authorization remain required. |
| 3 | Workbook identity mapping | Owner disposition recorded; release pending | P2-02 retains 47 identities, 5 duplicate links, 9 collisions as distinct, and 3 candidates as non-active; no merge/add/rename/renumber was applied. | No source identity changes or import without separate approval and supporting evidence. |
| 4 | Earlier Rice/Fish category direction | Superseded | Owner confirmed exactly six categories; no Rice/Fish category without a new requirement. | None unless a concrete new requirement is raised; preserve Jack/Polos identity under Jackfruit. |
| 5 | Laravel/PHP baseline | Owner decision recorded | Owner accepted Laravel 13/PHP 8.5 provisionally. | Recheck compatibility before implementation and deployment. |
| 6 | Frontend major/runtime baseline | Owner decision recorded | Owner accepted React 19/Vite 8 and Node 24 provisionally; current React Router DOM version is an installed fact, not a separately pinned owner choice. | Recheck compatibility and choose exact versions before implementation/deployment. |
| 7 | PostgreSQL major | Owner decision recorded | Owner accepted PostgreSQL 18, with 18.7 observed locally, provisionally. | Recheck supported minor/host compatibility before deployment; SQL/DB-role verification before app integration. |
| 8 | Frontend topology | Owner decision recorded | Maintain separate customer and admin frontend applications using one shared Laravel API. | Reflect as target architecture; do not begin implementation without separate authorization. |
| 9 | Production domains/auth topology | Policy approved; exact domains pending | P3-05 approves one owned root domain with customer/admin/API origins; local development uses `localhost`. | Owner confirms domain ownership and production origins before provisioning/auth configuration. |
| 10 | Hosting | Topology approved; cost/provisioning pending | P3-02 approves Cloudflare Pages, Render Singapore, R2 and Stream as the planning topology. | Owner confirms cost, exact plans, domain, and provider compatibility before provisioning. |
| 11 | Customer account lifecycle | Policy approved; implementation pending | P3-08 requires email verification/reset, suspension/reactivation/export, and a 30-day deletion grace period. | Owner selects mail provider and ensures privacy/release decisions; implement only under later authorization. |
| 12 | Admin security | Baseline approved; detailed controls pending | P3-06 sets 15-minute idle/8-hour absolute admin sessions; P3-07 requires Super Admin, Content Admin, Support Admin and mandatory MFA. | Owner approves action matrix and assigns recovery operator/provider before admin implementation. |
| 13 | Customer management actions | Deferred to Phase 3 | Suspension, deletion, and export behavior must be defined before public release. | Set allowed actions, audit requirements, and retention before customer-management implementation/release. |
| 14 | Dashboard metrics | Deferred to Phase 3 | No metric list/definitions were included in the 16 owner decisions. | Agree metrics and time windows before dashboard implementation. |
| 15 | Recognition mock and image persistence | Policy approved; implementation pending | Recognition remains mock/manual absent separate AI approval. P3-11 requires private customer images deleted after 24 hours, separate from approved public recipe media. | Owner approves consent/legal notice and implementation provider/limits before upload work. |
| 16 | Pantry quantities and units | Deferred to Phase 3 | The owner decisions did not select aggregate vs multiple lots or a unit/conversion policy. | Decide supported units, language, and pantry model before pantry API/schema approval. |
| 17 | Serving scale and quantity display | Phase 2 preservation complete; release/schema gate remains | Phase 2 preserved 47 recipes/744 rows; expert/nutrition validation is 0, corrections applied 0, and no content is approved for release. | Expert/nutrition review and separate owner authorization for serving/schema/import remain required before recipe implementation. |
| 18 | Recommendation behavior | Deferred to Phase 3 | Ranking, quantity sufficiency, exclusions, and filters were not selected. | Decide truthful match wording and ranking before recommendation implementation. |
| 19 | Cooking progress | Deferred to Phase 3 | Persistence across sessions/devices remains unspecified. | Decide whether progress is temporary or saved before cooking-flow implementation. |
| 20 | Favorites | Deferred to Phase 3 | No owner decision on MVP inclusion. | Include or exclude before schema/API feature freeze. |
| 21 | Category assignment/admin behavior | Owner decision recorded | P1-04/P1-05 resolve cardinality and admin scope; exact six category names and Jack/Polos mapping are confirmed. | Conceptual documents are aligned; reconcile source-to-category mapping in Phase 2. No schema/API contract is frozen. |
| 22 | Video source | Deferred to Phase 3 | Owned upload vs approved external links/providers remains open. | Decide allowed sources, ownership/licensing, and removal behavior before video implementation. |
| 23 | Video processing | Deferred to Phase 3 | Formats, limits, captions, autoplay, and delivery remain unspecified. | Set constraints after provider/usage review and before uploads/playback implementation. |
| 24 | Upload workflow | Deferred to Phase 3 | Direct/resumable vs bounded API upload was not selected. | Choose after file sizes/provider are known and before upload implementation. |
| 25 | Image rules and model use | Owner decision recorded | Customer uploads are temporary and separate/private; model training/use remains outside the approved scope absent separate approval. | Set formats, size, consent, access, and deletion period before uploads are implemented (Phase 3). |
| 26 | Customer privacy | Owner decision recorded | Account deletion/export must be defined before public release; detailed pantry/audit/notice/jurisdiction rules remain open. | Complete privacy/retention review before public release (Phase 3). |
| 27 | Quality targets | Baseline approved; verification/UAT pending | P3-14 records WCAG 2.2 AA, browser/device acceptance, and performance targets. | Owner completes UAT; engineering provides measurable accessibility/performance evidence before release. |
| 28 | Offline PWA | Deferred to Phase 3 | Offline content and sync behavior were not decided. | Decide public cache scope; default remains no private data caching/offline mutation unless approved. |
| 29 | Test/release ownership | Owner decision recorded | Owner is final accountable decision-maker for requirements, UAT, and releases; specialists provide evidence-based advice only. | Define incident response, deployment/rollback roles, and UAT process before release (Phase 3). |
| 30 | Milestone pushes | Owner decision recorded; protection limitation active | Direct commits/pushes to `main` are allowed; CI is active. The GitHub Free/private limitation prevents enforced force-push/branch-deletion rules under current settings. | No current repository write is authorized. Owner selects a plan upgrade or alternative if enforced protection remains required. |
| 31 | AI scope conflict | Confirmed | Mock/manual only; no training, live provider integration, or dataset creation without a separate approval. | Keep deferred. Any future AI milestone requires separate scope/privacy approval. |
| 32 | Recipe images | Deferred to Phase 3 | Owner separated approved public recipe media from private customer uploads but did not decide image count/metadata/upload lifecycle. | Decide recipe-image requirements and lifecycle before catalog media implementation. |
| 33 | Category administration/cardinality | Owner decision recorded | Duplicate question ID retained separately; same P1-04/P1-05 decisions as #21. | No additional category decision is outstanding; source mapping remains Phase 2, and API/schema shape remains proposed. |
| 34 | Guest recommendations | Deferred to Phase 3 | Guest vs sign-in access was not decided. | Decide before recommendation/auth API implementation. |
| 35 | Serving representation/source yields | Deferred to Phase 2 | Source yields, missing quantities, ranges, and portion factors need evidence review. | Complete Phase 2 source review; no age-based factors or invented yields. Final serving UX in Phase 3. |
| 36 | Recommendation truthfulness | Deferred to Phase 3 | Exact/partial ranking and quantity sufficiency rules remain open. | Define matching semantics and wording before recommendation release. |
| 37 | Media delivery provider | Deferred to Phase 3 | Hosting/media provider is deferred with hosting choice. | Select provider and public/signed playback rules before media implementation. |
| 38 | Video ownership | Deferred to Phase 3 | Owned files vs third-party URLs and approved hosts remain open. | Decide licensing/removal/availability rules before video publishing. |
| 39 | Recipe content images | Deferred to Phase 3 | Cover/instruction-step image scope remains unspecified. | Decide image placement and metadata before catalog media implementation. |
| 40 | Repository workflow | Owner decision recorded; protection limitation active | P3-13 allows direct pushes with CI; no PR/reviewer is required. Workflow is active; branch rules are not enforceable under current GitHub Free/private plan. | Owner selects plan upgrade/alternative if enforcement is required; no changes made here. |
| 41 | Supported local/CI environment | Runtime baseline approved; Docker deferred | P3-03 records Node 24, PHP 8.5, PostgreSQL 18 and framework/frontend version baseline. CI is active; Docker remains deferred. | Recheck provider compatibility before deployment; no Docker setup authorized. |
| 42 | Deployment architecture | Topology approved; cost/provisioning pending | P3-02 approves Pages, Render Singapore, R2 and Stream as planning choices. | Owner confirms budget and exact services/domains before provisioning. |
| 43 | Availability/recovery targets | Targets approved; provider validation pending | P3-15 sets RPO 24h/RTO 4h, daily encrypted/provider backups where available and monthly restore tests. | Verify provider capability/cost and pass restore tests before production release. |
| 44 | Image/upload privacy | Policy approved; implementation pending | P3-11 requires private customer uploads with 24-hour deletion, separate from public recipe media. | Owner approves consent/legal wording and operational deletion proof before launch. |
| 45 | Audit/privacy ownership | Owner decision recorded | Owner has final approval authority; specialists advise within their discipline. Data/audit retention and legal/privacy review remain open. | Define retention, responsible privacy reviewer, and incident duties before public release. |
| 46 | Acceptance owner | Owner decision recorded | Owner is final accountable decision-maker; technical and recipe-data reviewers provide specialist evidence, not automatic final approval. | Define browser/device/accessibility/UAT criteria before Phase 3 acceptance. |
| 47 | Workbook discrepancies | Phase 2 disposition recorded; release pending | Owner dispositions are recorded; 47 source identities are retained; no corrections/imports occurred; expert/nutrition review remains 0. | Commission qualified reviewers and authorize any corrections/import as separate future work. |

### Crosswalk status summary

> **Historical classification snapshot:** The item counts and statuses below predate the 2026-12-09 P2/P3 decision records. They are retained for audit history only; use the current-status paragraphs above and the decision registers/final report for current dispositions.

**P3 consolidated status:** P3-01 and P3-02 were approved earlier. P3-03 through P3-15 were approved on 2026-12-09. Exact DNS names, provider patch/cost/compatibility, email/MFA provider selection, credential verification and final implementation configuration remain implementation details, not reopenings of approved technical policy.

- **Confirmed:** #31.
- **Owner decision recorded:** #5–8, #11–12, #15, #21, #25–26, #29, #33, #41, #44–46 (16 items; provisional choices and deferred implementation details are stated in their evidence/action cells).
- **Deferred to Phase 2:** #2–3, #17, #35, #47.
- **Deferred to Phase 3:** #1, #9–10, #13–14, #16, #18–20, #22–24, #27–28, #30, #32, #34, #36–40, #42–43.
- **Superseded:** #4.

## Additional owner decision outside the original 47 questions

**Decision Sheet item 11 / DATA-11 — owner decision recorded 2026-12-08:** the owner approved preserving exact original quantity wording, original units and source references; creating parsed numeric values only when evidence supports them; never inventing missing quantities, automatically selecting range endpoints, or performing unsupported unit conversions. Final database/API quantity schema design is deferred until Phase 2 review of the recipe data and outstanding quantity issues. This does not authorize schema approval, imports, transformations, or application development. It is distinct from decision-register P1-11 (media handling).
