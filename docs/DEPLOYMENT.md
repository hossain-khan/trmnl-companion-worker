# Deployment & Operations Guide

This guide describes the official service. For an independent deployment, follow [Self-hosting](SELF_HOSTING.md) with a separate Wrangler config, database and plugin.

This guide covers provisioning Cloudflare D1, connecting GitHub for auto-deployments via **Cloudflare Workers Builds**, managing secrets, and wiring the plugin URLs in the TRMNL Developer Portal.

---

## 1. One-Time Cloudflare D1 Provisioning

Create the D1 database(s) and copy each returned `database_id` into [`wrangler.jsonc`](../wrangler.jsonc) under the `DB` binding:

```bash
npx wrangler d1 create trmnl-companion-db
npx wrangler d1 create trmnl-companion-db-staging
```

Apply all pending migrations in [`migrations/`](../migrations/), including the telemetry columns and Combined dashboard preference:

```bash
npm run db:migrate:staging
npm run db:migrate:prod
```

---

## 2. Connect GitHub for Auto-Deploy (Cloudflare Workers Builds)

Connect `hossain-khan/trmnl-companion-worker` to the official Worker. Configure the Git connection and commands under **Settings > Build** in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/). These dashboard settings are separate from the runtime bindings in `wrangler.jsonc`.

| Setting | Value |
| :--- | :--- |
| **Production branch** | `main` |
| **Build command** | `npm run typecheck` *(GitHub Actions runs verification and visual checks separately in [`ci.yml`](../.github/workflows/ci.yml).)* |
| **Deploy command** | `npx wrangler d1 migrations apply trmnl-companion-db --remote && npx wrangler deploy` |

> [!TIP]
> `wrangler d1 migrations apply` is idempotent - it is a fast no-op when there are no new migration files, and automatically applies new `migrations/*.sql` files on push before deploying the Worker.

Protect `main` with a pull request requirement and require the **Typecheck, Markup Check & Coverage** check before merge. Keep the command that applies production migrations in the production deploy settings. Use separate bindings and credentials if you enable preview builds that need persistent data.

### Optional Staging Branch Deploy
If you want a separate auto-deploying staging Worker, connect a second Worker to the same repo using a `staging` branch with:
- **Deploy command:** `npx wrangler d1 migrations apply trmnl-companion-db-staging --env staging --remote && npx wrangler deploy --env staging`

---

## 3. Configure Worker Secrets

Add these 4 secrets in **Cloudflare Dashboard → Worker → Settings → Variables and Secrets** (Type: **Secret**), or via CLI:

```bash
# Production
npx wrangler secret put TRMNL_CLIENT_ID
npx wrangler secret put TRMNL_CLIENT_SECRET
openssl rand -base64 32 | npx wrangler secret put SESSION_SECRET
openssl rand -base64 32 | npx wrangler secret put TOKEN_ENCRYPTION_KEY

# Staging (if used)
npx wrangler secret put TRMNL_CLIENT_ID --env staging
npx wrangler secret put TRMNL_CLIENT_SECRET --env staging
openssl rand -base64 32 | npx wrangler secret put SESSION_SECRET --env staging
openssl rand -base64 32 | npx wrangler secret put TOKEN_ENCRYPTION_KEY --env staging
```

### Secret Backup & Rotation Policy

Never commit any secret to Git (only store in Cloudflare Secrets; use `.dev.vars` locally, which is gitignored).

| Secret | Back up in password manager? | Impact if lost or rotated |
| :--- | :--- | :--- |
| `TRMNL_CLIENT_ID` | **No** | Always retrievable from the TRMNL Developer Portal. |
| `TRMNL_CLIENT_SECRET` | **No** | Managed and rotatable in the TRMNL Developer Portal. |
| `SESSION_SECRET` | **No** | Safe to regenerate anytime. Only invalidates active 30-min `/portal` browser sessions (users simply reopen plugin settings from TRMNL). |
| `TOKEN_ENCRYPTION_KEY` | **Yes** | Encrypts `accounts.access_token_enc` (AES-256-GCM, 32 raw bytes base64-encoded). Because lookups use `access_token_hash`, `/markup` and Android sync continue working if rotated, but previously encrypted TRMNL OAuth tokens cannot be decrypted without the original key (existing users would need to reinstall the plugin if outbound TRMNL API calls are added later). |

---

## 4. TRMNL Developer Portal URLs

Production custom domain: **`https://companion.trmnl.us`**

Register these endpoints in your TRMNL 3P Plugin configuration:

| TRMNL Setting | Endpoint |
| :--- | :--- |
| **Installation URL** | `https://companion.trmnl.us/install` |
| **Installation Success Webhook** | `https://companion.trmnl.us/webhook/installed` |
| **Plugin Management URL** | `https://companion.trmnl.us/manage` *(no query string)* |
| **Plugin Markup URL** | `https://companion.trmnl.us/markup` |
| **Uninstallation Webhook** | `https://companion.trmnl.us/webhook/uninstalled` |
| **Knowledge Base / Docs URL** | `https://companion.trmnl.us/docs` |

---

## 5. Smoke-Test After Deploy

```bash
npm run smoke -- https://companion.trmnl.us
curl -fsS https://companion.trmnl.us/healthz
```

Expect 12 passing smoke checks. Confirm `ok: true` and compare `version` and `commit` with the intended deployment. If no Git SHA is supplied, `commit` can identify the Cloudflare Worker version instead. The smoke checks cover public endpoints and rejection of invalid requests. Use the [end-to-end checklist](GOING_LIVE.md#2-end-to-end-verification-checklist) for authenticated testing.
