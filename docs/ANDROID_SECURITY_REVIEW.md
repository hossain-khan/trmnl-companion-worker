# Android Companion security review

**TRMNL Companion Worker** | 25 December 2026 | v0.5.0 | Commit `839a204`

> **Keep pairing and sync reachable over public HTTPS.** A user should be able to pair once and keep syncing when their phone moves between Wi-Fi, mobile data and a VPN. Authenticate each sync with the device token. Keep interactive sign-in and browser protections on the management portal.

The Worker already supports this model. The first priorities are to verify where the Android app sends data, how it stores credentials and how the portal validates short-lived sign-in tokens. The review covers Worker source and local tests. Android and production checks remain open.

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

**SA-09 · Require management token expiration** · Worker

The verifier checks RS256, audience and subject. It checks expiration when supplied but does not require the claim. Require `exp`, confirm the issuer's timing contract and test missing and expired claims. [TRMNL documents a two-minute lifetime](https://docs.trmnl.com/go/plugin-marketplace/plugin-management-flow). This change concerns portal entry only.

### Medium priority

| ID | Area | Recommended action |
|---|---|---|
| SA-08 | Production domains | The configuration enables workers.dev and version URLs. Inventory active hostnames and access policies. Disable unused routes or restrict preview access while retaining the public Android API. [Cloudflare describes how version URLs share resources](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/). |
| SA-10 | Browser requests | Define how to handle missing origin metadata on session-authenticated changes. Test legitimate browser submissions and consider session-bound CSRF tokens for data deletion. |
| SA-11 | Session cookies | The Secure flag follows the request scheme. Enforce HTTPS and Secure cookies in production while preserving local development. |
| SA-12 | Dashboard privacy | Set `Cache-Control: no-store` on personalized markup and check any application-managed caches separately. See [OWASP guidance on sensitive responses](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html). |
| SA-13 | Log privacy | Review the need for stable hashed device IDs and sync categories. Limit access and retention. Confirm external logs omit credentials, query parameters and personal metrics. |
| SA-14 | Health data | Metrics are stored as database fields. Review administrator access, backup retention and deletion guarantees before deciding whether field-level encryption is warranted. |
| SA-15 | Regression coverage | Add native-client tests without browser headers, shared rate-limit tests and end-to-end revocation checks. Include tests for management token expiration and portal-only actions. |

## Release checks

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

**Local verification passed.** TypeScript and Vitest with Miniflare D1 passed at the reviewed commit. Coverage was 86.48% for statements, 75.24% for branches, 90.90% for functions and 88.17% for lines. These figures describe the full suite.

Existing controls include strict schemas, streamed body limits, parameterized queries, account-scoped revocation, hashed device credentials, encrypted OAuth tokens and daily cleanup with a configured 30-day metrics retention period.

**Scope limits.** The review did not include Android source, device testing, live penetration testing, production D1 data, secrets, Cloudflare dashboard policies or a dependency advisory scan. Production readiness remains unverified.

### Repository evidence

- Android contract and limits - `docs/ANDROID_API.md`, `src/routes/api.ts`, `src/middleware/rate-limit.ts`
- Portal and authentication - `src/lib/trmnl-oauth.ts`, `src/middleware/session-auth.ts`, `src/routes/trmnl.ts`
- Privacy and operations - `src/lib/http.ts`, `src/repositories/`, `src/index.ts`, `wrangler.jsonc`
- Regression coverage - `test/security-hardening.test.ts`, `test/portal-and-routes.test.ts`, `test/pairing.test.ts`, `test/sync-*.test.ts`
