# Security policy

This policy covers the TRMNL Companion Worker, including the settings portal and Android synchronization API.

## Supported versions

Security fixes cover the current `main` branch and the [latest release](https://github.com/hossain-khan/trmnl-companion-worker/releases/latest) only. Older releases do not receive backports.

## Reporting a vulnerability

Email [security@hossain.dev](mailto:security@hossain.dev) with the subject `TRMNL Companion Worker security report`. Keep reports private. Do not post details in a public issue, pull request, discussion or CI log.

## What to include

- The affected release tag or commit, the component and whether you use the hosted service or your own deployment. For self-hosted instances, describe relevant local changes without sharing configuration files.
- A brief description of the impact, who is affected and any required permissions.
- Minimal steps using synthetic data in a local test environment, with expected and observed behavior.
- A sanitized error code or short excerpt if it helps explain the problem.

Omit health and screen time data, names, raw identifiers, credentials, tokens, cookies, pairing codes, QR images and sensitive screenshots. Remove query strings and authorization headers. Do not attach database exports, full logs or environment files.

## Coordinated disclosure

Use only systems and accounts you control or have permission to test. Stop if you encounter another person's data. Do not save or share it. Describe the exposure in general terms.

Please coordinate publication with the maintainer so there is time to assess the report, prepare a fix and notify affected operators. Keep follow-up details in the agreed private channel.
