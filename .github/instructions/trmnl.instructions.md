---
applyTo: "**"
---

# TRMNL Companion Worker - Copilot & Agent Instructions

Before modifying e-paper views in `src/views/` or routes in `src/routes/`, read `AGENTS.md`, `docs/ARCHITECTURE.md`, and `.claude/skills/trmnl/references/framework_v3_guide.md`.

Key rules:
- **Views (`src/views/*.ts`) & Framework 3.4**: No `<style>` blocks, no inline `style="..."` attributes (except `.fill` width on `.progress-bar`), no emojis, and no `<div class="view">` wrapper. Every rendered layout must start with `<div class="layout ...">`.
- **Copy & Terminology**: Always use `e-paper` (never `e-ink` / `E-Ink`) and normal ASCII hyphens `-` (never em-dashes) across UI copy, docs, comments, and code.
- **3P OAuth & Webhooks (`src/routes/trmnl.ts`)**: Exchange `code` before redirecting on `/install`, handle HTTP 200 `{ error: true }`, verify RS256 JWKS (`sub`, `aud`, `exp`) on `/manage`, respond within 10s with all 4 layouts on `/markup`, and keep webhooks idempotent with minimal PII.
- **Security & D1**: Never store plaintext tokens or pairing codes in D1 (`access_token_hash` + AES-256-GCM `access_token_enc` for TRMNL tokens; SHA-256 hex only for pairing codes and Android Bearer tokens). Keep `Referrer-Policy: same-origin` and `ALLOW_DEV_PREVIEW` strictly gated to `ENVIRONMENT !== "production"`.
- **Keep visual fixtures & `tests/plugin_spec.rb` in sync**: Whenever you change `src/views/*.ts` or `src/views/preview-sample.ts`, run `npm run check:markup` (regenerates `tests/fixtures/markup-scenarios.json`) and update `tests/plugin_spec.rb` if scenarios change.
- **Verify**: Always run `npm run check` (`typecheck` + `check:markup` + `test:coverage`) and `npm run test:visual` (`trmnlp test`) after view changes.
