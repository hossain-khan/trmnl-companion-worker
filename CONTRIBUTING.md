# Contributing to TRMNL Companion Worker

**Start with an issue.** Only repository collaborators can currently open pull requests. We welcome bug reports, feature ideas and documentation suggestions from anyone who can access the repository.

For security concerns, skip the public issue and report privately through [SECURITY.md](SECURITY.md). For help running your own instance, start with [Self-hosting](docs/SELF_HOSTING.md).

## Discuss the change first

1. [Search existing issues](https://github.com/hossain-khan/trmnl-companion-worker/issues). If someone has already raised the same topic, join that discussion. Otherwise, [open an issue](https://github.com/hossain-khan/trmnl-companion-worker/issues/new/choose).
2. Describe the problem, who it affects and what a successful change would look like. If you'd like to implement it, say so and outline your approach. Use synthetic examples and omit credentials, pairing links and personal data.
3. Wait for a maintainer to confirm the scope and how to submit the change before starting implementation. A maintainer may open pull request creation more broadly or invite you as a collaborator. If you already have access, agree on the scope in the issue first.

## Make a change

1. Once the maintainer confirms the submission path, create a branch from the latest `main` in your fork or the repository, depending on your access. Read [AGENTS.md](AGENTS.md) and the relevant section of the [architecture guide](docs/ARCHITECTURE.md).
2. Use a Node.js version supported by [`package.json`](package.json) and run `npm ci`. The test suite uses local Miniflare D1 and synthetic fixtures. It needs no live credentials.
3. For interactive development, follow [local setup](README.md#quick-start-local). Keep preview mode local. Use synthetic summaries, names and screenshots.
4. Add a regression test for behavior changes. Update the Android API guide for contract changes, and add notable changes under Unreleased in [CHANGELOG.md](CHANGELOG.md).
5. Run `npm run check` and `npm audit --omit=dev`. For e-paper layout changes, start Docker and run `npm run test:visual`. If the rendered dashboards change, follow the [layout audit instructions](docs/layout-audit/README.md) and refresh any matching website previews in [`public/assets/dashboards/`](public/assets/dashboards/). The render script updates the gallery PNGs. Convert the affected light and dark previews to WebP separately. Check generated fixture diffs before committing.

For changes to portal markup or browser scripts, run `npx playwright-core install chromium` once, then `npm run test:portal-browser`. The suite starts its own loopback Worker and disposable D1 database with synthetic fixtures. Set `PORTAL_CHROMIUM_PATH` to use an existing Chromium or Chrome executable. On Linux, use `npx playwright-core install --with-deps chromium` if system dependencies are missing.

## Submit a pull request

Link the issue where you agreed on the change. Explain the user-visible change, how you verified it and what remains untested. Describe any configuration, migration or Android compatibility implications. Keep the pull request focused on the agreed scope.

Do not share personal metrics, device IDs, pairing links, credentials, private logs, D1 exports or screenshots containing real data. Keep your local instance files out of commits. Tests should use local fixtures without contacting the official Worker.

A maintainer reviews the changes and CI results before merging. The official Worker deploys from `main`. Contributors do not need deployment access. Maintainers should verify the intended deployment after a merge, including its health response and smoke checks.
