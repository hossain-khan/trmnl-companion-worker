# trmnl-companion-worker

Standalone Cloudflare Worker (Hono + TypeScript + D1) deployed at **`https://companion.trmnl.us`**, powering:
- The **TRMNL Companion** Android app QR pairing & telemetry ingest API (`/api/v1/*`)
- The **TRMNL 3P Native Plugin** OAuth2 lifecycle (`/install`, `/webhook/installed`, `/manage`, `/markup`, `/webhook/uninstalled`) and settings portal (`/portal`)

## Run your own instance

Follow the [self-hosting guide](docs/SELF_HOSTING.md) to provision your own Cloudflare Worker, D1 database and TRMNL plugin using the [example configuration](wrangler.self-hosted.example.json). Verify that your Android build supports custom servers before pairing. Independent end-to-end device testing is still pending.

For local development, see [Contributing](CONTRIBUTING.md). Report security concerns privately through [SECURITY.md](SECURITY.md).

## Quick Start (Local)

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in local secrets (enables ALLOW_DEV_PREVIEW=true)
npm run db:migrate:local
npm run check                    # typecheck + check:markup + test:coverage (Miniflare D1)
npm run dev                      # http://127.0.0.1:8787
```

### Local E-Paper Preview & Visual Tests (`trmnlp`)
```bash
npm run simulate                 # Smoke-test local /markup latency & keys (requires `npm run dev`)
npm run serve                    # Live e-paper preview via trmnlp (requires `npm run dev`)
npm run test:visual              # Headless Chromium visual tests across OG/v2/Frame + dark mode
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - System context, Mermaid sequence & ER diagrams, request pipeline, security/crypto model, and retention lifecycle.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) - D1 provisioning, Cloudflare Workers Builds (GitHub auto-deploy), secrets policy, and TRMNL Developer Portal URLs.
- [docs/ANDROID_API.md](docs/ANDROID_API.md) - Full Android Companion API contract, QR deep-link format, strict JSON schemas, error handling, and Kotlinx Serialization DTOs.

## Endpoints

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /healthz` | Public | Liveness check (`{ "ok": true }`) |
| `GET /docs` | Public | TRMNL plugin Knowledge Base page |
| `GET /install` | TRMNL OAuth2 | Exchanges `code` for `access_token`, redirects to callback |
| `POST /webhook/installed` | TRMNL Bearer | Links `user.uuid`, `plugin_setting_id`, and `timezone` |
| `GET /manage` | TRMNL RS256 JWT | Verifies JWKS JWT, sets HttpOnly session cookie, redirects to `/portal` |
| `GET /portal` | Session cookie | Settings, goals, paired devices, inline SVG QR code |
| `POST /portal/settings` | Session + CSRF | Saves display mode, Combined dashboard style, and goals |
| `POST /portal/pair-code` | Session + CSRF | Generates single-use 8-char code (SHA-256 hashed) + inline SVG QR |
| `POST /portal/devices/:id/revoke` | Session + CSRF | Revokes a paired Android device |
| `POST /portal/data/delete` | Session + CSRF | Wipes synced metrics & devices without uninstalling the plugin |
| `POST /markup` | TRMNL Bearer | Returns 4 responsive e-paper layouts (`markup`, `half_h`, `half_v`, `quadrant`) |
| `POST /webhook/uninstalled` | TRMNL Bearer | Cascades full account & data deletion (`POST /uninstall` also supported) |
| `POST /api/v1/pair` | Pairing code | Atomically exchanges code (`10/min` per IP) → `{ deviceId, ingestToken }` |
| `POST /api/v1/health/sync` | Device Bearer | Upserts Health Connect snapshot (`<= 4 KB`, `20/hr` per device, 30d prune) |
| `POST /api/v1/screen-time/sync` | Device Bearer | Upserts Screen Time snapshot (`<= 2 KB`, `20/hr` per device, 30d prune) |
| `DELETE /api/v1/devices/:id` | Session + CSRF | JSON API to revoke a device scoped to the caller's account |

## License

The TRMNL Companion Worker source code is licensed under the [Apache License 2.0](LICENSE).

Third-party libraries, reference materials, logos and badges remain subject to their respective licenses and usage terms.
