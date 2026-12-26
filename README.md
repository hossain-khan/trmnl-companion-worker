<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/assets/github-readme-banner/gateway-readme-banner-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="public/assets/github-readme-banner/gateway-readme-banner-light.png" />
  <img alt="TRMNL Companion API Gateway" src="public/assets/github-readme-banner/gateway-readme-banner-dark.png" />
</picture>

# TRMNL Companion Plugin

Cloudflare Worker (Hono + TypeScript + D1) deployed at **`https://companion.trmnl.us`**, powering:
- The **TRMNL Companion** Android app pairing and privacy-first telemetry sync
- The **TRMNL 3P Native Plugin** settings portal and responsive e-paper dashboard rendering

## Run your own instance

Follow the [self-hosting guide](docs/SELF_HOSTING.md) to provision your own Cloudflare Worker, D1 database, and TRMNL plugin using the [example configuration](wrangler.self-hosted.example.json). Verify that your Android build supports custom servers before pairing.

For local development, see [Contributing](CONTRIBUTING.md). Report security concerns privately through [SECURITY.md](SECURITY.md).

## Quick Start (Local)

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in local secrets (enables ALLOW_DEV_PREVIEW=true)
npm run db:migrate:local
npm run check                    # typecheck + check:markup + test:coverage
npm run dev                      # http://127.0.0.1:8787
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - System overview, TRMNL lifecycle, endpoints, diagrams, security model, and data retention.
- [docs/ANDROID_API.md](docs/ANDROID_API.md) - Android Companion API contract, QR deep-link format, JSON schemas, and Kotlin DTOs.
- [docs/SELF_HOSTING.md](docs/SELF_HOSTING.md) - Provisioning and running an independent Cloudflare Worker instance.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) - D1 setup, Cloudflare Workers Builds auto-deploy, secrets policy, and TRMNL Developer Portal URLs.
- [CHANGELOG.md](CHANGELOG.md) - Release history.

## License

The TRMNL Companion Worker source code is licensed under the [Apache License 2.0](LICENSE).

Third-party libraries, reference materials, logos and badges remain subject to their respective licenses and usage terms.
