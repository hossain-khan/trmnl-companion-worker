# Open-source readiness

**TRMNL Companion Worker** | 25 December 2026 | Reviewed at `224fcb1`

> **Keep running the official service. Publish the code after the five checks below.** Self-hosting can follow once a second operator can pair a phone, sync data and revoke it without using your Worker.

| Decision | Recommendation |
|---|---|
| Publish the repository today? | **Wait.** There is no root license, and the history and privacy reviews are incomplete. |
| Can users keep their current setup? | **Yes.** Keep the official plugin and `companion.trmnl.us` running as they are. |
| Can anyone run their own instance? | **Needs testing.** The Worker includes its origin in the QR code. Android support for other origins is unverified. |

## Before going public

Complete these checks before changing GitHub visibility. Start with the history review because it determines which repository to publish.

- [ ] **Review Git history.** Scan all branches and tags for secrets with a tool such as Gitleaks. Revoke or rotate any exposed credentials and remove sensitive material before publishing.
- [ ] **Review public content.** Check issues, PRs, Actions logs, artifacts, fixtures and screenshots for personal metrics, QR codes and private details. [GitHub makes Actions history and logs public](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).
- [ ] **Check redistribution rights.** Review the TRMNL and Google Play badges, screenshots and bundled reference materials. Preserve required notices and replace anything you cannot redistribute.
- [ ] **Choose a license.** Add a root `LICENSE` and identify it in the README. Consider Apache-2.0 for permissive reuse or AGPL-3.0 if sharing modifications with network users matters. See [GitHub's licensing guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
- [ ] **Protect production.** Require review and passing CI on `main`. Verify that untrusted PRs cannot access production credentials or deploy to the live Worker. Check Cloudflare Builds separately from GitHub Actions.

**Publication decision.** Keep the existing repository if the review clears its history. If sensitive history is difficult to remove, publish a reviewed snapshot in a new repository. Rotate exposed credentials either way.

## Before offering self-hosting

Each operator needs their own Cloudflare account, Worker, D1 database, HTTPS address, secrets and TRMNL plugin. The [TRMNL plugin creation guide](https://docs.trmnl.com/go/plugin-marketplace/plugin-creation) lists Developer Edition as a prerequisite. This is a constraint on independent deployment.

- [ ] **Provide a configuration template.** Use placeholders for Worker names and D1 IDs in the example. Explain how to create the database and apply migrations. Keep the official deployment working.
- [ ] **Remove assumptions about the official host.** Configure page metadata in `src/routes/healthcheck.ts` and point `scripts/smoke.mjs` at the operator's URL. Confirm a self-hosted smoke test contacts only that instance.
- [ ] **Document independent credentials.** In `docs/SELF_HOSTING.md`, show how to register a plugin, configure callback URLs and generate fresh session and encryption keys. Never distribute official credentials.
- [ ] **Verify Android consent.** Keep the official server as the default. Show the exact custom HTTPS origin and get approval before sending a code or data. Bind credentials to that origin and require fresh pairing when switching.
- [ ] **Test a clean deployment.** Use a separate account and synthetic data. Install, pair, sync both sources, render the dashboard, revoke the phone and test deletion. Confirm the official Worker receives no requests or data from this flow.

### Who controls the data?

| Question | Official service | Self-hosted service |
|---|---|---|
| Who runs and pays for the Worker? | Official maintainer | Independent operator |
| Where do synced summaries go? | Official D1 database | Operator's D1 database |
| Who sets retention and manages backups? | Official maintainer | Independent operator |

Tell users who operates their chosen server and how to request deletion. A custom server can be run by someone other than the phone owner.

## Maintenance

- [ ] Add `SECURITY.md` and a private reporting channel so users can report sensitive issues without posting them publicly.
- [ ] Enable dependency alerts and document the contribution review process.
- [ ] Publish Worker upgrade steps, migration instructions and compatible Android versions.

**Review limits.** This checklist reflects repository inspection and the deployment guide. A full history scan, rights review, production settings review, Android source review and independent deployment test remain outstanding. No license has been selected.
