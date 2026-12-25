# Android Companion security review

**TRMNL Companion Worker** | 25 December 2026 | Baseline v0.5.0 at `839a204`

> **Keep pairing and sync reachable over public HTTPS.** A user should be able to pair once and keep syncing when their phone moves between Wi-Fi, mobile data and a VPN. Authenticate each sync with the device token. Keep interactive sign-in and browser protections on the management portal.

**Worker follow-up at `2b12c5a`.** The portal, caching and logging changes in PR #31 and the additional tests in PR #32 passed local checks. Android device behavior and production settings still need verification.

## Who can do what

| Client | Routes | Proof of access |
|---|---|---|
| Android during pairing | `POST /api/v1/pair` | Single-use code with a 10-minute lifetime |
| Paired Android device | `POST /api/v1/health/sync` and `POST /api/v1/screen-time/sync` | Device bearer token |
| User opening settings | `GET /manage` | TRMNL-signed RS256 token, checked against the client ID and user UUID |
| Signed-in browser | `/portal/*` and `DELETE /api/v1/devices/:id` | Signed HttpOnly session cookie and same-origin checks for changes |
| TRMNL servers | `/markup` and installation webhooks | Installation bearer token |

**The device deletion route is a browser action.** Keep its session and CSRF checks even though it shares the Android API prefix. An ingest token should authorize uploads only.

### From pairing to revocation

1. The user generates a QR code in the portal. The Worker stores a digest of the pairing code.
2. The phone exchanges the code for a device ID and ingest token. The Worker consumes the code and stores a token digest.
3. The phone sends daily summaries over HTTPS. The Worker validates the token, request size and schema before saving metrics in D1.
4. The user can revoke one device. A portal data wipe removes devices, codes and metrics while preserving the account. Uninstalling the plugin removes the account too.

## Android compatibility

Keep `https://companion.trmnl.us` available to native clients. Check Cloudflare rules for the three Android POST routes separately from the portal.

- **Support background requests.** Avoid browser challenges, CAPTCHA, interactive Cloudflare Access login and mandatory cookies on pairing and sync.
- **Support changing networks.** Avoid device IP allowlists. Keep the IP limit for pairing and the device limit for sync.
- **Keep browser controls scoped.** Native clients may omit `Origin` and `Referer`. CORS does not authenticate Android requests. Preserve the portal's same-origin checks and `Referrer-Policy: same-origin`.
- **Use individual credentials.** Avoid shared secrets embedded in the APK and routine forced re-pairing. Revisit Play Integrity if abuse warrants an additional app authenticity signal. Assess the effect on sideloaded installations first.

### Limits and scheduling

| Operation | Maximum JSON body | Request budget |
|---|---|---|
| Pairing | 1 KB | 10 per minute per IP |
| Health sync | 4 KB | Shared with screen time |
| Screen time sync | 2 KB | 20 per hour per device across both sources |

> **One device has one sync budget.** Sending both summaries every 15 minutes uses 8 of 20 requests in a full hour. The remaining 12 cover manual uploads and retries. The Android API guide recommends a 1 to 2 hour interval for routine updates.

Use WorkManager with network connectivity required. Respect `nextRecommendedSyncMinutes` and skip unchanged payloads using the last successful upload for each source.

### Handling API responses

| Result | Recommended Android behavior |
|---|---|
| Successful upload | Record success for that source and schedule the next update. |
| 400 or 415 | For an expired or invalid code, request a new code. Otherwise correct the payload, date or JSON content type before retrying. |
| 401 from sync | Clear the invalid token, mark the device unpaired and cancel scheduled sync until the user pairs again. |
| 413 | Reduce optional workout or category lists before resending. |
| 429 | Honor `Retry-After` in seconds. Coordinate retries across both sources. |
| Network failure or 5xx | Keep credentials and retry with backoff when connectivity returns. |

## Prioritized findings

These priorities reflect the order of work. They do not establish exploitability. SA-08 through SA-15 continue the earlier review's numbering.

### High priority

**Android destination and storage checks** · Android app review pending

Verify that production pairing accepts only the intended HTTPS origin, `https://companion.trmnl.us`, before sending a code or credentials. Keep staging configuration separate. Protect the token with Android Keystore-backed encryption and exclude it from backups, logs, crash reports and analytics. Confirm that disconnect clears local credentials.

**SA-09 · Management token expiration** · Verified locally

The Worker now requires `exp` alongside RS256, audience and subject checks. Local tests confirm that a missing or expired claim returns 403 without creating a portal session. A valid token redirects to the portal. [TRMNL documents a two-minute lifetime](https://docs.trmnl.com/go/plugin-marketplace/plugin-management-flow).

### Medium priority

| ID | Area | Status and remaining work |
|---|---|---|
| SA-08 | Production domains | **Open.** The configuration enables workers.dev and version URLs. Inventory active hostnames and access policies. Disable unused routes or restrict preview access while retaining the public Android API. [Cloudflare describes how version URLs share resources](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/). |
| SA-10 | Browser requests | **Open.** Define how to handle missing origin metadata on session-authenticated changes. Test legitimate browser submissions and consider session-bound CSRF tokens for data deletion. |
| SA-11 | Session cookies | **Verified locally.** The Worker sets Secure in production and on all HTTPS requests. The tests also confirm that local development works over HTTP. Verify HTTPS at the production edge. |
| SA-12 | Dashboard privacy | **Verified locally.** The Worker sends `Cache-Control: no-store` on populated, empty, preview and unauthorized markup responses. Check application-managed caches separately. See [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html). |
| SA-13 | Log privacy | **Worker changes verified locally.** Structured logs allow only event, static route, status and optional duration. The route still identifies the sync category. Check external log access, retention and redaction of query parameters and personal data. |
| SA-14 | Health data | **Open.** Metrics are stored as database fields. Review administrator access, backup retention and deletion guarantees before deciding whether field-level encryption is warranted. |
| SA-15 | Regression coverage | **Worker tests passed.** Synthetic clients paired and synced without browser headers. Tests cover shared quotas, hourly reset, device isolation, revocation, portal access and management tokens. Confirm network changes and retries on real devices. |

## Release checks

These checks require a device, deployment or operator review. The local test results below do not establish production readiness.

### Android and Worker

- [ ] Pair a test device and submit both summaries without cookies or browser headers. Confirm that switching networks preserves sync.
- [ ] Verify the production QR destination and secure storage on a test phone. Confirm that backups and diagnostic output exclude credentials and metrics.
- [ ] Revoke one of two test devices. Confirm the revoked device stops syncing and the other device continues.
- [ ] Verify that a rate-limit response delays both upload jobs and that a temporary network failure preserves pairing.
- [ ] Confirm that only authorized daily summaries are collected. Omit health categories without permission.

### Portal and deployment

- [ ] Verify HTTPS, cookie flags, portal CSRF handling, management token expiry and cache headers.
- [ ] Check active Cloudflare hostnames, access policies and log retention. Confirm that native requests receive API responses without interactive challenges.
- [ ] Check dependency advisories, secret rotation procedures and backup deletion timelines.

## Evidence and limits

**Original review at `839a204`.** TypeScript and Vitest with Miniflare D1 passed. Coverage was 86.48% for statements, 75.24% for branches, 90.90% for functions and 88.17% for lines.

**Follow-up on the Worker at `2b12c5a`.** The full local check passed TypeScript, markup validation and all 46 tests across eight files. Line coverage reached 88.64%. The production dependency audit (`npm audit --omit=dev`) reported no known vulnerabilities at the time of the check.

Existing controls include strict schemas, streamed body limits, parameterized queries, account-scoped revocation, hashed device credentials, encrypted OAuth tokens and daily cleanup with a configured 30-day metrics retention period.

**Scope limits.** Android source and devices, live penetration testing, production data and secrets, Cloudflare policies and GitHub branch protection were outside these checks. The dependency audit excluded development packages.

### Repository evidence

- Android contract and limits - `docs/ANDROID_API.md`, `src/routes/api.ts`, `src/middleware/rate-limit.ts`
- Portal and authentication - `src/lib/trmnl-oauth.ts`, `src/middleware/session-auth.ts`, `src/routes/trmnl.ts`
- Privacy and operations - `src/lib/http.ts`, `src/repositories/`, `src/index.ts`, `wrangler.jsonc`
- Regression coverage - `test/security-hardening.test.ts`, `test/portal-and-routes.test.ts`, `test/pairing.test.ts`, `test/markup.test.ts`, `test/sync-*.test.ts`
