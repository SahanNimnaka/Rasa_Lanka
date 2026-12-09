# RasaLanka 2.0 — Open Questions and Decisions

These are not implementation blockers for preparing the analysis documents, but they must be resolved before the affected implementation milestone. Recommendations are labeled; the owner makes final decisions.

## Repository and source data

1. **Repository governance:** The local worktree and public GitHub repository exist; local and remote `main` point to `0d035151b8801c86a6f255c3395b15823f547614`. GitHub reports `main` unprotected with no required checks. Which future branch/PR/CI protection rules and reviewer policy should be adopted? No repo setup or push is needed for this question.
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
40. **Repository workflow:** Approve one monorepo with `main` as the primary branch and a practical solo-developer workflow. **Owner decision recorded 2026-12-09 (P1-14/P3-13):** private single-developer project; direct commits and pushes to `main` are allowed; pull requests are not required; mandatory reviewer approval is not required; automated CI checks must run on pushes to `main`; force pushes must be blocked; branch deletion must be blocked. GitHub settings/CI not changed by this record; development authorization remains separate.
41. **Supported local/CI environment:** Local tools observed on 2026-12-08: Node 24.23.0/npm 11.21.3; PHP 8.5.13/Composer 2.11.3; Laravel 13.45.0; PostgreSQL 18.7 and 19.0 service installations. Which runtime versions should CI/deployment support, and is Docker/devcontainer support required? PostgreSQL 18.7 service binary is configured at the API example's port 5433; SQL/database-role confirmation remains an integration gate.
42. **Deployment architecture:** Approve Cloudflare Pages + Render Singapore + R2 + Stream as the initial deployment recommendation, or prefer Laravel Cloud/AWS/another host? Confirm monthly budget, region/data-residency and whether paid compute/DB is acceptable.
43. **Availability/recovery targets:** What uptime expectation, maximum data loss (RPO), and recovery time (RTO) are appropriate for a university project and any production demo?
44. **Project images/uploads privacy:** How long may ingredient photos and abandoned uploads remain? Is user consent needed for camera upload even when no AI is called?
45. **Audit and privacy:** What retention is required for customer records/admin audit logs? Who is responsible for data protection/legal review and production incident response?
46. **Acceptance owner:** Who approves requirement traceability, workbook import mapping, browser/device matrix, accessibility target and final UAT?
47. **Workbook discrepancies:** Who will review the 11 shared-ID title differences, six category-only IDs, repeated recipe/ingredient pairs, source conflicts, paraphrased content, and expert-validation status? Is the consolidated master the starting point for this review, or should the category workbooks take precedence?

## 47-item status crosswalk

**Status key:** Each question has one primary status. `Owner decision recorded` can have a provisional choice or later implementation details in the evidence/action columns; it does not mean those details are approved. Items explicitly assigned to a later phase use the corresponding deferred status. DATA-11 is an additional decision outside these 47 original questions; its preservation principles are owner-approved and final schema design is deferred to Phase 2.

The numbered questions above are retained. This crosswalk adds current status and action; it does not delete or silently replace their original scope. “Owner decision recorded” may still have implementation details due later. Provisional choices require compatibility review. Deferred items remain open until their stated gate.

| # | Topic (question above) | Current status | Evidence / recorded direction | Remaining action and phase gate |
|---:|---|---|---|---|
| 1 | Repository governance | Owner decision recorded (2026-12-09) | P1-14/P3-13: private single-developer project; direct commits/pushes to `main` allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. | Do not change GitHub settings now; configure/verify only after separate implementation authorization. |
| 2 | Workbook source and publication authority | Deferred to Phase 2 | The current v3 workbook is a read-only candidate, not production-approved; source authorization is unresolved. | Complete source/evidence review and approve authoritative dataset before import. |
| 3 | Workbook identity mapping | Deferred to Phase 2 | Earlier workbook audit found title and ID conflicts; current source mappings are not approved. | Review every affected ID/source and record disposition before import. |
| 4 | Earlier Rice/Fish category direction | Superseded | Owner confirmed exactly six categories; no Rice/Fish category without a new requirement. | None unless a concrete new requirement is raised; preserve Jack/Polos identity under Jackfruit. |
| 5 | Laravel/PHP baseline | Owner decision recorded | Owner accepted Laravel 13/PHP 8.5 provisionally. | Recheck compatibility before implementation and deployment. |
| 6 | Frontend major/runtime baseline | Owner decision recorded | Owner accepted React 19/Vite 8 and Node 24 provisionally; current React Router DOM version is an installed fact, not a separately pinned owner choice. | Recheck compatibility and choose exact versions before implementation/deployment. |
| 7 | PostgreSQL major | Owner decision recorded | Owner accepted PostgreSQL 18, with 18.7 observed locally, provisionally. | Recheck supported minor/host compatibility before deployment; SQL/DB-role verification before app integration. |
| 8 | Frontend topology | Owner decision recorded | Maintain separate customer and admin frontend applications using one shared Laravel API. | Reflect as target architecture; do not begin implementation without separate authorization. |
| 9 | Production domains/auth topology | Deferred to Phase 3 | Owner deferred exact production domains until hosting is selected. | Select customer/admin/API origins and cookie/CORS/CSRF arrangement before production auth setup. |
| 10 | Hosting | Deferred to Phase 3 | Owner deferred provider, region, and budget until requirements and expected use are assessed. | Compare options and approve before creating hosting services or deploying. |
| 11 | Customer account lifecycle | Owner decision recorded | Email verification and password reset are required. | Define suspension, deletion, and data-export behavior before public release; choose delivery provider before integration (Phase 3). |
| 12 | Admin security | Owner decision recorded | Use a small set of named least-privilege roles; require MFA for every admin account. | Define exact roles/actions and finalize session expiry, recovery, and revocation before implementation (Phase 3 gate). |
| 13 | Customer management actions | Deferred to Phase 3 | Suspension, deletion, and export behavior must be defined before public release. | Set allowed actions, audit requirements, and retention before customer-management implementation/release. |
| 14 | Dashboard metrics | Deferred to Phase 3 | No metric list/definitions were included in the 16 owner decisions. | Agree metrics and time windows before dashboard implementation. |
| 15 | Recognition mock and image persistence | Owner decision recorded | Existing project gate keeps recognition mock/manual and prohibits model training/provider use without separate approval. Owner says customer uploads are temporary and separate from public recipe media. | Define whether upload is needed in the mock flow and exact expiry/access before upload implementation (Phase 3). |
| 16 | Pantry quantities and units | Deferred to Phase 3 | The owner decisions did not select aggregate vs multiple lots or a unit/conversion policy. | Decide supported units, language, and pantry model before pantry API/schema approval. |
| 17 | Serving scale and quantity display | Deferred to Phase 2 | The row-level quantity/yield evidence and range handling remain under review; no conversions or portion factors are approved. | Finish source/quantity review in Phase 2, then set display/rounding/scaling behavior before Phase 3 implementation. |
| 18 | Recommendation behavior | Deferred to Phase 3 | Ranking, quantity sufficiency, exclusions, and filters were not selected. | Decide truthful match wording and ranking before recommendation implementation. |
| 19 | Cooking progress | Deferred to Phase 3 | Persistence across sessions/devices remains unspecified. | Decide whether progress is temporary or saved before cooking-flow implementation. |
| 20 | Favorites | Deferred to Phase 3 | No owner decision on MVP inclusion. | Include or exclude before schema/API feature freeze. |
| 21 | Category assignment/admin behavior | Owner decision recorded | P1-04/P1-05 resolve cardinality and admin scope; exact six category names and Jack/Polos mapping are confirmed. | Conceptual documents are aligned; reconcile source-to-category mapping in Phase 2. No schema/API contract is frozen. |
| 22 | Video source | Deferred to Phase 3 | Owned upload vs approved external links/providers remains open. | Decide allowed sources, ownership/licensing, and removal behavior before video implementation. |
| 23 | Video processing | Deferred to Phase 3 | Formats, limits, captions, autoplay, and delivery remain unspecified. | Set constraints after provider/usage review and before uploads/playback implementation. |
| 24 | Upload workflow | Deferred to Phase 3 | Direct/resumable vs bounded API upload was not selected. | Choose after file sizes/provider are known and before upload implementation. |
| 25 | Image rules and model use | Owner decision recorded | Customer uploads are temporary and separate/private; model training/use remains outside the approved scope absent separate approval. | Set formats, size, consent, access, and deletion period before uploads are implemented (Phase 3). |
| 26 | Customer privacy | Owner decision recorded | Account deletion/export must be defined before public release; detailed pantry/audit/notice/jurisdiction rules remain open. | Complete privacy/retention review before public release (Phase 3). |
| 27 | Quality targets | Deferred to Phase 3 | Browser/device, accessibility, performance, concurrency, availability, and numeric recovery targets remain open. | Set measurable acceptance targets before release planning and UAT. |
| 28 | Offline PWA | Deferred to Phase 3 | Offline content and sync behavior were not decided. | Decide public cache scope; default remains no private data caching/offline mutation unless approved. |
| 29 | Test/release ownership | Owner decision recorded | Owner is final accountable decision-maker for requirements, UAT, and releases; specialists provide evidence-based advice only. | Define incident response, deployment/rollback roles, and UAT process before release (Phase 3). |
| 30 | Milestone pushes | Owner decision recorded (2026-12-09) | P1-14/P3-13: direct commits/pushes to `main` allowed for the private single-developer project; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked; no PR/reviewer requirement. | Follow the recorded workflow only after separate implementation authorization; no current repository write is authorized. |
| 31 | AI scope conflict | Confirmed | Mock/manual only; no training, live provider integration, or dataset creation without a separate approval. | Keep deferred. Any future AI milestone requires separate scope/privacy approval. |
| 32 | Recipe images | Deferred to Phase 3 | Owner separated approved public recipe media from private customer uploads but did not decide image count/metadata/upload lifecycle. | Decide recipe-image requirements and lifecycle before catalog media implementation. |
| 33 | Category administration/cardinality | Owner decision recorded | Duplicate question ID retained separately; same P1-04/P1-05 decisions as #21. | No additional category decision is outstanding; source mapping remains Phase 2, and API/schema shape remains proposed. |
| 34 | Guest recommendations | Deferred to Phase 3 | Guest vs sign-in access was not decided. | Decide before recommendation/auth API implementation. |
| 35 | Serving representation/source yields | Deferred to Phase 2 | Source yields, missing quantities, ranges, and portion factors need evidence review. | Complete Phase 2 source review; no age-based factors or invented yields. Final serving UX in Phase 3. |
| 36 | Recommendation truthfulness | Deferred to Phase 3 | Exact/partial ranking and quantity sufficiency rules remain open. | Define matching semantics and wording before recommendation release. |
| 37 | Media delivery provider | Deferred to Phase 3 | Hosting/media provider is deferred with hosting choice. | Select provider and public/signed playback rules before media implementation. |
| 38 | Video ownership | Deferred to Phase 3 | Owned files vs third-party URLs and approved hosts remain open. | Decide licensing/removal/availability rules before video publishing. |
| 39 | Recipe content images | Deferred to Phase 3 | Cover/instruction-step image scope remains unspecified. | Decide image placement and metadata before catalog media implementation. |
| 40 | Repository workflow | Owner decision recorded (2026-12-09) | P1-14/P3-13: direct commits/pushes to `main` allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. | Configure/verify GitHub settings and CI only after separate implementation authorization. |
| 41 | Supported local/CI environment | Owner decision recorded | Node 24, PHP 8.5, PostgreSQL 18 are provisional targets; Docker/exact CI deferred. | Recheck versions before implementation/deployment; choose Docker/CI in Phase 3. |
| 42 | Deployment architecture | Deferred to Phase 3 | Provider, region, and budget deferred. | Assess requirements/usage, then compare and approve before provisioning. |
| 43 | Availability/recovery targets | Deferred to Phase 3 | Numeric RPO/RTO deferred until hosting/production needs are known; restore test required before release. | Set targets after hosting decision and pass restore test before release. |
| 44 | Image/upload privacy | Owner decision recorded | Customer uploads are temporary and private, separate from public recipe media. | Define consent, exact expiry/deletion, and abandoned-upload handling before upload implementation. |
| 45 | Audit/privacy ownership | Owner decision recorded | Owner has final approval authority; specialists advise within their discipline. Data/audit retention and legal/privacy review remain open. | Define retention, responsible privacy reviewer, and incident duties before public release. |
| 46 | Acceptance owner | Owner decision recorded | Owner is final accountable decision-maker; technical and recipe-data reviewers provide specialist evidence, not automatic final approval. | Define browser/device/accessibility/UAT criteria before Phase 3 acceptance. |
| 47 | Workbook discrepancies | Deferred to Phase 2 | Source identity, title mismatches, repeated rows, and expert validation remain data-review matters; v3 is only the current candidate. | Reconcile evidence and approve mappings before import or production source designation. |

### Crosswalk status summary

**P3 consolidated status:** P3-01 and P3-02 were approved earlier. P3-03 through P3-15 were approved on 2026-12-09. Exact DNS names, provider patch/cost/compatibility, email/MFA provider selection, credential verification and final implementation configuration remain implementation details, not reopenings of approved technical policy.

- **Confirmed:** #31.
- **Owner decision recorded:** #5–8, #11–12, #15, #21, #25–26, #29, #33, #41, #44–46 (16 items; provisional choices and deferred implementation details are stated in their evidence/action cells).
- **Deferred to Phase 2:** #2–3, #17, #35, #47.
- **Deferred to Phase 3:** #1, #9–10, #13–14, #16, #18–20, #22–24, #27–28, #30, #32, #34, #36–40, #42–43.
- **Superseded:** #4.

## Additional owner decision outside the original 47 questions

**Decision Sheet item 11 / DATA-11 — owner decision recorded 2026-12-08:** the owner approved preserving exact original quantity wording, original units and source references; creating parsed numeric values only when evidence supports them; never inventing missing quantities, automatically selecting range endpoints, or performing unsupported unit conversions. Final database/API quantity schema design is deferred until Phase 2 review of the recipe data and outstanding quantity issues. This does not authorize schema approval, imports, transformations, or application development. It is distinct from decision-register P1-11 (media handling).
