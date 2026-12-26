# Self-host TRMNL Companion

Run the Worker, settings portal and D1 database in your own Cloudflare account. You register a separate TRMNL plugin and keep your own credentials. TRMNL still handles installation and receives dashboard markup to render on the display.

> **Use a compatible Android build.** The [Android 0.5.1 release](https://github.com/hossain-khan/trmnl-android-companion/releases/tag/0.5.1) includes custom server pairing with confirmation before the app sends a code. Older builds may behave differently. For manual entry, set your own gateway URL before pairing because the app defaults to the official service. Use the end-to-end checklist to verify your deployment with synthetic data.

## 1. Choose your address

You need a Cloudflare account with Workers and D1, a TRMNL account with [Developer Edition for plugin creation](https://docs.trmnl.com/go/plugin-marketplace/plugin-creation), a supported Node.js version from [`package.json`](../package.json), npm and OpenSSL. Use a checkout containing [the example config](../wrangler.self-hosted.example.json). Earlier releases may lack it.

Choose a new Worker name, a new D1 database name and a public HTTPS origin. The examples use `my-companion`, `my-companion-db` and `https://my-companion.example`. Replace all three. The simplest address is `https://my-companion.<your-workers-subdomain>.workers.dev`. Check the subdomain in your Cloudflare dashboard. A custom domain works too.

Run these commands from the repository root in a POSIX shell.

```sh
npm ci
npm run check
cp -n wrangler.self-hosted.example.json wrangler.self-hosted.json
npx wrangler login
npx wrangler whoami
```

Confirm the intended Cloudflare account. If you have several, set `CLOUDFLARE_ACCOUNT_ID` for this shell. The local config and secrets file below are ignored by Git.

**Keep the explicit config flag on every deployment and database command.** The checked-in `wrangler.jsonc`, `npm run deploy` and `npm run db:migrate:prod` target the official project. Leave those settings alone.

## 2. Create your database

In `wrangler.self-hosted.json`, edit `name`, `d1_databases[0].database_name` and `vars.PUBLIC_ORIGIN`. Use a bare HTTPS origin without credentials, path, query or fragment. The Worker uses this origin for public page metadata, QR codes and Android links. It does not create a DNS record.

```sh
npx wrangler d1 create my-companion-db --config wrangler.self-hosted.json --update-config=false
```

Copy the new database UUID into `d1_databases[0].database_id`. Keep the binding named `DB`. Leave `TRMNL_BASE_URL` pointing to `https://trmnl.com` for OAuth and signing keys. Keep production mode, the `trmnlcompanion` scheme, preview URLs off and invocation logs disabled. The supplied defaults match the UI's 30-day retention and 10-minute pairing codes.

Validate the bundle and migrations locally before changing your remote database.

```sh
npx wrangler deploy --config wrangler.self-hosted.json --dry-run
npx wrangler d1 migrations apply DB --config wrangler.self-hosted.json --local
npx wrangler dev --config wrangler.self-hosted.json --local --port 8787
```

In a second terminal run `npm run smoke -- http://127.0.0.1:8787`. Expect 12 passing checks. Stop the local server with Ctrl+C. This tests public routes and rejection of invalid requests. It does not verify OAuth, successful pairing or a real display.

## 3. Register your plugin

[Create your own TRMNL plugin](https://trmnl.com/plugins/my/new). Use your chosen origin in every field, including the webhook addresses. Do not append JWTs or query parameters.

| TRMNL setting | Example URL |
|---|---|
| Installation URL | `https://my-companion.example/install` |
| Installation success webhook | `https://my-companion.example/webhook/installed` |
| Plugin management URL | `https://my-companion.example/manage` |
| Plugin markup URL | `https://my-companion.example/markup` |
| Uninstallation webhook | `https://my-companion.example/webhook/uninstalled` |
| Knowledge base | `https://my-companion.example/docs` |

Keep the plugin private while testing. Record its client ID and secret in a password manager. The client ID is the audience for management tokens. Use separate credentials and a separate database for any staging instance.

## 4. Set secrets and deploy

Generate two independent values locally. Save them securely. Do not paste secrets into shell arguments, commits, issue reports or screenshots.

```sh
openssl rand -base64 32  # SESSION_SECRET
openssl rand -base64 32  # TOKEN_ENCRYPTION_KEY
```

Create a private file named `.self-hosted.secrets.json` in the repository root using a local editor. Replace every placeholder. Use a fresh file with owner-only permissions, for example `chmod 600 .self-hosted.secrets.json` on macOS or Linux.

```json
{
  "TRMNL_CLIENT_ID": "your plugin client ID",
  "TRMNL_CLIENT_SECRET": "your plugin secret",
  "SESSION_SECRET": "first generated value",
  "TOKEN_ENCRYPTION_KEY": "second generated value"
}
```

The encryption key must decode to exactly 32 bytes. Back it up securely. Replacing it without migrating encrypted records can make existing OAuth tokens unreadable. Never upload the development `.dev.vars` file.

Check the account and database again, then apply all migrations and deploy with [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

```sh
npx wrangler d1 migrations list DB --config wrangler.self-hosted.json --remote
npx wrangler d1 migrations apply DB --config wrangler.self-hosted.json --remote
npx wrangler deploy --config wrangler.self-hosted.json --secrets-file .self-hosted.secrets.json
```

If using a custom domain, attach it in the Worker's **Settings > Domains & Routes** and verify HTTPS before installing the plugin. Review alternate hostnames and disable `workers_dev` in your local config on subsequent deployments if you only use a custom domain. Keep the Android endpoints and TRMNL callbacks reachable without interactive login challenges.

## 5. Verify your instance

```sh
# Replace the example with the exact origin you configured.
ORIGIN=https://my-companion.example
curl -fsS "$ORIGIN/healthz"
npm run smoke -- "$ORIGIN"
```

Confirm the printed target is yours and `ok` is true. The health response includes the package version. The commit field may fall back to a Cloudflare version identifier.

The smoke script prefers an explicit argument, then `SMOKE_BASE_URL`, then the local config's `PUBLIC_ORIGIN`. Without a local config or override it targets the official service. It does not follow redirects. Prefer an explicit URL, especially in CI.

### End-to-end acceptance checklist

Use a disposable installation and synthetic summaries. Do not use another person's health data.

- [ ] Open `/` and `/docs`. Confirm canonical links and social images use your hostname.
- [ ] Install your own plugin. Open its settings from TRMNL and verify the signed portal opens on your origin. Change a display preference, wait for **Saved**, then reload to confirm it persisted.
- [ ] Generate a QR code. Check that the pairing page offers **Back to Settings**. Verify the Android app shows your exact HTTPS origin before confirmation. Cancel once and confirm no code was sent. Then pair and verify the device appears in the portal.
- [ ] Send synthetic health and screen time summaries. Verify the dashboard renders the expected values. Check the client's destination without logging tokens or payloads. No request in this flow should go to the official Companion Worker.
- [ ] Revoke the test device. Both sync routes should return 401 for that device. The app should stop syncing.
- [ ] On the disposable account only, verify that deleting synced data keeps the installation, then uninstall and confirm the account is removed.

See the [Android API contract](ANDROID_API.md) for JSON fields, limits and retry handling. Both sync routes share 20 requests per device per hour.

## Operations and upgrades

Tell users who operates the instance, how to contact you, where summaries are stored and how retention and backups work. Limit dashboard and database access. Review external logs for sensitive URLs. The daily cleanup runs at 04:00 UTC. Disabling a metric stops future uploads but does not erase older values.

Before upgrading, record the current Worker version and check your D1 recovery options. Review the [changelog](../CHANGELOG.md), new migrations and differences between the example and your local config. Keep your keys and database binding. Run the local checks on the target revision, then use these commands.

```sh
npm ci
npm run check
npx wrangler deploy --config wrangler.self-hosted.json --dry-run
npx wrangler d1 migrations list DB --config wrangler.self-hosted.json --remote
npx wrangler d1 migrations apply DB --config wrangler.self-hosted.json --remote
npx wrangler deploy --config wrangler.self-hosted.json
npm run smoke -- "$ORIGIN"
```

Set `ORIGIN` again if you opened a new shell. Existing Worker secrets persist across normal deployments. Rolling back code does not roll back D1. Check schema compatibility before reverting. Consult [D1 migration commands](https://developers.cloudflare.com/d1/cli-commands/) and [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) for platform details.

| Symptom | First check |
|---|---|
| 500 on the landing page | Verify `PUBLIC_ORIGIN` is an HTTPS origin with no path. |
| Missing table or binding | Verify the account, DB UUID and remote migrations. Local migrations do not change the remote database. |
| Manage returns 403 | Reopen Manage from your own plugin for a fresh token. Check its client ID and management URL. |
| QR goes to the wrong host | Stop pairing. Compare the deployed public origin, plugin URLs and the Android build's custom-server support. |
| Smoke reports a redirect or challenge | Use the final HTTPS origin and check access policies for native and webhook routes. |
