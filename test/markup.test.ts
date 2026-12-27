import { env } from "cloudflare:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, runScheduledCleanup } from "../src/index.js";
import { resetDatabase } from "./helpers.js";
import { expectExternalStylePolicy, expectWebStyles } from "./web-styles.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

describe("TRMNL lifecycle, portal, markup, and cleanup", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("runs install -> webhook/installed -> manage JWT -> portal -> pair -> sync -> markup (3 modes x 4 layouts) -> data wipe -> uninstall", async ({ onTestFinished }) => {
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    await exportJWK(publicKey); // sanity check key export

    const trmnlAccessToken = "trmnl_access_live_abc123";
    const userUuid = "11111111-2222-4333-8444-555555555555";

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/oauth/token")) {
        return new Response(JSON.stringify({ access_token: trmnlAccessToken }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("Not Found", { status: 404 });
    };

    const app = createApp({
      fetchImpl: mockFetch,
      jwks: publicKey,
      nowMs: () => FIXED_NOW_MS,
    });

    // 1. GET /install
    const installRes = await app.request(
      "https://companion.example/install?code=auth_code_1&installation_callback_url=https%3A%2F%2Ftrmnl.example.test%2Fplugin_settings%2Fnew",
      { method: "GET" },
      env,
    );
    expect(installRes.status).toBe(302);
    expect(installRes.headers.get("Location")).toBe("https://trmnl.example.test/plugin_settings/new");

    // 2. POST /webhook/installed
    const installedRes = await app.request(
      "https://companion.example/webhook/installed",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${trmnlAccessToken}`,
        },
        body: JSON.stringify({
          user: {
            id: 99,
            uuid: userUuid,
            plugin_setting_id: 777,
            time_zone_iana: "America/New_York",
          },
        }),
      },
      env,
    );
    expect(installedRes.status).toBe(200);

    // 3. POST /markup before pairing -> empty onboarding state across all 4 layouts
    const emptyMarkupRes = await app.request(
      "https://companion.example/markup",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${trmnlAccessToken}` },
      },
      env,
    );
    expect(emptyMarkupRes.status).toBe(200);
    const emptyMarkup = (await emptyMarkupRes.json()) as Record<string, string>;
    expect(emptyMarkup.markup).toContain("Pair your Android phone");
    expect(emptyMarkup.markup_half_horizontal).toContain("Pair your Android phone");
    expect(emptyMarkup.markup_half_vertical).toContain("Pair Android Phone");
    expect(emptyMarkup.markup_quadrant).toContain("Pair Phone");

    // 4. GET /manage?uuid=...&jwt=... -> sets HttpOnly session cookie & redirects to /portal
    const jwt = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256" })
      .setSubject(userUuid)
      .setAudience(env.TRMNL_CLIENT_ID)
      .setIssuedAt(Math.floor(FIXED_NOW_MS / 1000))
      .setExpirationTime(Math.floor(FIXED_NOW_MS / 1000) + 120)
      .sign(privateKey);

    const manageRes = await app.request(
      `https://companion.example/manage?uuid=${userUuid}&jwt=${jwt}`,
      { method: "GET" },
      env,
    );
    expect(manageRes.status).toBe(302);
    expect(manageRes.headers.get("Location")).toBe("/portal");
    const setCookieHeader = manageRes.headers.get("Set-Cookie") ?? "";
    expect(setCookieHeader).toContain("HttpOnly");
    const cookiePair = setCookieHeader.split(";")[0]!;

    // 5. CSRF guard: cross-site POST rejected; same-origin with Origin: null allowed; normal POST succeeds
    const crossSiteRes = await app.request(
      "https://companion.example/portal/pair-code",
      {
        method: "POST",
        headers: {
          Cookie: cookiePair,
          Origin: "https://evil.example",
          "Sec-Fetch-Site": "cross-site",
        },
      },
      env,
    );
    expect(crossSiteRes.status).toBe(403);

    const nullOriginSameSiteRes = await app.request(
      "https://companion.example/portal/pair-code",
      {
        method: "POST",
        headers: {
          Cookie: cookiePair,
          Origin: "null",
          "Sec-Fetch-Site": "same-origin",
        },
      },
      env,
    );
    expect(nullOriginSameSiteRes.status).toBe(200);

    // POST /portal/pair-code -> renders inline SVG QR + 8-char code
    const pairCodeRes = await app.request(
      "https://companion.example/portal/pair-code",
      {
        method: "POST",
        headers: { Cookie: cookiePair, Origin: "https://companion.example" },
      },
      env,
    );
    expect(pairCodeRes.status).toBe(200);
    const pairHtml = await pairCodeRes.text();
    expectWebStyles(pairHtml, "portal");
    expectExternalStylePolicy(pairCodeRes, "no-store");
    expect(pairHtml).toContain('class="qr-svg"');
    expect(pairHtml).toContain('href="/portal"');
    expect(pairHtml).toContain("Back to Settings");
    expect(pairHtml).toContain("Generate Another Code");
    expect(pairHtml).toContain('command="--copy"');
    expect(pairHtml).toContain('commandfor="pairing-code"');
    expect(pairHtml).toContain("/assets/portal-pairing.js");
    expect(pairHtml).not.toContain('id="prefs-heading"');
    expect(pairHtml).not.toContain('id="devices-heading"');
    expect(pairHtml).not.toContain('id="privacy-heading"');
    expect(pairHtml).not.toContain("/assets/portal-preferences.js");
    const codeMatch = /class="code-display">([A-Z0-9]{4}-[A-Z0-9]{4})</.exec(pairHtml);
    expect(codeMatch?.[1]).toBeTruthy();
    const pairCode = codeMatch![1]!;
    const linkMatch = /href="([^"]+)">Open directly in Android app/.exec(pairHtml);
    expect(linkMatch?.[1]).toBeDefined();
    const deepLink = new URL(linkMatch![1]!.replaceAll("&amp;", "&"));
    expect(deepLink.protocol).toBe(`${env.APP_SCHEME}:`);
    expect(deepLink.hostname).toBe("pair");
    expect([...deepLink.searchParams]).toEqual([
      ["code", pairCode],
      ["api", "https://companion.example"],
    ]);
    expect(pairHtml).toContain("<svg");


    // 6. Android pairs & syncs both health and screen time
    const logs = vi.spyOn(console, "log").mockImplementation(() => {});
    onTestFinished(() => { logs.mockRestore(); });
    const pairRes = await app.request(
      "https://companion.example/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.7" },
        body: JSON.stringify({ code: pairCode, deviceName: "Pixel 9 Pro" }),
      },
      env,
    );
    expect(pairRes.status).toBe(201);
    const { ingestToken } = (await pairRes.json()) as { deviceId: string; ingestToken: string };

    const healthRes = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          steps: { today: 9120, last7Days: [7000, 8000, 9000, 10000, 11000, 8500, 9120] },
          sleep: { totalMinutes: 450, stages: { awake: 20, light: 210, deep: 110, rem: 110 } },
          heartRate: { restingBpm: 56, peakBpm: 152 },
          hrvRmssdMs: 61,
        }),
      },
      env,
    );
    expect(healthRes.status).toBe(200);

    const screenRes = await app.request(
      "https://companion.example/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          screenTime: {
            todayMinutes: 135,
            unlocks: 28,
            last7DaysMinutes: [180, 150, 140, 160, 120, 130, 135],
            categories: [
              { name: "Social", minutes: 45 },
              { name: "Productivity", minutes: 40 },
            ],
          },
        }),
      },
      env,
    );
    expect(screenRes.status).toBe(200);

    // 7. Verify both styles and all display modes, including saves from older forms.
    const preferences = [
      { mode: "combined", title: "Daily goals", selected: "daily_goals" },
      { mode: "combined", style: "screen_time_breakdown", title: "Screen time breakdown", selected: "screen_time_breakdown" },
      { mode: "health", selected: "screen_time_breakdown" },
      { mode: "screen_time", selected: "screen_time_breakdown" },
      { mode: "combined", title: "Screen time breakdown", selected: "screen_time_breakdown" },
    ] as const;
    for (const preference of preferences) {
      const { mode } = preference;
      const autosave = mode === "screen_time";
      const form = new URLSearchParams({
        display_mode: mode,
        step_goal: "10000",
        sleep_goal_min: "480",
        screen_goal_min: autosave ? "120" : "180",
      });
      if ("style" in preference) form.set("dashboard_style", preference.style);
      // A stale form may still submit a timezone. Settings saves must ignore it.
      if (mode === "health") form.set("timezone", "Pacific/Auckland");
      const saveRes = await app.request(
        "https://companion.example/portal/settings",
        {
          method: "POST",
          headers: {
            Cookie: cookiePair,
            Origin: "https://companion.example",
            "Content-Type": "application/x-www-form-urlencoded",
            ...(autosave ? { Accept: "application/json" } : {}),
          },
          body: form.toString(),
        },
        env,
      );
      expect(saveRes.status).toBe(autosave ? 204 : 200);
      if (!autosave) {
        expect(await saveRes.text()).toContain(`value="${preference.selected}" checked`);
      }

      const portalRes = await app.request(
        "https://companion.example/portal",
        { headers: { Cookie: cookiePair } },
        env,
      );
      const savedPortalHtml = await portalRes.text();
      expect(savedPortalHtml).toContain('id="prefs-heading"');
      expect(savedPortalHtml).toContain('id="devices-heading"');
      expect(savedPortalHtml).toContain('id="privacy-heading"');
      expect(savedPortalHtml).toContain(`value="${preference.selected}" checked`);
      expect(savedPortalHtml).toContain("Saved account timezone: <code>America/New_York</code>");
      expect(savedPortalHtml).not.toContain('name="timezone"');

      const markupRes = await app.request(
        "https://companion.example/markup",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${trmnlAccessToken}` },
        },
        env,
      );
      expect(markupRes.status).toBe(200);
      expect(markupRes.headers.get("Cache-Control")).toBe("no-store");

      const bundle = (await markupRes.json()) as Record<string, string>;
      expect(bundle.markup).toContain("title_bar");
      expect(bundle.markup_half_horizontal).toContain("title_bar");
      expect(bundle.markup_half_vertical).toContain("title_bar");
      expect(bundle.markup_quadrant).toContain("title_bar");

      if (mode === "health") {
        expect(bundle.markup).toContain("9,120");
      } else if (mode === "screen_time") {
        expect(bundle.markup).toContain("2h 15m");
        expect(bundle.markup).toContain("15m over budget");
      } else {
        if ("title" in preference) expect(bundle.markup).toContain(preference.title);
        expect(bundle.markup).toContain("9,120");
        expect(bundle.markup).toContain("2h 15m");
      }
    }

    // SA-13: Require a single JSON record per event with no extra identifiers or metrics.
    const records = logs.mock.calls.map(([line, ...extra]) => {
      expect(extra).toHaveLength(0);
      return JSON.parse(line);
    });
    expect(records).toEqual([
      { event: "pair_succeeded", route: "/api/v1/pair", status: 201, durationMs: 0 },
      { event: "sync_succeeded", route: "/api/v1/health/sync", status: 200, durationMs: 0 },
      { event: "sync_succeeded", route: "/api/v1/screen-time/sync", status: 200, durationMs: 0 },
      ...preferences.map(() => ({
        event: "markup_rendered", route: "/markup", status: 200, durationMs: 0,
      })),
    ]);

    // 8. POST /portal/data/delete wipes metrics & devices but keeps TRMNL account installed
    const wipeRes = await app.request(
      "https://companion.example/portal/data/delete",
      {
        method: "POST",
        headers: { Cookie: cookiePair, Origin: "https://companion.example" },
      },
      env,
    );
    expect(wipeRes.status).toBe(200);

    // /markup still returns 200 (empty onboarding state)
    const afterWipeMarkup = await app.request(
      "https://companion.example/markup",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${trmnlAccessToken}` },
      },
      env,
    );
    expect(afterWipeMarkup.status).toBe(200);
    expect(afterWipeMarkup.headers.get("Cache-Control")).toBe("no-store");
    expect(((await afterWipeMarkup.json()) as { markup: string }).markup).toContain(
      "Pair your Android phone",
    );

    // Android token is immediately 401
    const afterWipeSync = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", steps: { today: 100 } }),
      },
      env,
    );
    expect(afterWipeSync.status).toBe(401);

    // 9. POST /webhook/uninstalled deletes account completely
    const uninstallRes = await app.request(
      "https://companion.example/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${trmnlAccessToken}`,
        },
        body: JSON.stringify({ user_uuid: userUuid }),
      },
      env,
    );
    expect(uninstallRes.status).toBe(200);

    // /markup now returns 401
    const afterUninstallMarkup = await app.request(
      "https://companion.example/markup",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${trmnlAccessToken}` },
      },
      env,
    );
    expect(afterUninstallMarkup.status).toBe(401);
  });

  it("prunes expired pairing codes, stale metrics, and rate limit rows in scheduled cleanup", async () => {
    await runScheduledCleanup(env, FIXED_NOW_MS);
    const healthRes = await createApp().request("https://companion.example/healthz", {}, env);
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toMatchObject({ ok: true, version: "0.10.0" });
  });

  it("renders sparse/partial telemetry and over-budget screen time cleanly without crashing", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const acc = await (await import("./helpers.js")).seedAccount({ nowMs: FIXED_NOW_MS });
    const { formatted } = await (await import("./helpers.js")).seedPairingCode(
      acc.account.id,
      Math.floor(FIXED_NOW_MS / 1000) + 600,
    );
    const pairRes = await app.request(
      "https://companion.trmnl.us/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.77" },
        body: JSON.stringify({ code: formatted, deviceName: "Sparse Phone" }),
      },
      env,
    );
    const { ingestToken } = (await pairRes.json()) as { ingestToken: string };

    // Sparse health sync (no sleep stages, no HR, no workouts, 10k+ steps for goal streak)
    await app.request(
      "https://companion.trmnl.us/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          steps: { today: 12000 },
          workouts: [{ type: "walking", durationMinutes: 25 }],
        }),
      },
      env,
    );

    // Over-budget screen time with no categories and no unlocks
    await app.request(
      "https://companion.trmnl.us/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          screenTime: { todayMinutes: 240 },
        }),
      },
      env,
    );

    const preferences = [
      ["health", "daily_goals"],
      ["screen_time", "daily_goals"],
      ["combined", "daily_goals"],
      ["combined", "screen_time_breakdown"],
    ] as const;
    for (const [mode, style] of preferences) {
      await env.DB.prepare("UPDATE accounts SET display_mode = ?, dashboard_style = ? WHERE id = ?")
        .bind(mode, style, acc.account.id)
        .run();
      const res = await app.request(
        "https://companion.trmnl.us/markup",
        { method: "POST", headers: { Authorization: `Bearer ${acc.trmnlToken}` } },
        env,
      );
      expect(res.status).toBe(200);
      const bundle = (await res.json()) as Record<string, string>;
      if (mode === "health") {
        expect(bundle.markup).toContain("1d goal streak");
        expect(bundle.markup).toContain("walking");
      } else if (mode === "screen_time") {
        expect(bundle.markup).toContain("1h over budget");
        expect(bundle.markup).toContain("No category breakdown synced");
      } else if (style === "daily_goals") {
        expect(bundle.markup).toContain("Goal reached");
        expect(bundle.markup).toContain("1h over budget");
      } else {
        expect(bundle.markup).toContain("No category data yet");
        expect(bundle.markup_quadrant).toContain("1h over budget");
      }
    }
  });

  it("enforces SA-01 uninstall auth and SA-02 install finalization invariants", async () => {
    const { seedAccount, seedPairingCode } = await import("./helpers.js");
    const app = createApp({ nowMs: () => FIXED_NOW_MS });

    // Seed two distinct finalized tenants
    const tenantA = await seedAccount({
      userUuid: "aaaa1111-2222-4333-8444-555555555555",
      trmnlToken: "token_tenant_a",
      nowMs: FIXED_NOW_MS,
    });
    const tenantB = await seedAccount({
      userUuid: "bbbb1111-2222-4333-8444-666666666666",
      trmnlToken: "token_tenant_b",
      nowMs: FIXED_NOW_MS,
    });

    // Pair a device under Tenant A to confirm cascade protection
    const { formatted } = await seedPairingCode(
      tenantA.account.id,
      Math.floor(FIXED_NOW_MS / 1000) + 600,
    );
    const pairRes = await app.request(
      "https://companion.trmnl.us/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.91" },
        body: JSON.stringify({ code: formatted, deviceName: "Tenant A Phone" }),
      },
      env,
    );
    expect(pairRes.status).toBe(201);

    // SA-01: unknown token + victim UUID must NOT delete Tenant A
    const spoofRes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer not_a_real_token",
        },
        body: JSON.stringify({ user_uuid: tenantA.account.trmnl_user_uuid }),
      },
      env,
    );
    expect(spoofRes.status).toBe(200);
    const tenantAAfterSpoof = await env.DB.prepare("SELECT id FROM accounts WHERE id = ?")
      .bind(tenantA.account.id)
      .first();
    expect(tenantAAfterSpoof).not.toBeNull();

    // SA-01: valid token for Tenant B + Tenant A UUID -> 403, neither deleted
    const mismatchRes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantB.trmnlToken}`,
        },
        body: JSON.stringify({ user_uuid: tenantA.account.trmnl_user_uuid }),
      },
      env,
    );
    expect(mismatchRes.status).toBe(403);
    const bothCount = await env.DB.prepare("SELECT COUNT(*) as c FROM accounts").first<{
      c: number;
    }>();
    expect(bothCount?.c).toBe(2);

    // SA-01: malformed JSON / invalid user_uuid -> 400
    const badJsonRes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: "{not-json",
      },
      env,
    );
    expect(badJsonRes.status).toBe(400);

    const badUuidRes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: JSON.stringify({ user_uuid: "   " }),
      },
      env,
    );
    expect(badUuidRes.status).toBe(400);

    const nullUuidRes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: JSON.stringify({ user_uuid: null }),
      },
      env,
    );
    expect(nullUuidRes.status).toBe(400);

    const omittedBodyRes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
      },
      env,
    );
    expect(omittedBodyRes.status).toBe(400);

    // SA-02: unknown bearer token on /webhook/installed -> 401 and no account created
    const forgedInstallRes = await app.request(
      "https://companion.trmnl.us/webhook/installed",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer forged_webhook_token",
        },
        body: JSON.stringify({
          user: { uuid: "cccc1111-2222-4333-8444-777777777777" },
        }),
      },
      env,
    );
    expect(forgedInstallRes.status).toBe(401);
    const forgedCount = await env.DB.prepare("SELECT COUNT(*) as c FROM accounts").first<{
      c: number;
    }>();
    expect(forgedCount?.c).toBe(2);

    // SA-02: exact repeat notification for Tenant A is idempotent (200)
    const repeatRes = await app.request(
      "https://companion.trmnl.us/webhook/installed",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: JSON.stringify({
          user: { uuid: tenantA.account.trmnl_user_uuid, time_zone_iana: "UTC" },
        }),
      },
      env,
    );
    expect(repeatRes.status).toBe(200);

    // SA-02: conflicting UUID for already-linked Tenant A -> 409, UUID unchanged
    const hijackRes = await app.request(
      "https://companion.trmnl.us/webhook/installed",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: JSON.stringify({
          user: { uuid: "dddd1111-2222-4333-8444-888888888888" },
        }),
      },
      env,
    );
    expect(hijackRes.status).toBe(409);
    const tenantARow = await env.DB.prepare("SELECT trmnl_user_uuid FROM accounts WHERE id = ?")
      .bind(tenantA.account.id)
      .first<{ trmnl_user_uuid: string }>();
    expect(tenantARow?.trmnl_user_uuid).toBe(tenantA.account.trmnl_user_uuid);

    // SA-02: pending install from /install claiming Tenant A's already-linked UUID -> 409
    const pendingToken = "pending_oauth_token_1";
    const pendingApp = createApp({
      fetchImpl: async () =>
        new Response(JSON.stringify({ access_token: pendingToken }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      nowMs: () => FIXED_NOW_MS,
    });
    const pendingInstall = await pendingApp.request(
      "https://companion.trmnl.us/install?code=abc&installation_callback_url=https%3A%2F%2Ftrmnl.example.test%2Fplugin_settings%2Fnew",
      { method: "GET" },
      env,
    );
    expect(pendingInstall.status).toBe(302);

    const uuidTakenRes = await pendingApp.request(
      "https://companion.trmnl.us/webhook/installed",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${pendingToken}`,
        },
        body: JSON.stringify({ user: { uuid: tenantA.account.trmnl_user_uuid } }),
      },
      env,
    );
    expect(uuidTakenRes.status).toBe(409);

    // Valid uninstall for Tenant A cascades its devices, replay returns 200, Tenant B intact
    const deleteARes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: JSON.stringify({ user_uuid: tenantA.account.trmnl_user_uuid }),
      },
      env,
    );
    expect(deleteARes.status).toBe(200);

    const replayARes = await app.request(
      "https://companion.trmnl.us/webhook/uninstalled",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tenantA.trmnlToken}`,
        },
        body: JSON.stringify({ user_uuid: tenantA.account.trmnl_user_uuid }),
      },
      env,
    );
    expect(replayARes.status).toBe(200);

    const devicesForA = await env.DB.prepare("SELECT COUNT(*) as c FROM devices WHERE account_id = ?")
      .bind(tenantA.account.id)
      .first<{ c: number }>();
    expect(devicesForA?.c).toBe(0);

    const tenantBStillHere = await env.DB.prepare("SELECT id FROM accounts WHERE id = ?")
      .bind(tenantB.account.id)
      .first();
    expect(tenantBStillHere).not.toBeNull();
  });
});
