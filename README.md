# trmnl-companion-worker

Standalone Cloudflare Worker (Hono + TypeScript + D1) powering:
- The **TRMNL Companion** Android app QR pairing & telemetry ingest API (`/api/v1/*`)
- The **TRMNL 3P Native Plugin** OAuth2 lifecycle (`/install`, `/webhook/installed`, `/manage`, `/markup`, `/webhook/uninstalled`) and settings portal (`/portal`)

## Quick Start (Local)

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in local secrets
npm run db:migrate:local
npm run check                    # tsc --noEmit && vitest run (Miniflare D1)
npm run dev                      # http://127.0.0.1:8787
```

## Production & Staging Provisioning (One-Time)

1. **Create D1 databases** and paste the returned `database_id` values into `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create trmnl-companion-db
   npx wrangler d1 create trmnl-companion-db-staging
   ```
2. **Apply D1 migrations:**
   ```bash
   npm run db:migrate:staging
   npm run db:migrate:prod
   ```
3. **Set Worker secrets** (for both staging `--env staging` and production):
   ```bash
   npx wrangler secret put TRMNL_CLIENT_ID
   npx wrangler secret put TRMNL_CLIENT_SECRET
   npx wrangler secret put SESSION_SECRET         # openssl rand -base64 32
   npx wrangler secret put TOKEN_ENCRYPTION_KEY   # openssl rand -base64 32 (32 raw bytes)
   ```
4. **Deploy:**
   ```bash
   npm run deploy:staging
   npm run deploy
   ```

## Endpoints

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /healthz` | Public | Liveness check (`{ "ok": true }`) |
| `GET /docs` | Public | TRMNL plugin Knowledge Base page |
| `GET /install` | TRMNL OAuth2 | Exchanges `code` for `access_token`, redirects to callback |
| `POST /webhook/installed` | TRMNL Bearer | Links `user.uuid`, `plugin_setting_id`, and `timezone` |
| `GET /manage` | TRMNL RS256 JWT | Verifies JWKS JWT, sets HttpOnly session cookie, redirects to `/portal` |
| `GET /portal` | Session cookie | Settings, goals, paired devices, inline SVG QR code |
| `POST /portal/settings` | Session + CSRF | Saves display mode (`health` / `screen_time` / `combined`) & goals |
| `POST /portal/pair-code` | Session + CSRF | Generates single-use 8-char code (SHA-256 hashed) + inline SVG QR |
| `POST /portal/devices/:id/revoke` | Session + CSRF | Revokes a paired Android device |
| `POST /portal/data/delete` | Session + CSRF | Wipes synced metrics & devices without uninstalling the plugin |
| `POST /markup` | TRMNL Bearer | Returns 4 responsive e-ink layouts (`markup`, `half_h`, `half_v`, `quadrant`) |
| `POST /webhook/uninstalled` | TRMNL Bearer | Cascades full account & data deletion (`POST /uninstall` also supported) |
| `POST /api/v1/pair` | Pairing code | Atomically exchanges code (`10/min` per IP) → `{ deviceId, ingestToken }` |
| `POST /api/v1/health/sync` | Device Bearer | Upserts Health Connect snapshot (`<= 4 KB`, `20/hr` per device, 30d prune) |
| `POST /api/v1/screen-time/sync` | Device Bearer | Upserts Screen Time snapshot (`<= 2 KB`, `20/hr` per device, 30d prune) |
| `DELETE /api/v1/devices/:id` | Session + CSRF | JSON API to revoke a device scoped to the caller's account |
