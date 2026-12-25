# Going Live - TRMNL Third Party Plugin Submission Guide

Official reference: [https://docs.trmnl.com/go/plugin-marketplace/going-live](https://docs.trmnl.com/go/plugin-marketplace/going-live)

> **Prerequisites:**
> - Creating a Third Party plugin requires the **Developer Edition** upgrade on your TRMNL account.
> - Publishing to the public marketplace is **not available during a BYOD free trial** (purchase a license first).

## 1. Registered Plugin Configuration

Production domain: **`https://companion.trmnl.us`** (Cloudflare Worker `trmnl-companion-plugin-worker`, TRMNL Plugin ID **`1056`**, status: **`in_review`** as of `2026-12-24`).

| Field | Value | Status |
|---|---|---|
| **Name** | `Android Companion` | Configured |
| **Description** | `Data sync for health and wellness` (33 chars) | Configured |
| **Icon** | Heart + TRMNL glyph (vermilion mark) | Uploaded |
| **Featured Image** | Live rendered Area + Donut screen | Pending (set from installed instance) |
| **No Screen Padding** | Unchecked | Configured |
| **Category** | Up to 3 valid categories from `https://trmnl.com/api/categories` | Confirm 1-3 selected |
| **Supported Refresh Interval** | `Every 15 mins` *(Android recommends 60m sync)* | Configured |
| **Installation URL** | `https://companion.trmnl.us/install` | Verified |
| **Installation Success Webhook URL** | `https://companion.trmnl.us/webhook/installed` | Verified |
| **Plugin Management URL** | `https://companion.trmnl.us/manage` *(no query string)* | Verified |
| **Plugin Markup URL** | `https://companion.trmnl.us/markup` | Verified |
| **Uninstallation Webhook URL** | `https://companion.trmnl.us/webhook/uninstalled` | Verified |
| **Knowledge Base URL** | `https://companion.trmnl.us/docs` | Verified |

Required Cloudflare Worker secrets (already configured in production):

```bash
npx wrangler secret put TRMNL_CLIENT_ID
npx wrangler secret put TRMNL_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TOKEN_ENCRYPTION_KEY   # 32-byte base64 key for AES-256-GCM
```

## 2. End-to-End Verification Checklist

- [x] **Install flow**: `GET /install` validates exact `TRMNL_BASE_URL` origin and `/plugin_settings/new` path, exchanges `code` with an 8s timeout covering headers + body, persists hashed/encrypted token in D1, and redirects back to TRMNL.
- [x] **Installed webhook**: `POST /webhook/installed` requires an exchanged bearer token digest and atomically binds `trmnl_user_uuid` (idempotent on exact repeat, `409` on conflict).
- [x] **Management UI**: `GET /manage?uuid=...&jwt=...` verifies RS256 JWT against TRMNL's JWKS, sets a 30-min HttpOnly `SameSite=Lax` HMAC cookie, and renders the zero-JS `/portal` settings & QR pairing page with same-origin CSRF protection.
- [x] **Android pairing & sync**: Single-use atomic QR pairing (`POST /api/v1/pair`) and strict Zod-validated `POST /api/v1/health/sync` and `POST /api/v1/screen-time/sync` with rolling 30-day D1 retention.
- [x] **All 4 layouts & adaptive variations**: Full, Half Horizontal, Half Vertical, and Quadrant verified across **327 screenshots** (10 scenarios x 4 devices x 2 orientations x 4 views + 7 dark-mode renders) in [`tests/LAYOUT_TESTS.md`](../tests/LAYOUT_TESTS.md).
- [x] **Uninstall flow**: `POST /webhook/uninstalled` requires matching bearer token digest + non-empty `user_uuid` and cascades deletion of all D1 rows (`accounts`, `devices`, `pairing_codes`, `health_daily`, `screen_time_daily`). Legacy `/uninstall` alias removed (`404`).
- [x] **Local QA & live smoke**: `npm run check` passes (8/8 test files, 38/38 tests), `npm run smoke` passes 12/12 checks against `https://companion.trmnl.us` (`v0.4.0`), and both `npm audit` and `npm audit --omit=dev` report **0 vulnerabilities**.
- [x] **Security & privacy review**: All 7 audit findings (`SA-01` through `SA-07`) resolved and merged; zero plaintext tokens/codes in D1, zero PII or telemetry values in logs, `Cache-Control: no-store` on credential bootstrap and pairing responses, and `invocation_logs` disabled in `wrangler.jsonc`.
- [x] **Featured Image**: Install the plugin with representative Health Connect + Screen Time data synced and set that rendered screen as the plugin's Featured Image in TRMNL.
- [x] **Marketplace metadata**: Confirm 1-3 relevant categories are selected and description is concise (<= 35 chars, using `e-paper`).
- [x] **Video demonstration**: Record a short install-from-scratch video (no audio required) showing install -> QR pairing -> Android sync -> e-paper render.
- [x] **Reviewer test instructions**: Prepare a way for the TRMNL team to test (e.g., Google Play closed-testing link or APK for the Android companion app, and/or test instructions).
- [x] **Submitted for review**: Plugin ID **`1056`** submitted on `2026-12-24` (`status: in_review`).

## 3. Submit for Review (Submitted 2026-12-24 - Plugin ID `1056`)

1. Visit [https://trmnl.com/plugins/my](https://trmnl.com/plugins/my) and click **Submit for Review** on your plugin card (status changes from `development` to `in_review`).
2. Send the following email to **`team@trmnl.com`** from the same email address as your TRMNL account:

```text
Subject: Public plugin submission - TRMNL Companion

Hi team,

Please review my plugin for the public marketplace:

Plugin ID: 1056
Owner Email: {{ must match the inbox you are sending from }}

Why should this plugin be public vs private? How does it help other users?
TRMNL Companion brings calm, at-a-glance Android wellbeing and screen-time summaries
(steps, sleep stages, resting HR/HRV/SpO2, daily screen budget, unlocks, and daily rhythm)
to TRMNL e-paper displays. It is privacy-first by design: rolling 30-day retention,
hashed pairing codes and device tokens, no raw app names, and no workout titles/notes.
It adapts automatically across Full, Half Horizontal, Half Vertical, and Quadrant layouts
on 1-bit, BWRY, TRMNL X, and Frame displays using TRMNL Framework 3.4 and TRMNLCharts.

Video demonstration:
{{ Link to a short video (no audio required) showing install -> QR pairing -> sync -> e-paper render. }}

How can we test this plugin works?
{{ Link to Android companion app closed test / APK + steps, or explain how to pair and sync test data. }}

Will you promote TRMNL when this plugin is published? If so, how/where?
{{ e.g. GitHub README, social channels, blog post }}

Docs / Setup & Privacy Guide: https://companion.trmnl.us/docs

Thanks,
{{ your name }}
```
