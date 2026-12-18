# RasaLanka 2.0 — Technology and Dependency Assessment

**Version evidence date:** 2026-12-09; mobile direction added 2026-12-14
**Decision status:** P3-01/P3-03 approved the technical baseline on 2026-12-09. P4-06 adds the Flutter customer app as a frontend direction; no Flutter version, package, or toolchain is approved or installed. Exact patch releases remain compatibility inputs and must be rechecked before the next implementation milestone and deployment. Do not change packages without separate authorization.

| Area | Approved baseline / observed local state |
|---|---|
| Customer/admin frontends | React 19 + TypeScript customer web app and admin web app; one shared Laravel API |
| Customer mobile frontend | Flutter/Dart for Android and iOS, **proposed under P4-06**; no SDK, project, or dependency exists |
| Customer lockfile | React 19.3.1, React Router DOM 7.18.6, Vite 8.3.8, Tailwind 4.3.5, TypeScript 6.0.3 |
| Runtime | Node 24.23.0/npm 11.21.3 |
| API | Laravel 13.45.0, PHP 8.5.13, Composer 2.11.3, Sanctum 4.5.0 |
| Database | PostgreSQL 18.7 local target; PostgreSQL 19.0 is also installed but not selected |
| Hosting planning topology | Vercel (Hobby) for the React web clients, SnapDeploy Free (Option B, manual wake-up), Supabase Free PostgreSQL, Supabase Storage (S3-compatible; R2 earlier alternative) |

These are observed versions for the current worktree, not a lock of future deployment images. Keep the existing manifests/lockfiles unchanged unless an approved compatibility check requires a later change. The package-version recommendation tables below are research notes, not an instruction to install newer tags; where they conflict with the approved/current state above, this table and the manifests/lockfiles govern.

## Compatibility conclusions

- React 19 is compatible in principle with a Vite/TypeScript SPA. React 19.3.1 is the observed npm stable tag.
- Vite 7 is not the current stable major at this analysis date. Vite 8.4.1 and `@vitejs/plugin-react` 6.3.1 require Node `^20.19.0 || >=22.12.0`; current React Router 8.5.3 requires Node `>=22.22.0`. A Node 24 runtime satisfies these declared lower bounds, subject to CI/hosting verification.
- Tailwind CSS 4.3.5 and `@tailwindcss/vite` 4.3.5 are designed for Vite integration. The previous Tailwind 4 proposal is suitable; use its v4 plugin/CSS-first setup, not v3 configuration assumptions.
- Laravel 12 supports PHP 8.2–8.5, but its bug-fix support ended 2026-08-13 and security support ends 2027-02-24. Laravel 13 supports PHP 8.3–8.5 and has security fixes through 2028-03-17. For a new 2026 project, prefer Laravel 13 unless a specific blocker requires 12.
- PHP 8.3 satisfies Laravel 13's minimum but is security-only through 2027-12-31. PHP 8.5 is supported and listed by Laravel 13; recommend PHP 8.5 after validating all extensions/hosting.
- PostgreSQL 18.4 is compatible in principle with Laravel's documented PostgreSQL support, but is not the current 18 minor. PostgreSQL's official version table lists 18.7 (supported to 2030-11-14) and 19.0 (released 2026-11-19, supported to 2031-11-19). Recommend PostgreSQL 18 at the latest minor for provider maturity; consider 19 only after confirming host, driver, backup, monitoring, and Laravel support. Laravel docs list PostgreSQL 10+; that does not establish a provider-specific certification for every newer major.

## Phase 3 approved baseline

P3-01 was approved on 2026-12-09 for React 19, TypeScript, Vite 8, Tailwind CSS 4, Laravel 13, PHP 8.5, PostgreSQL 18, Node.js 24, Laravel Sanctum and separate customer/admin frontends sharing one Laravel API. P3-02 approved Cloudflare Pages, Render Singapore, R2 and Stream as the planning topology. P4-02 (2026-12-13) moved PostgreSQL to Supabase Free and **P4-05** replaced the Render API host with **SnapDeploy Free, Option B (manual wake-up)**, with Vercel for both React web clients and S3-compatible storage; **P4-06** adds the proposed Flutter customer app. The current object-storage target is Supabase Storage through its S3-compatible endpoint; R2 remains the earlier planning alternative. That free topology is for FYP demonstration/staging, not reliable production. `deploy/snapdeploy.env.example` is the non-secret runtime manifest and `docs/SNAPDEPLOY_DEPLOYMENT_GUIDE.md` is the procedure.

Exact patch releases, provider-specific support and CI/build images remain implementation inputs and must be rechecked. No package installation or change is authorized by P3-01/P3-02. PostgreSQL's official version table lists 18.7 (supported to 2030-11-14) and 19.0 (released 2026-11-19, supported to 2031-11-19). Recommend PostgreSQL 18 at the latest minor for provider maturity; consider 19 only after confirming host, driver, backup, monitoring, and Laravel support. Laravel docs list PostgreSQL 10+; that does not establish a provider-specific certification for every newer major.

## Recommended frontend packages

The customer frontend package manifest and lockfile now exist at `../../apps/customer/`. The table below records package recommendations; use the app manifest/lockfile as evidence for the current customer dependencies. **Necessity:** Core = recommended baseline; Conditional = add only when the described need is confirmed; Avoid = not justified for MVP.

| Package / current stable tag | Purpose | Necessity and compatibility assessment |
|---|---|---|
| `react` 19.3.1 + `react-dom` 19.3.1 | UI/runtime | Core. Keep versions aligned; React 19.x aligns with the previous proposal. |
| `typescript` 7.0.2 | Static typing | Core if selected frontend remains TypeScript. This is a current major; validate Vite/plugin/editor/lint compatibility before adopting, and do not assume source authored for TS 5 runs unchanged. |
| `vite` 8.4.1 | Dev server/build | Core, recommended current major instead of the previous Vite 7. Node >=20.19 or >=22.12; choose supported Node 24 in CI/deployment after verification. If retaining Vite 7 is required, pin its latest compatible patch only after registry/engine checks. |
| `@vitejs/plugin-react` 6.3.1 | React integration | Core for Vite + React; its Node engine matches Vite 8's listed range and its Vite peer range is `^8.0.0`. |
| `tailwindcss` 4.3.5 + `@tailwindcss/vite` 4.3.5 | Utility-first styling and Vite integration | Core only if retaining the stated Tailwind choice. Use the official v4 Vite plugin; its peer range includes Vite 8. |
| `react-router` 8.5.3 | Client-side routing | Core for the proposed two SPAs; current engine requires Node >=22.22 and React/React DOM >=19.2.7, satisfied by the observed React 19.3.1 tags. Confirm selected APIs and deployment history fallback behavior. |
| `axios` 1.22.0 | HTTP client, interceptors, upload progress | Conditional. A shared client with CSRF/error handling and observable upload progress is useful; native `fetch` avoids a dependency for ordinary JSON requests. Use Axios only if its interceptors/progress features are actually used. |
| `@tanstack/react-query` 5.108.6 | Server-state caching, retries, invalidation | Recommended for catalog/search, pantry, and admin data; its current peer range supports React 18/19. Avoid mirroring server data in a second global store. |
| `react-hook-form` 7.93.0 + `zod` 4.6.7 | Form state and client validation schema | Recommended for multi-field profile/admin forms; current React Hook Form peer range supports React 19. Client validation improves UX; Laravel remains authoritative. |
| `lucide-react` 1.88.0 | Icons | Core if Lucide is the agreed icon set; use accessible labels and avoid icons as the only names for actions. |
| `vite-plugin-pwa` 2.0.0 | Service worker, web manifest/build integration | Conditional/core for the committed PWA deliverable; its current Vite peer range includes Vite 8 and Node engine is >=20.19. Configure caching narrowly; do not precache private API data. |
| `vitest` 5.1.2 | Unit/component test runner | Core for Vite-aligned frontend unit/component tests; current engines require Node 22.12+, 24, or 26. |
| `@testing-library/react` 16.3.3; `@testing-library/user-event` 14.6.14 | User-oriented component tests | Recommended, one-time test dependencies; use realistic UI interactions instead of testing implementation details. |
| `@playwright/test` 1.65.2 | Browser end-to-end tests | Core for critical journeys across customer/admin, mobile viewport, auth, and video playback. Current package requires Node >=20. |
| `eslint` 10.16.0; `typescript-eslint` 8.75.0; `eslint-plugin-react-hooks` 7.1.1 | Lint and React/TS correctness | Core quality checks. ESLint requires supported Node (listed engines include 20.19, 22.13, or 24+); verify plugin compatibility with selected ESLint major. |
| `prettier` 3.10.2 | Formatting | Recommended; use one formatter and avoid conflicting format rules. |
| Redux/Zustand or another global state library | Client state | Avoid initially. React state plus a server-state query cache covers known requirements; add only for demonstrated complex cross-screen client state. |
| Toast/UI component library | Notifications/components | Avoid a dependency by default; provide accessible shared UI components. Add a library only after design-system choice. |

## Proposed Flutter mobile toolchain (not installed)

P4-06 selects Flutter/Dart for the customer mobile app. This is a direction, not a dependency decision. No Flutter SDK, Dart SDK, Android SDK, Xcode, package, or lockfile has been installed or verified.

| Area | Planning position |
|---|---|
| Framework | Flutter stable channel with its bundled Dart SDK. Pin the exact Flutter/Dart version at M0, not in this document. |
| Targets | Android and iOS. Minimum OS versions, device matrix, and tablet support remain M0 decisions. |
| API client | Hand-written typed client or generated client from the reviewed OpenAPI contract. It must send `Authorization: Bearer <token>`, use the `/api/v1` envelopes, and handle 401/403/422/429/503 consistently. |
| Secure storage | Android Keystore / iOS Keychain-backed plugin or platform API. No tokens in `SharedPreferences`, plain files, logs, analytics, or source. |
| Camera/gallery | Native permission handling and image capture/selection for the existing upload contract. |
| Media | Video playback for published recipe media, with mobile lifecycle/error handling. Exact player/HLS support depends on the approved media format. |
| Routing/state | Not selected. Decide at M0/M1; avoid adding a global state framework before a demonstrated need. |
| Testing | `flutter test`, `flutter analyze`, widget/integration tests, and a real-device acceptance matrix. Cross-platform journeys should also be checked on React web. |
| Distribution | Google Play/App Store or approved enterprise/internal channels, with signing, staged rollout, and crash reporting. Vercel does not host mobile builds. |
| CI | Add Flutter analyze/test/build jobs only when mobile implementation is authorized; do not modify the current CI before then. |

Flutter/Dart packages are independent of npm and Composer. Do not add them to an npm workspace, and do not infer a package choice from the React stack. Recheck current Flutter/Dart, Android Gradle, Xcode, and store requirements at M0.

## Recommended Laravel/backend packages

Composer Packagist stable tags observed 2026-12-07:

| Package / current stable tag | Purpose | Necessity and compatibility assessment |
|---|---|---|
| `laravel/framework` 13.45.0 | API framework, validation, ORM, filesystem, auth primitives, rate limits, logging | Core. Current tag requires PHP `^8.3`; framework release policy supports PHP 8.3–8.5. |
| `laravel/sanctum` 4.5.0 | First-party SPA cookie/session auth; optional API tokens | Core for browser SPA auth. Version accepts `illuminate/support` `^12.0|^13.0` and PHP `^8.2`, so compatible with proposed Laravel 13. Do not use personal access tokens for the first-party SPA when Sanctum's SPA flow is appropriate. |
| `spatie/laravel-permission` 8.6.0 | Role/permission tables, checks, middleware integration | Recommended if role/permission management needs a maintained package; its current tag requires PHP `^8.3`. Verify Laravel 13 compatibility via package constraints/CI and configure policies/least privilege. Laravel policies still enforce resource rules. Alternative: small custom RBAC only if roles are truly fixed/simple and package overhead is rejected. |
| `laravel/pint` 1.32.3 | PHP formatting | Recommended development tool; requires PHP `^8.3.0`. |
| `phpunit/phpunit` 13.5.1 | PHP tests | Current stable requires PHP >=8.4.1; compatible with proposed PHP 8.5, but Laravel's selected test harness and plugin integration must be checked. Keep as dev-only. |
| Laravel built-ins (no extra package) | Eloquent ORM, request validation, policies/gates, filesystem, logging, rate limiting, database migrations, queues | Core; prefer these over redundant packages. |
| API documentation generator | OpenAPI/API docs generation | Conditional. The API contract is required; choose a maintained Laravel-compatible OpenAPI generator at implementation after checking Laravel 13/PHP 8.5 compatibility. Do not add two generators. |
| Media transcode/scan package | Video transcoding or malware scanning | Conditional on selected hosting/media requirements; not implied by upload/playback. Prefer provider-managed processing where appropriate and retain a storage abstraction. |

Laravel 13/PHP 8.5 is the owner's provisional baseline. Recheck official support, package compatibility, and target-host support before implementation/deployment. Laravel 12 remains a technically viable alternative but is not the selected provisional baseline.

## Database and operations dependencies

| Area | Recommendation | Necessity |
|---|---|---|
| Driver | Laravel PDO PostgreSQL driver (`pdo_pgsql`) | Core runtime extension. Verify installed PHP extensions in image/host. |
| PostgreSQL | PostgreSQL 18 latest minor (18.7 observed) | Core. PostgreSQL 19.0 is newly released at the analysis date; use only with explicit host/provider support and upgrade/restore testing. |
| Migrations/seeds | Laravel migrations and reviewed reference-data seeds | Core for reproducible schema. No migrations are created in this analysis. Never seed invented recipe content. |
| Backups | Provider-native physical/logical backups, encrypted and access-restricted; restore test | Core production operation; exact product/retention is a deployment decision. |
| Media storage | Supabase Storage through the S3-compatible/private object-storage adapter (R2 earlier alternative) | Core if uploads are production features; provider and public/private delivery split TBD. |
| Cache/queue | Laravel-compatible Redis or managed equivalents | Conditional. Add when needed for queues, rate-limit scale, or measured cache need. Do not require Redis merely for an MVP. |
| Containers/CI | Reproducible PHP/Node build images and CI checks; Flutter analyze/test/build when mobile is authorized | Core deployment quality. Pin supported runtime majors and lockfiles; hosting/CI vendor TBD. |

## Versioning and implementation policy

1. These values are research snapshots, not a promise that a package remains latest at implementation.
2. Before scaffolding, re-check official release/support pages and package registries, peer dependencies, Node/PHP engines, Laravel compatibility, and target host.
3. Choose stable supported majors; use lockfiles and reproducible CI builds. Avoid `latest` in deploy commands.
4. Run dependency vulnerability audits and update patch releases routinely; review major upgrades separately.
5. Confirm all exact versions and the final stack with the owner before installing anything.

## Official compatibility/version sources

- [Laravel 12 release/support policy](https://laravel.com/docs/12.x/releases)
- [Laravel 13 release/support policy and PHP requirement](https://laravel.com/docs/13.x/releases)
- [Laravel 12 database support](https://laravel.com/docs/12.x/database#introduction)
- [Laravel Sanctum documentation](https://laravel.com/docs/12.x/sanctum)
- [PHP supported versions](https://www.php.net/supported-versions.php)
- [PostgreSQL versioning and supported minors](https://www.postgresql.org/support/versioning/)
- [Vite guide and Node requirements](https://vite.dev/guide/)
- [Tailwind CSS Vite integration](https://tailwindcss.com/docs/installation/using-vite)
- [React 19.2 release information](https://react.dev/blog/2025/10/01/react-19-2)
- [MDN Progressive Web Apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
- [Flutter documentation](https://docs.flutter.dev/)
- [Dart documentation](https://dart.dev/guides)
- [Android Keystore](https://developer.android.com/privacy-and-security/keystore)
- [Apple Keychain](https://developer.apple.com/documentation/security/keychain_services)
- [npm package registry](https://registry.npmjs.org/)
- [Packagist package metadata](https://repo.packagist.org/)

## Review findings — recommended package-list corrections (unapproved)

### Compatibility and version cautions

- The Laravel 13 support table currently specifies PHP 8.3–8.5. PHP 8.6 is newly released and PHP itself supports it, but it is outside Laravel 13's documented range at this review date. PHP 8.5 is the highest currently documented intersection; confirm the target host and every package before pinning.
- Laravel 13.45.0, Sanctum 4.5.0, and Spatie Permission 8.6.0 are compatible by the package constraints checked: Sanctum accepts Illuminate 12/13; Spatie requires PHP `^8.3` and Illuminate auth/container/contracts/database `^12.0|^13.0`.
- React Router 8.5.3's observed package metadata requires React/React DOM `>=19.2.7` and Node `>=22.22.0`; React 19.3.1 and Node 24 meet those ranges. Verify published tags again at implementation.
- PostgreSQL 18.7 is the current supported 18 minor in the official version table. Prefer the latest 18 patch release at deployment. PostgreSQL 19.0 is supported upstream but newly released; do not select it until the chosen managed host, Laravel driver, extensions, backup/restore and monitoring are verified.
- Exact “latest” package tags are snapshots. They are not lockfile pins or proof that transitive dependency combinations have passed this project’s CI. Build a small compatibility matrix at approval time and lock it.

### Missing development dependencies

The previous table omits packages needed by a TypeScript React app and one Testing Library peer:

| Package | Recommendation | Why |
|---|---|---|
| `@types/react` + `@types/react-dom` (React 19 declarations) | Add as frontend development dependencies when selecting React + TypeScript. | React type declarations are used by TypeScript/editor/type-check tooling; align the major with React 19. |
| `@testing-library/dom` (current compatible v10 line) | Add as a frontend development dependency if using `@testing-library/react`. | The current React Testing Library package declares it as a peer; make the dependency explicit and lock a compatible version. |
| `@types/node` | Conditional frontend development dependency. | Needed only if Vite config/scripts access Node APIs/types; align with the chosen Node runtime. |
| S3-compatible Flysystem adapter (`league/flysystem-aws-s3-v3`, compatible stable major) | Conditional backend dependency for the selected S3-compatible storage (current target: Supabase Storage; R2 is an earlier alternative). | Laravel filesystem needs the adapter for an S3-compatible object store; do not install if the chosen provider has a first-party filesystem integration or is not selected. |

### Simpler recommended dependency posture

- Keep React/React DOM, TypeScript, Vite/plugin, Tailwind v4/Vite plugin, React Router, Lucide, PWA integration, and the agreed test/lint toolchain.
- Prefer native `fetch` plus a small typed wrapper initially; Axios is optional for interceptors/upload progress. Do not include both clients.
- Use React Hook Form + Zod only if multi-field forms benefit from them; browser validation is UX only. Laravel remains the authoritative validation layer.
- TanStack Query is a useful server-state cache for catalogue/pantry/admin requests. Do not add Redux/Zustand just to mirror API response state.
- Use native `<video>` playback or the selected provider’s embed/player. Add `hls.js`/Video.js only if the selected delivery format is unsupported by target browsers and tests justify it.
- No media-processing, AI, queue/cache, or OpenAPI generator is a universal MVP dependency. Choose a provider-supported media SDK or OpenAPI generator only after host/contract decisions; Laravel HTTP client and filesystem APIs may be sufficient.
- If all frontend forms share schemas with another language, do not claim Zod replaces Laravel validation; each boundary must validate locally/server-side.

### Official/source version references

- [React Router installation package](https://reactrouter.com/start/declarative/installation)
- [Sanctum 13 documentation](https://laravel.com/docs/13.x/sanctum)
- [Spatie Laravel Permission package metadata](https://repo.packagist.org/p2/spatie/laravel-permission.json)
- [React Testing Library package metadata](https://registry.npmjs.org/@testing-library/react)
- [Cloudflare Stream pricing](https://developers.cloudflare.com/stream/pricing/)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
