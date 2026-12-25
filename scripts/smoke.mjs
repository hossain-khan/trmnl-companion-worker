#!/usr/bin/env node

/**
 * Non-destructive live smoke test for trmnl-companion-worker.
 * Usage:
 *   npm run smoke  (local self-hosted config if present, otherwise official)
 *   node scripts/smoke.mjs https://your-staging-url.example
 */

import { existsSync, readFileSync } from "node:fs";

function defaultOrigin() {
  const config = new URL("../wrangler.self-hosted.json", import.meta.url);
  if (!existsSync(config)) return "https://companion.trmnl.us";

  const origin = JSON.parse(readFileSync(config, "utf8")).vars?.PUBLIC_ORIGIN;
  if (!origin || new URL(origin).hostname === "my-companion.example") {
    throw new Error("Set PUBLIC_ORIGIN in wrangler.self-hosted.json before running smoke checks.");
  }
  return origin;
}

const target = new URL(process.argv[2] ?? process.env.SMOKE_BASE_URL ?? defaultOrigin());
const localHttp = target.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
if ((!localHttp && target.protocol !== "https:") || target.href !== `${target.origin}/`) {
  throw new Error("Provide an HTTPS origin or local HTTP origin without credentials, path, query or fragment.");
}
const baseUrl = target.origin;
const userAgent = "TRMNL-Companion-Smoke/1.0";

const checks = [
  {
    label: "GET /healthz",
    expected: 200,
    method: "GET",
    path: "/healthz",
    expectJson: (data) => data?.ok === true && typeof data?.version === "string",
  },
  { label: "GET / (landing)", expected: 200, method: "GET", path: "/" },
  { label: "GET /docs", expected: 200, method: "GET", path: "/docs" },
  { label: "GET /portal (no cookie)", expected: 401, method: "GET", path: "/portal" },
  {
    label: "GET /install (bad callback origin)",
    expected: 400,
    method: "GET",
    path: "/install?code=test&installation_callback_url=https%3A%2F%2Fevil.example%2Fplugin_settings%2Fnew",
    expectCacheControl: "no-store",
  },
  {
    label: "POST /webhook/installed (no auth)",
    expected: 401,
    method: "POST",
    path: "/webhook/installed",
  },
  {
    label: "POST /webhook/uninstalled (no auth)",
    expected: 401,
    method: "POST",
    path: "/webhook/uninstalled",
  },
  {
    label: "POST /uninstall (removed alias)",
    expected: 404,
    method: "POST",
    path: "/uninstall",
  },
  { label: "POST /markup (no auth)", expected: 401, method: "POST", path: "/markup" },
  {
    label: "POST /api/v1/pair (bad code)",
    expected: 400,
    method: "POST",
    path: "/api/v1/pair",
    body: JSON.stringify({ code: "BAD0-CODE", deviceName: "Smoke Test" }),
    expectCacheControl: "no-store",
  },
  {
    label: "POST /api/v1/health/sync (no auth)",
    expected: 401,
    method: "POST",
    path: "/api/v1/health/sync",
  },
  {
    label: "POST /api/v1/screen-time/sync (no auth)",
    expected: 401,
    method: "POST",
    path: "/api/v1/screen-time/sync",
  },
];

let failures = 0;
console.log(`Running live smoke test against ${baseUrl}\n`);

for (const check of checks) {
  const headers = { "User-Agent": userAgent };
  if (check.body) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${check.path}`, {
    method: check.method,
    headers,
    body: check.body,
    redirect: "manual",
  });

  const errors = [];
  if (res.status !== check.expected) {
    errors.push(`status ${res.status} != ${check.expected}`);
  }
  if (check.expectCacheControl) {
    const cc = res.headers.get("cache-control");
    if (cc !== check.expectCacheControl) {
      errors.push(`cache-control "${cc}" != "${check.expectCacheControl}"`);
    }
  }

  let detail = "";
  if (check.expectJson) {
    const text = await res.text();
    try {
      const json = JSON.parse(text);
      if (!check.expectJson(json)) {
        errors.push(`unexpected JSON payload: ${text}`);
      } else {
        detail = ` -> ${text}`;
      }
    } catch {
      errors.push(`invalid JSON: ${text}`);
    }
  }

  if (errors.length === 0) {
    console.log(`PASS [${res.status}] ${check.label}${detail}`);
  } else {
    failures += 1;
    console.error(`FAIL [${res.status}] ${check.label}: ${errors.join("; ")}`);
  }
}

console.log(`\n${checks.length - failures}/${checks.length} checks passed.`);
if (failures > 0) {
  process.exit(1);
}
