# RasaLanka 2.0 — Open Questions and Decisions

These are not implementation blockers for preparing the analysis documents, but they must be resolved before the affected implementation milestone. Recommendations are labeled; the owner makes final decisions.

## Repository and source data

1. **Repository setup:** The linked GitHub repository is empty and `D:\Rasa_Lanka` is not a Git repository. Should work proceed by cloning/initializing a repository after you approve, and which default branch and branch-protection rules should be used?
2. **Workbook source of truth and authorization:** Ten workbooks (eight category-specific, two consolidated) are now available and audited. Which set is authoritative, are all files final and authorized for publication, and may the consolidated workbooks be used only after reconciliation?
3. **Workbook mapping:** The category workbooks contain 20 unique recipe IDs; the master contains 59. Only 14 IDs overlap and 11 shared IDs have different titles; six category IDs are absent from the master. Approve a row-level mapping and source identity rule before import.
4. **Fish — resolved taxonomy decision (2026-12-08):** Fish is an approved distinct customer-facing category, alongside Rice. Do not merge it into another category. The master excludes Fish, so recipe-source mapping and publication validation remain open.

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
21. **Category rules:** The owner approved eight categories: Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, Fish; Dhal maps to Parippu. Can a recipe have multiple categories? May admins create/delete/rename categories, or only edit metadata/order?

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

Resolve questions 1–3, 5–10, 11–12, 16–18, 22–25, 33, and 47 before implementation begins. The category list and Fish inclusion have been approved; other product decisions remain open.

## Additional questions identified in document review

31. **AI scope conflict:** Does “separate recognition service, integrated at the final stage” supersede the earlier instruction to defer AI integration? Recommendation: keep the current deliverable mock/manual only; if desired, approve a separate future integration milestone, with no training/pipeline unless separately approved.
32. **Recipe images:** Are recipe cover images and admin upload/replace/delete required in addition to customer ingredient-image capture? If yes, one cover or multiple gallery images, alt text, allowed formats/limits, and public/private delivery?
33. **Category administration/cardinality:** Taxonomy is resolved: Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, Fish; Dhal maps to Parippu and Fish remains distinct. Confirm whether admins may add/delete/rename categories or only change metadata/order, and whether a recipe can belong to multiple categories.
34. **Guest recommendations:** Can a visitor manually enter ingredients and get recommendations without an account, or must pantry/recommendations require sign-in?
35. **Serving representation:** The audit found free-text/range quantities, nonnumeric per-person values, six estimated yields, and nine interpreted yields in the master. Which source yields and quantities may be approved for scaling, and what rounding/fraction policy should apply? Provisional age-based portion factors must not be used without separate validation.
36. **Recommendation truthfulness:** Should matching only indicate ingredient presence, or compare pantry quantities when compatible unit conversions exist? What threshold/ranking determines the order?
37. **Media delivery:** Approve Cloudflare R2 for recipe images and Cloudflare Stream for videos, or choose another provider? Are public recipe videos allowed to use short-lived signed URLs?
38. **Video ownership:** Must admins upload owned video files, or may they attach third-party hosted URLs? Which hosts are permitted, and how are removal/licensing/availability handled?
39. **Recipe content images:** Are video thumbnails the only video image metadata, or can recipes and instruction steps also have images?
40. **Repository workflow:** Approve one monorepo with protected `main`, short-lived feature branches, PR/CI checks, and Conventional Commit-style messages? Which reviewers can approve work?
41. **Supported local/CI environment:** Approve Node 24, PHP 8.5, PostgreSQL 18 latest minor and Docker/devcontainer option? None of Node/npm/PHP/Composer/psql/Docker/Git are currently available on PATH.
42. **Deployment architecture:** Approve Cloudflare Pages + Render Singapore + R2 + Stream as the initial deployment recommendation, or prefer Laravel Cloud/AWS/another host? Confirm monthly budget, region/data-residency and whether paid compute/DB is acceptable.
43. **Availability/recovery targets:** What uptime expectation, maximum data loss (RPO), and recovery time (RTO) are appropriate for a university project and any production demo?
44. **Project images/uploads privacy:** How long may ingredient photos and abandoned uploads remain? Is user consent needed for camera upload even when no AI is called?
45. **Audit and privacy:** What retention is required for customer records/admin audit logs? Who is responsible for data protection/legal review and production incident response?
46. **Acceptance owner:** Who approves requirement traceability, workbook import mapping, browser/device matrix, accessibility target and final UAT?
47. **Workbook discrepancies:** Who will review the 11 shared-ID title differences, six category-only IDs, repeated recipe/ingredient pairs, source conflicts, paraphrased content, and expert-validation status? Is the consolidated master the starting point for this review, or should the category workbooks take precedence?
