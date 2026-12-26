# Going Live - TRMNL Third Party Plugin Submission Guide

Official reference: [TRMNL marketplace submission guide](https://docs.trmnl.com/go/plugin-marketplace/going-live)

> **Prerequisites:**
> - Creating a Third Party plugin requires the **Developer Edition** upgrade on your TRMNL account.
> - Publishing to the public marketplace is **not available during a BYOD free trial** (purchase a license first).

## 1. Registered Plugin Configuration

The official Worker is `trmnl-companion-plugin-worker` at **`https://companion.trmnl.us`**. TRMNL plugin ID **`1056`** was submitted for review on **2026-12-24**. Check [My Plugins](https://trmnl.com/plugins/my) for its current status and listing settings.

| Field | Value | Status |
|---|---|---|
| **Name** | `Android Companion` | Configured |
| **Description** | `Data sync for health and wellness` (33 chars) | Configured |
| **Icon** | Heart + TRMNL glyph (vermilion mark) | Uploaded |
| **Featured Image** | Current Daily Goals or Screen Time Breakdown render with representative sample data | Verify in TRMNL |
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

Run this checklist against the revision you plan to submit or update.

- [ ] **Install flow**: Install from TRMNL and verify that the callback returns to TRMNL and the installed webhook links the account.
- [ ] **Management UI**: Open **Configure** in TRMNL. Verify the signed management link opens the portal. Change a display preference, wait for the **Saved** badge, and reload to confirm it persisted. Check manual saving with JavaScript disabled.
- [ ] **Android pairing and sync**: Pair a disposable installation with the [Android app](https://github.com/hossain-khan/trmnl-android-companion/releases/latest). Send synthetic health and screen time summaries. Revoke the device and verify both sync routes reject its token.
- [ ] **Display layouts**: Check Health Only, Screen Time Only, and both Combined Wellness styles on a real display or an installed instance preview. The [layout gallery](../tests/LAYOUT_TESTS.md) records 560 renders across 17 scenarios, four devices, both orientations, and OG dark mode. The [visual audit](layout-audit/layout-audit-report.html) explains the separate Frame assessments.
- [ ] **Uninstall flow**: On the disposable installation, confirm that wiping synced data leaves the plugin installed. Then uninstall and verify that the account and its devices and summaries are removed.
- [ ] **Local checks and deployment**: Run `npm run check`, `npm run test:portal-browser`, and `npm run test:visual` or review the corresponding GitHub CI jobs for the release commit. See [Contributing](../CONTRIBUTING.md#make-a-change) for browser test setup. After deployment, run `npm run smoke -- https://companion.trmnl.us` and check the version and commit returned by `/healthz`.
- [ ] **Security and privacy**: Review [storage, retention, and logging behavior](ARCHITECTURE.md#5-security--privacy-architecture) for the release. Check the production dependency audit in CI.
- [ ] **Marketplace listing**: Verify the current featured image, categories, short description, setup link, and Android download or tester instructions. Record a short video showing installation, pairing, sync, and the e-paper result.

## 3. Submit for Review

For a new submission, follow the steps below. For an existing submission, check its status and any reviewer requests in TRMNL.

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
(steps, sleep stages, resting heart rate, daily screen budget, unlocks, and daily rhythm)
to TRMNL e-paper displays. It is privacy-first by design: rolling 30-day retention,
hashed pairing codes and device tokens, no raw app names, and no workout titles/notes.
It adapts automatically across Full, Half Horizontal, Half Vertical, and Quadrant layouts
on 1-bit, BWRY, TRMNL X, and Frame displays using TRMNL Framework 3.4.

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
