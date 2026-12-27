# Architecture - `trmnl-companion-worker`

Standalone, isolated Cloudflare Worker (`Hono` + `TypeScript` + `D1`) deployed at **`https://companion.trmnl.us`**.
It serves both the **TRMNL 3P Native Plugin** (OAuth2 lifecycle, settings portal, 4-layout e-paper renderer) and the **TRMNL Companion Android API** (QR pairing and daily telemetry ingest).

---

## 1. High-Level System Context

```mermaid
flowchart LR
    subgraph Android["TRMNL Companion (Android)"]
        HC["Health Connect Source"]
        ST["Screen Time Source"]
        WM["WorkManager Sync Engine"]
        KS["Android Keystore (ingestToken)"]
    end

    subgraph Edge["Cloudflare Edge (companion.trmnl.us)"]
        WORKER["trmnl-companion-plugin-worker (Hono + ESM)"]
        CRON["Daily Cron Trigger (0 4 * * *)"]
        D1[("Cloudflare D1 (trmnl-companion-db)")]
    end

    subgraph TRMNL["TRMNL Cloud & E-Paper Display"]
        CLOUD["TRMNL Platform (OAuth2 + JWKS)"]
        SCREEN["TRMNL OG / X Display"]
    end

    HC --> WM
    ST --> WM
    KS --> WM
    WM -- "POST /api/v1/{health,screen-time}/sync\nAuthorization: Bearer <ingestToken>" --> WORKER
    WORKER <--> D1
    CRON -- "Prune >30d rows & expired codes" --> D1
    CLOUD -- "GET /install, POST /webhook/*\nGET /manage (RS256 JWT)" --> WORKER
    CLOUD -- "POST /markup (Bearer access_token)" --> WORKER
    WORKER -- "4 adaptive TRMNL Framework 3.4 layouts" --> CLOUD
    CLOUD --> SCREEN
```

---

## 2. End-to-End Lifecycle & Pairing Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Browser)
    participant TRMNL as TRMNL Platform
    participant Worker as Worker (companion.trmnl.us)
    participant D1 as Cloudflare D1
    participant App as Android Companion App

    Note over User,TRMNL: 1. Plugin Installation (OAuth2)
    User->>TRMNL: Install Plugin
    TRMNL->>Worker: GET /install?code=...&installation_callback_url=...
    Worker->>TRMNL: POST /oauth/token (code)
    TRMNL-->>Worker: { access_token }
    Worker->>D1: Upsert accounts (SHA-256 hash + AES-256-GCM enc)
    Worker-->>User: 302 Redirect -> installation_callback_url
    TRMNL->>Worker: POST /webhook/installed (Bearer access_token + user.uuid)
    Worker->>D1: Link trmnl_user_uuid, plugin_setting_id, timezone

    Note over User,Worker: 2. Settings Portal & QR Code Generation
    User->>TRMNL: Click Manage / Settings
    TRMNL-->>User: Redirect -> GET /manage?uuid=...&jwt=<RS256>
    User->>Worker: GET /manage?uuid=...&jwt=...
    Worker->>TRMNL: Verify RS256 JWT via /.well-known/jwks.json
    Worker-->>User: Set HttpOnly HMAC cookie + 302 -> /portal
    User->>Worker: POST /portal/settings (autosave or manual form)
    Worker->>D1: Save mode, Combined style, and goals
    User->>Worker: POST /portal/pair-code (Cookie + Same-Origin CSRF)
    Worker->>D1: Insert pairing_codes (SHA-256(code), expires +10m)
    Worker-->>User: Dedicated pairing page with QR, manual code, and Back to Settings link

    Note over App,D1: 3. Atomic Device Pairing & Sync
    App->>Worker: POST /api/v1/pair { code, deviceName }
    Worker->>D1: One D1 batch inserts device and consumes unexpired, unused code
    Worker-->>App: 201 { deviceId, ingestToken }
    App->>Worker: POST /api/v1/health/sync (Bearer ingestToken)
    Worker->>D1: Batch: upsert daily + 7d seed + prune >30d + touch device
    Worker-->>App: 200 { ok: true, date, nextRecommendedSyncMinutes: 60 }

    Note over TRMNL,D1: 4. E-Paper Render & Teardown
    TRMNL->>Worker: POST /markup (Bearer access_token)
    Worker->>D1: Lookup account by SHA-256(access_token) + load 7d metrics
    Worker-->>TRMNL: 200 { markup, markup_half_horizontal, markup_half_vertical, markup_quadrant }
    TRMNL->>Worker: POST /webhook/uninstalled (Bearer access_token)
    Worker->>D1: DELETE FROM accounts (ON DELETE CASCADE removes account-owned rows)
```

---

## 3. D1 Relational Data Model

Schema lives in [`migrations/0001_init.sql`](../migrations/0001_init.sql) with extended telemetry columns in [`0002_extended_metrics.sql`](../migrations/0002_extended_metrics.sql) and the Combined dashboard preference in [`0003_dashboard_style.sql`](../migrations/0003_dashboard_style.sql). Foreign keys use `ON DELETE CASCADE` so uninstalling the plugin deletes all associated pairing codes, devices, and telemetry in a single `DELETE FROM accounts`.

```mermaid
erDiagram
    accounts ||--o{ pairing_codes : "cascades"
    accounts ||--o{ devices : "cascades"
    accounts ||--o{ health_daily : "cascades"
    accounts ||--o{ screen_time_daily : "cascades"

    accounts {
        TEXT id PK
        TEXT trmnl_user_uuid UK
        INTEGER plugin_setting_id
        TEXT access_token_hash UK "SHA-256 hex (indexed lookup)"
        TEXT access_token_enc "AES-256-GCM v1:iv:ct"
        TEXT display_mode "health | screen_time | combined"
        TEXT dashboard_style "daily_goals | screen_time_breakdown"
        INTEGER step_goal
        INTEGER sleep_goal_min
        INTEGER screen_goal_min
        TEXT timezone
        TEXT created_at
        TEXT updated_at
    }

    pairing_codes {
        TEXT code_hash PK "SHA-256 hex of normalized 8-char code"
        TEXT account_id FK
        INTEGER expires_at "Unix epoch seconds"
        INTEGER used_at "Set atomically on exchange"
    }

    devices {
        TEXT id PK
        TEXT account_id FK
        TEXT device_name
        TEXT token_hash UK "SHA-256 hex of ingestToken"
        TEXT last_sync_at
        TEXT last_sync_src
        TEXT created_at
    }

    health_daily {
        TEXT account_id PK,FK
        TEXT date PK "YYYY-MM-DD"
        INTEGER steps
        INTEGER active_calories_kcal
        INTEGER sleep_total_min
        INTEGER sleep_awake_min
        INTEGER sleep_light_min
        INTEGER sleep_deep_min
        INTEGER sleep_rem_min
        INTEGER hr_resting_bpm
        INTEGER hr_peak_bpm
        REAL hrv_rmssd_ms
        TEXT workouts_json
        TEXT updated_at
    }

    screen_time_daily {
        TEXT account_id PK,FK
        TEXT date PK "YYYY-MM-DD"
        INTEGER total_minutes
        INTEGER unlocks
        TEXT categories_json
        TEXT updated_at
    }

    rate_limits {
        TEXT bucket_key PK "scope:subject:windowId"
        INTEGER count
        INTEGER reset_at "Unix epoch seconds"
    }
```

---

## 4. Request Pipeline & Module Layout

```mermaid
flowchart TD
    REQ["Incoming request"] -->|"Matching static asset"| ASSETS["Cloudflare Workers Static Assets\n(public/ CSS, scripts, images)"]
    REQ -->|"Worker route"| HDR["Hono middleware\n(nosniff, Referrer-Policy: same-origin, DENY framing)"]
    HDR --> PUB["/ · /docs · /privacy · /terms · /sitemap.xml · /favicon.svg\n(routes/site.ts)"]
    HDR --> HEALTH["/healthz\n(routes/healthcheck.ts)"]
    HDR --> TRM["/install · /webhook/* · /manage · /markup\n(routes/trmnl.ts)"]
    HDR --> PRT["/portal/*\n(routes/portal.ts)"]
    HDR --> API["/api/v1/*\n(routes/api.ts)"]

    PRT --> SESS["session-auth middleware\n(HMAC cookie + CSRF check)"]
    SESS --> TPL["ui/portal/PortalPages.tsx\n(Server-rendered settings + inline QR SVG)"]

    API --> PAIR["POST /pair\nrate-limit (10/min IP) -> 1 KB cap -> Zod"]
    API --> SYNC["POST /health/sync & /screen-time/sync\nbearer-auth -> rate-limit (20/hr device) -> 4/2 KB cap -> Zod"]
    API --> DEV["DELETE /devices/:id\nsession-auth (JSON) -> account-scoped delete"]

    TRM --> VIEWS["views/{health,screen-time,combined,empty}.ts\n(Goal cards, labeled bars, and compact summaries across 4 layouts)"]

    PAIR --> REPO["repositories/* (D1 prepared statements & batches)"]
    SYNC --> REPO
    DEV --> REPO
    SESS --> REPO
    TRM --> REPO
```

Cloudflare serves matching files in `public/` directly. The Worker renders the public and portal HTML through Hono JSX. Those pages link to the shared stylesheets and the assets specific to each page.

### Folder Responsibilities
- `src/index.ts` - App factory (`createApp(deps)` for dependency-injected tests), global security headers, safe error handler, and `{ fetch, scheduled }` Worker export.
- `src/env.ts` - Typed Cloudflare bindings (`Env`), Hono variables, and runtime dependency hooks.
- `src/lib/` - Pure Web Crypto (`crypto.ts`), timezone-safe ISO date helpers (`date.ts`), stream-capped JSON reader & structured logger (`http.ts`), inline SVG QR builder (`qr.ts`), and TRMNL OAuth/JWKS helpers (`trmnl-oauth.ts`).
- `src/middleware/` - Device Bearer auth (`bearer-auth.ts`), portal HMAC cookie + CSRF guard (`session-auth.ts`), and atomic D1 fixed-window throttling (`rate-limit.ts`).
- `src/schemas/` - Strict Zod (`.strict()`) schemas for pairing, health sync, screen time sync, and portal settings.
- `src/repositories/` - Parameterized D1 SQL queries and atomic `db.batch([...])` upserts.
- `src/routes/` - Thin HTTP controllers (`site.ts`, `healthcheck.ts`, `trmnl.ts`, `portal.ts`, `api.ts`).
- `src/ui/portal/` - Server-rendered Hono JSX for settings, QR pairing, and session status. Pages use the shared portal layout and branding under `src/ui/`. The locally served [autosave script](../public/assets/portal-preferences.js) posts to the same settings endpoint as the manual form. A successful autosave returns `204`.
- `src/ui/site/` - Server-rendered Hono JSX for the public homepage and setup guide, with shared layout and components under `src/ui/`. Both use the shared light and dark WebP previews in [`public/assets/dashboards/`](../public/assets/dashboards/), which are updated from [the layout gallery](../tests/LAYOUT_TESTS.md) when the renderers change.
- `public/assets/css/` - Shared theme and components, followed by site or portal styles as needed. Edit the CSS files directly. Wrangler serves them with Cloudflare's default [static asset revalidation](https://developers.cloudflare.com/workers/static-assets/headers/#default-headers). The content ETag changes when CSS changes, so the URLs can stay stable across app versions. With Wrangler running locally, use `node scripts/check-web-styles.mjs` to check CSS delivery and repeat requests. To verify an edit, save the old ETag, change a stylesheet and request the same URL with the old `If-None-Match` value. Expect a 200 response with a new ETag and the updated CSS.
- `src/views/` - TRMNL e-paper renderers for Health Only, Screen Time Only, Combined Wellness and onboarding. Combined Wellness supports Daily Goals and Screen Time Breakdown. The standalone modes use labeled bars and compact summaries.

The portal displays the saved account timezone as read-only. New accounts take it from `user.time_zone_iana` in the TRMNL installation webhook, with UTC as the fallback. Opening the portal does not update it. Dashboard date keys and clock times come from Android.

### Web JSX file map

The Worker renders these TypeScript components to HTML using Hono JSX. The JSX runs on the server. The portal loads small browser scripts for autosave and copying pairing codes.

#### Public pages

[The site router](../src/routes/site.ts) selects the page and supplies the deployment origin, signed-in state, and retention and pairing settings.

| File | Responsibility |
| --- | --- |
| [HomePage.tsx](../src/ui/site/HomePage.tsx) | Renders `/` with onboarding, Android download links, and sample dashboards. |
| [DocsPage.tsx](../src/ui/site/DocsPage.tsx) | Renders `/docs` with setup instructions, the dashboard gallery, privacy details, and FAQs. |
| [PrivacyPage.tsx](../src/ui/site/PrivacyPage.tsx) | Renders `/privacy` with the Android privacy policy, data controls, and privacy contact. |
| [TermsPage.tsx](../src/ui/site/TermsPage.tsx) | Renders `/terms` with the Android app and hosted gateway terms. |
| [DashboardGallery.tsx](../src/ui/site/DashboardGallery.tsx) | Shares dashboard cards and light and dark previews between the homepage and docs. |
| [AppWalkthrough.tsx](../src/ui/site/AppWalkthrough.tsx) | Renders the setup steps and Android screenshot walkthrough on `/docs`. |

#### Portal pages

[The portal router](../src/routes/portal.ts) handles requests, settings validation, and account-scoped operations. [Session middleware](../src/middleware/session-auth.ts) handles cookie validation and same-origin checks for writes.

| File | Responsibility |
| --- | --- |
| [PortalPages.tsx](../src/ui/portal/PortalPages.tsx) | Assembles the settings, pairing, and session status pages for the router and middleware. |
| [Preferences.tsx](../src/ui/portal/Preferences.tsx) | Renders the display mode, dashboard style, goals, read-only timezone, and save feedback. The [autosave script](../public/assets/portal-preferences.js) uses this form. |
| [PairingCard.tsx](../src/ui/portal/PairingCard.tsx) | Renders the generate-code form and, after `POST /portal/pair-code`, the QR image, manual code, and app link. The [pairing script](../public/assets/portal-pairing.js) adds clipboard feedback. |
| [PairedDevices.tsx](../src/ui/portal/PairedDevices.tsx) | Shows paired devices, sync status, and individual revoke forms. |
| [PrivacyControls.tsx](../src/ui/portal/PrivacyControls.tsx) | Shows the retention policy and confirmation for deleting synced data and unpairing devices. |

#### Layouts and shared components

| File | Responsibility |
| --- | --- |
| [SiteLayout.tsx](../src/ui/layouts/SiteLayout.tsx) | Provides the public page header, footer, search and sharing metadata, and stylesheet links. |
| [PortalLayout.tsx](../src/ui/layouts/PortalLayout.tsx) | Provides the portal header, footer, and stylesheet links. Loads the preferences or pairing script on the page that uses it. |
| [Branding.tsx](../src/ui/components/Branding.tsx) | Exposes the shared SVG icons and Works with TRMNL badge to JSX pages. |
| [Preview.tsx](../src/ui/components/Preview.tsx) | Provides the CSS-driven image dialog shared by dashboard and walkthrough previews. |

When editing the preferences or pairing markup, check the matching browser script before changing IDs, field names, or copy-button attributes. Run `npm run check` and follow the [portal browser test setup](../CONTRIBUTING.md#make-a-change) for portal changes. E-paper layouts live separately in [`src/views/`](../src/views/).

---

## 5. Security & Privacy Architecture

1. **Zero Plaintext Secrets in D1:**
   - **TRMNL `access_token`:** Stored as both `access_token_hash` (SHA-256 hex for indexed lookup on `/markup` and `/webhook/uninstalled`) and `access_token_enc` (AES-256-GCM with fresh 12-byte IV, format `v1:<iv_b64>:<ct_b64>`).
   - **Pairing codes & Android `ingestToken`:** Stored strictly as SHA-256 hex digests; plaintext is returned once and never persisted.
2. **Atomic Single-Use Pairing:**
   - A single D1 batch inserts the device and consumes the code. Both operations require the code to be unused and unexpired.
3. **Portal Session & CSRF Defense:**
   - `/manage` verifies TRMNL's RS256 JWT against `https://trmnl.com/.well-known/jwks.json` and checks the instance UUID (`sub`), plugin client ID (`aud`), and an unexpired `exp` claim. It sets a 30-minute `HttpOnly`, `SameSite=Lax` HMAC-SHA256 cookie with `Secure` in production and on all HTTPS requests.
   - Mutating `/portal/*` and `DELETE /api/v1/devices/:id` requests enforce same-origin checks (`Sec-Fetch-Site` + `Origin`) alongside `Referrer-Policy: same-origin` and a strict `Content-Security-Policy`.
4. **Input & Abuse Controls:**
   - `readJsonWithLimit` validates `Content-Type: application/json`, checks `Content-Length`, and enforces a hard byte cap while streaming chunks (`413 Payload Too Large`, immune to chunked-transfer bypass).
   - D1-backed fixed-window rate limits enforce `10/min` per hashed IP on `/api/v1/pair` and a shared `20/hr` per `deviceId` across both sync routes (`429` + `Retry-After`).
5. **Response caching and logging**
   - `POST /markup` sends `Cache-Control: no-store` on dashboard, preview and error responses.
   - Structured JSON logs contain only the event, static route, status and optional duration in milliseconds. They exclude device identifiers and hashes, display preferences, request bodies, query strings, metrics, tokens, codes and user UUIDs.

### Stored identifiers and database exposure

The Worker does not store user email addresses. Each daily summary is keyed by an internal account ID and date. The account row stores a stable TRMNL user UUID, the plugin setting ID, and the timezone. Paired device records also store the device name supplied by the Android client.

These records are pseudonymous. A readable D1 export would let someone group metrics by account and link them to a TRMNL user UUID. A separate source that maps the UUID to a person could identify whose metrics they are. A device name that includes someone's name can identify them directly, and timezones or timestamps can help link records with other information.

### Encryption and rendering

[Cloudflare D1](https://developers.cloudflare.com/d1/reference/data-security/) encrypts stored data with AES-256 by default and manages the storage keys. Connections between the Worker and D1 use TLS. D1 decrypts data for authorized queries, so its storage encryption does not protect the contents of a readable export.

Today, the Worker applies its own encryption to the TRMNL OAuth token. Health and screen-time summaries rely on D1's storage encryption. The Worker reads the metrics to build the layouts, and TRMNL receives the values included in the rendered markup.

A possible future change is to encrypt metric fields with AES-256-GCM before writing them to D1, using a dedicated key provisioned by the operator as a [Worker secret](https://developers.cloudflare.com/workers/configuration/secrets/). The Worker would decrypt the metrics in memory on an authenticated refresh. This would protect metric contents in a database-only leak. Identifiers and dates left outside the encrypted fields would remain readable. Anyone who can run code in the production Worker could still read the metrics, and TRMNL would still receive the values shown on the display.

---

## 6. Data Retention & Teardown Lifecycle

- **Rolling 30-day window:** Every `/sync` batch prunes rows older than `RETENTION_DAYS` (`30`) for that `account_id`.
- **Daily Cron safety net (`0 4 * * *`):** `runScheduledCleanup` prunes expired/used `pairing_codes`, stale `health_daily` / `screen_time_daily` rows across all accounts, and expired `rate_limits` buckets.
- **Portal Data Wipe vs. Plugin Uninstall:**
  - `POST /portal/data/delete` deletes `pairing_codes`, `devices`, `health_daily`, and `screen_time_daily` while keeping the `accounts` row active (the TRMNL plugin stays installed and renders the onboarding screen).
  - `POST /webhook/uninstalled` deletes the `accounts` row, cascading to account-owned rows. Subsequent sync requests with those device tokens return `401`.

---

## 7. Multi-Device Sync Behavior & Future Support

### Current Behavior (Last-Write-Wins)

- Both `health_daily` and `screen_time_daily` use a composite primary key of `(account_id, date)` rather than `(account_id, device_id, date)`.
- **Re-pairing the same phone** creates a new `devices` row with a new `deviceId` and `ingestToken`. The Android app overwrites its stored token in Android Keystore, so it does not double-send; however, the older `devices` row remains listed in `/portal` until the user revokes it.
- **Multiple active devices** write into the same `(account_id, date)` row. Updates follow **last-write-wins**, using `COALESCE` so omitted/null fields from a partial update preserve previously synced non-null values.
- When `devices.length > 1`, the Settings Portal (`/portal`) displays a notice under **Paired Devices** explaining that multi-device syncing is not supported yet and reminding users to revoke older entries after re-pairing.

### Future Multi-Device Support (Design Notes)

In the future, multi-device support can be added without breaking the existing Android Companion API because `bearer-auth` already resolves the authenticated `device_id` on every `/sync` request.

1. **Data Model (Per-Device Fact Tables + Account Rollup)**
   - Add per-device tables (`health_daily_by_device`, `screen_time_daily_by_device`) keyed by `(account_id, device_id, date)` with `FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE` (or recreate `health_daily` / `screen_time_daily` with `device_id` in the primary key).
   - Keep `health_daily` / `screen_time_daily` as the materialized daily rollup consumed by `/markup`, so rendering stays a single indexed read per account.
   - Roll out additively: migrate new tables/columns first, backfill existing rows to the account's most recent active device, dual-write during rollout, and cut `/markup` reads over after verification.

2. **Metric-Specific Aggregation Rules**
   - **Health Connect (`steps`, `active_calories_kcal`, `total_calories_kcal`, `distance_meters`, `floors_climbed`, `sleep_*`, `hr_*`, `hrv_rmssd_ms`, `spo2_percent`, `respiratory_rate_bpm`):**
     - Do **not** blindly sum across devices. Android Health Connect already syncs/merges records from watches and phones, so summing two devices would double-count.
     - Use a **primary health device** (or per-metric source priority with fallback to the most recently synced device).
     - Deduplicate `workouts_json` entries by `(type, startTime, durationMinutes)` overlap window.
   - **Screen Time (`total_minutes`, `unlocks`, `notifications_count`, `categories_json`):**
     - Screen time is device-local (e.g., phone + tablet).
     - **Sum** additive counters (`total_minutes`, `unlocks`, `notifications_count`) and merge `categories_json` totals by category name.
     - Combine daily rhythm markers with `first_unlock_at = MIN(...)` and `last_active_at = MAX(...)`.

3. **Portal Settings & Device UX**
   - Add optional account columns such as `primary_health_device_id` (nullable FK to `devices.id` with `ON DELETE SET NULL`) and `screen_time_merge_mode` (`'sum' | 'primary_only'`).
   - Show per-device sync badges and allow renaming devices in `/portal` to distinguish phones from tablets.

4. **Revocation & Retention Semantics**
   - When a user calls `DELETE /api/v1/devices/:id`, either cascade-delete that device's per-device rows and immediately recompute the affected 7-30 day rollups, or clear `primary_health_device_id` if the revoked device was primary and fall back to the next most active device.
   - Reuse the existing daily Cron (`0 4 * * *`) to prune per-device rows older than `RETENTION_DAYS` (`30`).
