# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Linked the interactive 3D Android walkthrough demo (`https://demo.companion.trmnl.us/`) from the homepage hero, site navigation/footer, and `/docs` Android setup section.

## [0.10.0] - 2026-12-27

### Added
- Published a dedicated Android privacy policy page with instructions for deleting synced data (#73).
- Added a Terms of Service page for the Android app and hosted gateway (#74).
- Added concurrency, remote JWKS, in-flight revocation, and retention boundary test coverage (#76, #77).

### Changed
- Replaced manual number inputs for Daily Step Goal, Sleep Goal, and Screen Budget with touch-friendly sliders, active track fills, whole-hour labels (`10,000 steps`, `8h`, `3h`), and live readouts (#79, #80).
- Show human-readable relative last-sync times (`just now`, `2 min ago`, `3 hr 23 min ago`) with local-timezone tooltips and live 1-minute updates on the portal Paired Devices card (#78).
- Regenerated the README adaptive hero banners (#72).

### Fixed
- Replaced cramped bottom-right paths in `ICONS.qr` with clean Lucide-style QR finder squares and modules (#75).

## [0.9.1] - 2026-12-26

### Added
- Added Codecov LCOV coverage reporting (`codecov/codecov-action@v7.2.0`) in CI and CI, CodeQL, and Codecov status badges to `README.md` (#67, #68).

### Changed
- Swapped the pairing code Copy button label in place (`Copy` -> `Copied` / `Failed`) and matched its height to the code plate for zero layout shift (#69).
- Documented JSX web files and browser script behavior in docs and JSX comments (#66).

### Fixed
- Moved `.visually-hidden` from `site.css` into shared `theme.css` so portal screen-reader status regions do not render visibly beside the Copy button (#70).

## [0.9.0] - 2026-12-26

### Added
- Added a Copy button with clipboard feedback next to the pairing code on the dedicated Android pairing page (#57).

### Changed
- Rendered portal settings, pairing, and session status pages with server-side Hono JSX and added Chromium browser regression coverage (`npm run test:portal-browser`) (#60, #63).
- Rendered the public homepage and setup guide with server-side Hono JSX and separated their routes (`src/routes/site.ts`) from the health endpoint (#59, #62).
- Served public site and portal styles as reusable static CSS assets under `public/assets/css/` (#58, #61).

### Security
- Removed `'unsafe-inline'` from `style-src` CSP on public and portal pages, restricting stylesheets to same-origin static assets (`style-src 'self'`) (#58, #61).

## [0.8.1] - 2026-12-25

### Changed
- Added a direct return link to TRMNL plugin settings (when an expired session cookie identifies the installation) and navigation links on the portal Session Expired screen (#55).
- Show new pairing codes on a dedicated page with a link back to portal settings (#53).
- Save portal display preferences automatically with distinct status badges and an inline retry button (#50, #51).
- Show the saved TRMNL installation timezone as read-only in the portal (#49).
- Refreshed README banner/title and Companion API & deployment guides (#47, #48, #52).

### Fixed
- Show configured retention and pairing lifetimes in user-facing copy across public pages, the portal, and e-paper onboarding (#54).

## [0.8.0] - 2026-12-25

### Added
- Added a homepage badge linking to the latest Android app release on GitHub (#40).
- Added an adaptive light/dark 4:1 hero banner to `README.md` (#45).

### Changed
- Redesigned the Health Only and Screen Time Only e-paper dashboards around goal cards, readable bars, and compact summaries, and updated the website previews to show both Combined Wellness styles (#42).
- Refreshed `/docs` Android setup screenshots with Pixel 11 Pro v0.3.0 light/dark captures, added theme-aware lightboxes, and linked to the latest Android app GitHub release (#41).
- Updated the homepage and setup guide social preview to show the combined dashboard in a white TRMNL device frame (#39).
- Simplified `README.md` by removing the redundant endpoints table (#43).

### Removed
- Removed completed pre-release security review and open-source readiness docs (`docs/ANDROID_SECURITY_REVIEW.*`, `docs/OPEN_SOURCE_READINESS.*`) (#44).

## [0.7.0] - 2026-12-25

### Changed
- Refreshed the public homepage and `/docs` setup guide with dark/light e-paper dashboard previews and lightboxes, section icon badges, pure-CSS animated FAQ accordions, open-source links, and a 4-column footer (#37).
- Added responsive social preview imagery (`og-dashboard.jpg`) and `/sitemap.xml` for the public site (#37).

## [0.6.0] - 2026-12-25

### Added
- Documented independent Worker deployments, upgrades and verification with a separate Wrangler template and contribution guides.
- Added optional `PUBLIC_ORIGIN` for instance page metadata and Android pairing links. Smoke checks now use the local self-hosted configuration when no explicit target is supplied.
- Adopted the Apache License 2.0 for the Worker source code.

### Changed
- Excluded TRMNL Frame renderings from the `trmnl-layout-audit` skill scope until the framework fully supports its large canvas, preserving existing Frame assessments unchanged.
- Documented issue-first contributions and collaborator-only pull requests in `CONTRIBUTING.md` and `.github/PULL_REQUEST_TEMPLATE.md` (#35).

### Security
- Limit the CI workflow to read-only repository contents, document vulnerability reporting and update the Android security review with local test results.
- Require an expiration on portal sign-in tokens and enforce secure session cookies in production.
- Set `Cache-Control: no-store` on markup responses and remove device hashes, sync source fields and display preferences from logs.

## [0.5.0] - 2026-12-25

### Added
- Selectable Combined dashboard styles (Daily Goals and Screen Time Breakdown) across portal settings, schemas, account storage, and e-paper view rendering (#18).
- Persistent layout audit workflow under `docs/layout-audit/` with JSON assessments, generated HTML report (`scripts/generate-layout-audit-report.py`), refreshed screenshot gallery, and re-audit results (#17, #19, #20, #22, #23).
- Tailored TRMNL marketplace submission guide (`docs/GOING_LIVE.md`) recording Plugin ID `1056` (`in_review`), final plugin name, and description.

### Changed
- Switched canonical production URL references across code, scripts, docs, and tests to `https://companion.trmnl.us`.
- Refined compact TRMNL e-paper layouts and category fallback behavior across combined, health, and screen-time views (#21).
- Documented telemetry privacy and encryption boundaries in `docs/ARCHITECTURE.md` (#16).

## [0.4.0] - 2026-12-24

### Added
- Upgraded TRMNL e-paper views to **Area + Donut** visualizations using `TRMNLCharts` and Highcharts 12.3.0 with pattern fills and zero hardcoded hex colors (#11).
- Adaptive single-source combined mode that delegates to full Health or Screen Time layouts when only one dataset is synced (#13).
- Expanded visual test matrix to 327 screenshots across 10 scenarios, 4 devices (`og_png`, `og_bwry`, `v2`, `frame`), 2 orientations, and 4 views, with `tests/LAYOUT_TESTS.md` generator (#13, #14).
- Non-destructive live smoke test script (`npm run smoke` / `scripts/smoke.mjs`) and post-deploy reminder in `AGENTS.md`.

### Fixed
- Showed unclamped KPI percentages and hourly screen-time ticks, and widened the donut column class for cleaner spacing (#12).
- Stacked area chart and donut vertically on portrait orientation (`portrait:flex--col`, `portrait:w--full`) (#15).

## [0.3.0] - 2026-12-24

### Changed
- Removed legacy `POST /uninstall` alias and simplified the webhook handler (#9).
- Migrated test tooling from deprecated `@cloudflare/vitest-pool-workers` to `@cloudflare/vitest-plugin` and Vitest 5, and aligned `engines.node` with Vitest 5 requirements (#10, `SA-07`).

### Security
- Enforced strict bearer token digest verification and matching `user_uuid` on `/webhook/uninstalled`, and removed account creation on `/webhook/installed` with atomic conditional account linking (#8, `SA-01`, `SA-02`).
- Hardened pairing/sync atomicity (D1 batch redemption and active-device checks), observability (`invocation_logs: false`, fixed error-log labels, `Cache-Control: no-store`), OAuth callback validation (exact origin and `/plugin_settings/new` path), request body caps, media-type checks, rate limits, and 8-second OAuth timeout covering response body reads (#9, `SA-03` to `SA-06`).
- Resolved all dev and production `npm audit` advisories (0 vulnerabilities) (#10, `SA-07`).

## [0.2.0] - 2026-12-24

### Added
- Backward-compatible extended Health Connect sync fields (`minBpm`, `maxBpm`, `avgBpm`, `distanceMeters`, `totalCaloriesKcal`, `floorsClimbed`, `spo2Percent`, `respiratoryRateBpm`, and workout `caloriesKcal`/`distanceMeters`).
- Backward-compatible extended Screen Time sync fields (`notificationsCount`, `last7DaysUnlocks`, `firstUnlockAt`, `lastActiveAt`) with optional/best-effort `categories`.
- Multi-device `last-write-wins` notice in the portal when multiple devices are paired, plus documentation and future multi-device design notes in `docs/ARCHITECTURE.md`.

## [0.1.0] - 2026-12-24

### Added
- Cloudflare Worker (Hono + TypeScript + D1) backend implementing the full TRMNL 3P lifecycle (`GET /install`, `POST /webhook/installed`, `GET /manage`, `/portal`, `POST /markup`, `POST /webhook/uninstalled`).
- Android Companion ingest API (`POST /api/v1/pair`, `POST /api/v1/health/sync`, `POST /api/v1/screen-time/sync`, `DELETE /api/v1/devices/:id`) with strict Zod validation, SHA-256 token digests, AES-256-GCM encrypted OAuth tokens, rate limiting, and daily Cron cleanup.
- Public landing page (`/`), documentation page (`/docs`) with dark/light App Setup Flow screenshot previews and lightbox, official theme-aware Works with TRMNL footer badge, Android icon badge, Google Play coming soon banner, and TRMNL Warm Paper & Obsidian portal design system.
- SEO, Open Graph, Twitter Card metadata, `og-banner.jpg`, `robots.txt`, and `favicon.svg`.
- Version and commit metadata in `GET /healthz`.
- TRMNL Framework 3.4 markup linter, `trmnlp` local preview, visual test harness, Vitest/Istanbul coverage thresholds, `ARCHITECTURE.md`, `DEPLOYMENT.md`, `ANDROID_API.md`, and `AGENTS.md`.

### Changed
- Standardized copy across code, UI, and docs to use `e-paper` terminology and ASCII hyphens.

### Fixed
- Used `Referrer-Policy: same-origin` so browsers do not send `Origin: null` on same-origin form POSTs.
- Redirected GET requests on POST-only portal action routes to `/portal`.
- Upgraded `zod` to `^4.6.7` to resolve a production dependency audit advisory.

[Unreleased]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.10.0...HEAD
[0.10.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.9.1...v0.10.0
[0.9.1]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/hossain-khan/trmnl-companion-worker/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/hossain-khan/trmnl-companion-worker/releases/tag/v0.1.0
