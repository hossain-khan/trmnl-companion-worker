import { env } from "cloudflare:test";
import { generateKeyPair, SignJWT } from "jose";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { getClientIpHash } from "../src/middleware/rate-limit.js";
import { upsertHealthSync } from "../src/repositories/health.js";
import { upsertScreenTimeSync } from "../src/repositories/screen-time.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

describe("security hardening (SA-03 to SA-06)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("SA-03: refuses telemetry commits when device is revoked or wiped before commit", async () => {
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });

    const healthCommitted = await upsertHealthSync(env.DB, {
      accountId: account.id,
      deviceId: "revoked-device-id",
      payload: {
        schemaVersion: 1,
        date: "2026-12-23",
        steps: { today: 5000, last7Days: [4000, 4500, 5000] },
      },
      cutoffDate: "2026-11-23",
      nowIso: new Date(FIXED_NOW_MS).toISOString(),
    });
    expect(healthCommitted).toBe(false);

    const screenCommitted = await upsertScreenTimeSync(env.DB, {
      accountId: account.id,
      deviceId: "revoked-device-id",
      payload: {
        schemaVersion: 1,
        date: "2026-12-23",
        screenTime: { todayMinutes: 120, last7DaysMinutes: [100, 110, 120], last7DaysUnlocks: [20, 22, 25] },
      },
      cutoffDate: "2026-11-23",
      nowIso: new Date(FIXED_NOW_MS).toISOString(),
    });
    expect(screenCommitted).toBe(false);

    const [healthCount, screenCount] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) as c FROM health_daily").first<{ c: number }>(),
      env.DB.prepare("SELECT COUNT(*) as c FROM screen_time_daily").first<{ c: number }>(),
    ]);
    expect(healthCount?.c).toBe(0);
    expect(screenCount?.c).toBe(0);
  });

  it("SA-04: sets Cache-Control: no-store on /install, /manage, and /api/v1/pair", async () => {
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    const app = createApp({
      fetchImpl: async () =>
        new Response(JSON.stringify({ access_token: "tok_no_store" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      jwks: publicKey,
      nowMs: () => FIXED_NOW_MS,
    });

    const installRes = await app.request(
      "https://wellbeing.trmnl.us/install?code=abc&installation_callback_url=https%3A%2F%2Ftrmnl.example.test%2Fplugin_settings%2Fnew%3Fstate%3Dxyz",
      { method: "GET", headers: { "CF-Connecting-IP": "198.51.100.10" } },
      env,
    );
    expect(installRes.status).toBe(302);
    expect(installRes.headers.get("Cache-Control")).toBe("no-store");
    expect(installRes.headers.get("Location")).toBe(
      "https://trmnl.example.test/plugin_settings/new?state=xyz",
    );

    const { account, userUuid } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const jwt = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256" })
      .setSubject(userUuid)
      .setAudience(env.TRMNL_CLIENT_ID)
      .setIssuedAt(Math.floor(FIXED_NOW_MS / 1000))
      .setExpirationTime(Math.floor(FIXED_NOW_MS / 1000) + 120)
      .sign(privateKey);

    const manageRes = await app.request(
      `https://wellbeing.trmnl.us/manage?uuid=${userUuid}&jwt=${jwt}`,
      { method: "GET" },
      env,
    );
    expect(manageRes.status).toBe(302);
    expect(manageRes.headers.get("Cache-Control")).toBe("no-store");

    const { formatted } = await seedPairingCode(account.id, Math.floor(FIXED_NOW_MS / 1000) + 600);
    const pairRes = await app.request(
      "https://wellbeing.trmnl.us/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.11" },
        body: JSON.stringify({ code: formatted, deviceName: "Pixel 11" }),
      },
      env,
    );
    expect(pairRes.status).toBe(201);
    expect(pairRes.headers.get("Cache-Control")).toBe("no-store");
  });

  it("SA-05: rejects untrusted callback URLs on /install before calling token exchange", async () => {
    let exchangeCalls = 0;
    const app = createApp({
      fetchImpl: async () => {
        exchangeCalls += 1;
        return new Response(JSON.stringify({ access_token: "should_not_run" }), { status: 200 });
      },
      nowMs: () => FIXED_NOW_MS,
    });

    for (const badCallback of [
      "https://evil.example/plugin_settings/new",
      "https://trmnl.example.test/logout",
      "http://trmnl.example.test/plugin_settings/new",
      "https://user:pass@trmnl.example.test/plugin_settings/new",
    ]) {
      const res = await app.request(
        `https://wellbeing.trmnl.us/install?code=abc&installation_callback_url=${encodeURIComponent(badCallback)}`,
        { method: "GET", headers: { "CF-Connecting-IP": "198.51.100.12" } },
        env,
      );
      expect(res.status).toBe(400);
    }

    expect(exchangeCalls).toBe(0);
  });

  it("SA-06: enforces webhook/portal body limits, media types, and ignores spoofed X-Forwarded-For", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { trmnlToken, sessionCookie } = await seedAccount({ nowMs: FIXED_NOW_MS });

    // Oversized /webhook/installed (authenticated token) -> 413
    const hugeInstalled = await app.request(
      "https://wellbeing.trmnl.us/webhook/installed",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${trmnlToken}`,
        },
        body: JSON.stringify({ user: { uuid: "x".repeat(5000) } }),
      },
      env,
    );
    expect(hugeInstalled.status).toBe(413);

    // Oversized /webhook/uninstalled -> 413
    const hugeUninstall = await app.request(
      "https://wellbeing.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${trmnlToken}`,
        },
        body: JSON.stringify({ user_uuid: "x".repeat(3000) }),
      },
      env,
    );
    expect(hugeUninstall.status).toBe(413);

    // Wrong media type on /portal/settings -> 415
    const wrongTypeSettings = await app.request(
      "https://wellbeing.trmnl.us/portal/settings",
      {
        method: "POST",
        headers: {
          Cookie: sessionCookie,
          Origin: "https://wellbeing.trmnl.us",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ display_mode: "health" }),
      },
      env,
    );
    expect(wrongTypeSettings.status).toBe(415);

    // Oversized /portal/settings -> 413
    const hugeSettings = await app.request(
      "https://wellbeing.trmnl.us/portal/settings",
      {
        method: "POST",
        headers: {
          Cookie: sessionCookie,
          Origin: "https://wellbeing.trmnl.us",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: `timezone=${"a".repeat(5000)}`,
      },
      env,
    );
    expect(hugeSettings.status).toBe(413);

    // Rate-limit IP hash ignores X-Forwarded-For when CF-Connecting-IP is absent
    const req1 = new Request("https://wellbeing.trmnl.us/api/v1/pair", {
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
    const req2 = new Request("https://wellbeing.trmnl.us/api/v1/pair", {
      headers: { "X-Forwarded-For": "5.6.7.8" },
    });
    expect(await getClientIpHash(req1)).toBe(await getClientIpHash(req2));
  });
});
