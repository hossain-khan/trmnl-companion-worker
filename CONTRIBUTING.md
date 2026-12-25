# Contributing to TRMNL Companion Worker

For a security concern, follow [SECURITY.md](SECURITY.md) and report it privately. For a question about running your own instance, start with [Self-hosting](docs/SELF_HOSTING.md).

## Make a change

1. Start a branch from the latest `main` in your fork. Read [AGENTS.md](AGENTS.md) and the relevant section of the [architecture guide](docs/ARCHITECTURE.md).
2. Use Node.js 24 and run `npm ci`. The test suite uses local Miniflare D1 and synthetic fixtures. It needs no live credentials.
3. For interactive development, follow [local setup](README.md#quick-start-local). Keep preview mode local. Use synthetic summaries, names and screenshots.
4. Add a regression test for behavior changes. Update the Android API guide for contract changes, and add notable changes under Unreleased in [CHANGELOG.md](CHANGELOG.md).
5. Run `npm run check` and `npm audit --omit=dev`. For e-paper layout changes, start Docker and run `npm run test:visual`. Check generated fixture diffs before committing.

## Submit a pull request

Explain the user-visible change, how you verified it and what remains untested. Describe any configuration, migration or Android compatibility implications. Keep changes narrowly scoped so reviewers can check them independently.

Do not share personal metrics, device IDs, pairing links, credentials, private logs, D1 exports or screenshots containing real data. Keep your local instance files out of commits. Tests should use local fixtures without contacting the official Worker.

A maintainer reviews the changes and CI results before merging. The official Worker deploys from `main`. Contributors do not need deployment access. Maintainers should verify the intended deployment after a merge, including its health response and smoke checks.
