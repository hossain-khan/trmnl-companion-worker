# AGENTS.md - `trmnl-companion-worker`

## Production Identity
- **Production Custom Domain:** `https://companion.trmnl.us`
- **Cloudflare Worker Name:** `trmnl-companion-plugin-worker` (staging: `trmnl-companion-plugin-worker-staging`)
- **D1 Databases:** `trmnl-companion-db` (prod), `trmnl-companion-db-staging` (staging)
- **Android Deep-Link Scheme:** `trmnlcompanion://pair?code=XXXX-XXXX&api=https%3A%2F%2Fcompanion.trmnl.us`
- **Auto-Deploy:** Connected to GitHub (`main`) via Cloudflare Workers Builds.

## Architecture & Conventions
- **Stack:** Cloudflare Workers (ESM) + Hono + TypeScript + Zod + `jose` + `qrcode-generator` + Cloudflare D1.
- **Entrypoint:** `src/index.ts` exports `{ fetch, scheduled }` (daily Cron `0 4 * * *` prunes expired pairing codes, stale metrics > `RETENTION_DAYS`, and expired rate-limit buckets).
- **TRMNL 3P Lifecycle:**
  - `GET /install` → `POST /webhook/installed` → `GET /manage` (RS256 JWKS JWT) → `/portal` (signed HttpOnly cookie + same-origin CSRF) → `POST /markup` (4 responsive layouts) → `POST /webhook/uninstalled`.
- **Android Companion API (`/api/v1/*`):**
  - `POST /api/v1/pair` (unauthenticated, 10/min per IP, <= 1 KB)
  - `POST /api/v1/health/sync` (`Bearer <ingestToken>`, 20/hr per device, <= 4 KB)
  - `POST /api/v1/screen-time/sync` (`Bearer <ingestToken>`, 20/hr per device, <= 2 KB)
  - `DELETE /api/v1/devices/:id` (portal session + CSRF, strictly scoped to `accountId`)

## Security & Privacy Invariants (Do Not Violate)
1. **Never store plaintext secrets/tokens in D1:**
   - TRMNL OAuth `access_token`: store `access_token_hash` (SHA-256 hex for O(1) lookup) + `access_token_enc` (AES-256-GCM `v1:<iv>:<ct>`).
   - Pairing codes & Android Bearer tokens: store SHA-256 hex digests only.
2. **Never log PII or telemetry:** Structured JSON logs must never include request bodies, health/screen metrics, pairing codes, Bearer tokens, or raw `trmnl_user_uuid`.
3. **Strict validation & body caps:** All `/api/v1/*` schemas use `.strict()` and stream-capped JSON reading (`readJsonWithLimit`).
4. **Portal data wipe vs. uninstall:** `POST /portal/data/delete` wipes `devices`, `pairing_codes`, `health_daily`, and `screen_time_daily` while keeping `accounts` active; only `/webhook/uninstalled` deletes `accounts`.
5. **CSRF + Referrer-Policy:** Keep `Referrer-Policy: same-origin` (not `no-referrer`, which causes browsers to send `Origin: null` on form POSTs).
6. **TRMNL Framework 3.4 Views:** Do not use `<style>` blocks, inline `style="..."` attributes (except `.fill` width on progress bars), emojis, or `<div class="view">` wrappers in `src/views/*.ts`. Keep `ALLOW_DEV_PREVIEW` strictly gated to `ENVIRONMENT !== "production"`.
7. **Copy & Terminology:** Use `e-paper` (never `e-ink` / `E-Ink`) and normal ASCII hyphens `-` (never em-dashes) across UI copy, docs, comments, and code.

## Verification Commands
```bash
npm run typecheck      # tsc --noEmit
npm run check:markup   # Export visual fixtures + lint views against TRMNL Framework 3.4
npm run test:coverage  # Vitest + Miniflare D1 + Istanbul coverage thresholds
npm run check          # typecheck + check:markup + test:coverage
npm run test:portal-browser  # Chromium tests for portal preferences, pairing, and device controls
npm run smoke          # Non-destructive live smoke test against companion.trmnl.us (or pass a URL)
npm run test:visual    # Headless Chromium visual tests via trmnlp Docker (tests/plugin_spec.rb)
npm run layout:report  # Capture tests/images/*.png and rebuild tests/LAYOUT_TESTS.md gallery
npm run serve          # Local hot-reload e-paper preview via trmnlp (pair with `npm run dev`)
```
- For portal markup or browser script changes, see [Contributing](CONTRIBUTING.md#make-a-change) for Chromium setup. The portal browser suite uses a disposable local Worker and database.
- **Post-deploy reminder:** After merging to `main` or cutting a release (and periodically after new deployments), remind the user to run `npm run smoke` (and check `/healthz` version/commit) to verify the live Worker is healthy.

## Changelog & Releases
- Keep `CHANGELOG.md` (Keep a Changelog 1.1.0 + SemVer) updated under `[Unreleased]` when working on features, fixes, security changes, or other notable updates.
- **Release checklist** (`main` requires a PR + `Typecheck, Markup Check & Coverage` CI pass):
  1. Run `npm run smoke` against `https://companion.trmnl.us` to verify current production health.
  2. Create a branch `chore/release-X.Y.Z` from `main`.
  3. Bump version in `package.json`, `package-lock.json` (root + `packages[""]`), and the `/healthz` version assertion in `test/markup.test.ts`.
  4. Move `[Unreleased]` entries in `CHANGELOG.md` under `## [X.Y.Z] - YYYY-MM-DD`, update the compare links at the bottom, and keep `e-paper` / ASCII hyphen conventions.
  5. Run `npm run check` (`typecheck` + `check:markup` + `test:coverage`), commit, push, and open the release PR.
  6. After the PR merges, pull `main`, tag `git tag -a vX.Y.Z -m "Release vX.Y.Z"`, push the tag, and publish the GitHub Release (`gh release create vX.Y.Z --title "vX.Y.Z" --notes-file -`).
  7. After Cloudflare Workers Builds finishes deploying, run `npm run smoke` to confirm `/healthz` reports `"version":"X.Y.Z"`.

## Reference Skills & Docs
- `.claude/skills/trmnl/` - Official TRMNL Framework 3.4 & 3P plugin guide (`references/framework_v3_guide.md`).
- `.claude/skills/trmnl-layout-audit/` - Visual layout auditing checklist.
- `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/ANDROID_API.md`.
