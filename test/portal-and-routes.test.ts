import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp, runScheduledCleanup } from "../src/index.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";
import { expectExternalStylePolicy, expectWebStyles } from "./web-styles.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

describe("routes, portal edge cases, and scheduled cleanup", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("serves /, /healthz, /docs, and clean 404 responses for API vs web paths", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });

    const rootRes = await app.request("https://companion.trmnl.us/", {}, env);
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers.get("Content-Type")).toContain("text/html");
    const homeHtml = await rootRes.text();
    expectWebStyles(homeHtml, "site");
    expectExternalStylePolicy(rootRes, "private, no-cache");
    expect(homeHtml).toContain("TRMNL Companion");
    expect(homeHtml).toContain("Android App - Coming Soon on Google Play");
    expect(homeHtml).toContain("Install on TRMNL");
    expect(homeHtml).toContain('href="https://demo.companion.trmnl.us/"');
    expect(homeHtml).toContain("Try Interactive Demo");
    expect(homeHtml).toContain("Open source. Yours to inspect.");
    expect(homeHtml).toContain("Apache 2.0");
    expect(homeHtml).toContain('href="/terms">Terms of service</a>');
    expect(homeHtml).toContain("Your data, at a glance.");
    expect(homeHtml).not.toContain("One dashboard, every TRMNL layout.");
    expect(homeHtml).toContain('property="og:image"');
    expect(homeHtml).toContain("https://companion.trmnl.us/assets/og-dashboard-white-frame.jpg");
    expect(homeHtml).toContain('name="twitter:card" content="summary_large_image"');
    expect(homeHtml).toContain('rel="canonical" href="https://companion.trmnl.us/"');
    expect(homeHtml).not.toContain("—");

    const docsRes = await app.request("https://companion.trmnl.us/docs", {}, env);
    expect(docsRes.status).toBe(200);
    const publicDocsHtml = await docsRes.text();
    expectWebStyles(publicDocsHtml, "site");
    expectExternalStylePolicy(docsRes, "private, no-cache");
    expect(publicDocsHtml).toContain("Connect your phone and display.");
    expect(publicDocsHtml).toContain("Privacy and data");
    expect(publicDocsHtml).toContain('href="/privacy#delete-data"');
    expect(publicDocsHtml).toContain("Android setup");
    expect(publicDocsHtml).toContain('href="https://demo.companion.trmnl.us/"');
    expect(publicDocsHtml).toContain("01-pair-display-dark.webp");
    expect(publicDocsHtml).toContain("05-verify-payload-light.webp");
    expect(publicDocsHtml.indexOf('id="connect"')).toBeLessThan(
      publicDocsHtml.indexOf('id="app-flow"'),
    );
    expect(publicDocsHtml.indexOf('id="app-flow"')).toBeLessThan(
      publicDocsHtml.indexOf('id="privacy"'),
    );
    expect(publicDocsHtml).not.toContain('id="devices"');
    expect(publicDocsHtml).not.toContain('id="hosting"');
    expect(publicDocsHtml).not.toContain("—");
    expect(docsRes.headers.get("Referrer-Policy")).toBe("same-origin");

    const faviconRes = await app.request("https://companion.trmnl.us/favicon.svg", {}, env);
    expect(faviconRes.status).toBe(200);
    expect(faviconRes.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(faviconRes.headers.get("Cache-Control")).toBe("public, max-age=86400");
    expect(await faviconRes.text()).toContain("tc-fav-cutout");

    const sitemapRes = await app.request("https://companion.trmnl.us/sitemap.xml", {}, env);
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.headers.get("Content-Type")).toContain("application/xml");
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("<loc>https://companion.trmnl.us/</loc>");
    expect(sitemapXml).toContain("<loc>https://companion.trmnl.us/docs</loc>");
    expect(sitemapXml).toContain("<loc>https://companion.trmnl.us/privacy</loc>");
    expect(sitemapXml).toContain("<loc>https://companion.trmnl.us/terms</loc>");

    const api404 = await app.request("https://companion.trmnl.us/api/v1/nope", {}, env);
    expect(api404.status).toBe(404);
    expect(await api404.json()).toMatchObject({ error: { code: "NOT_FOUND" } });

    const web404 = await app.request("https://companion.trmnl.us/nope", {}, env);
    expect(web404.status).toBe(404);
  });

  it.each(["/", "/docs", "/privacy", "/terms"])("keeps public navigation session-aware for %s", async (path) => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { sessionCookie } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { sessionCookie: expiredCookie } = await seedAccount({
      nowMs: FIXED_NOW_MS - 31 * 60 * 1000,
    });
    const url = `https://companion.trmnl.us${path}`;
    for (const [cookie, signedIn] of [
      [sessionCookie, true],
      [undefined, false],
      [`${sessionCookie}tampered`, false],
      [expiredCookie, false],
      [sessionCookie, true],
    ] as const) {
      const response = await app.request(url, {
        headers: cookie ? { Cookie: cookie } : {},
      }, env);
      expect(response.status).toBe(200);
      expectExternalStylePolicy(response, "private, no-cache");
      const html = await response.text();
      expect(html).toMatch(/^<!doctype html><html lang="en">/i);
      expect(html).not.toMatch(/<script\b/i);
      if (signedIn) {
        expect(html).toContain('href="/portal">Settings</a>');
        expect(html).not.toContain(">Open TRMNL</a>");
      } else {
        expect(html).toContain('href="https://trmnl.com">Open TRMNL</a>');
        expect(html).not.toContain(">Settings</a>");
      }
    }
  });

  it("serves the Companion terms without a session and links to related policies", async () => {
    const app = createApp();
    const response = await app.request("https://companion.trmnl.us/terms", {}, env);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expectExternalStylePolicy(response, "private, no-cache");
    const html = await response.text();
    expectWebStyles(html, "site");
    expect(html).toContain("<h1>TRMNL Companion Terms of Service</h1>");
    expect(html).toContain('rel="canonical" href="https://companion.trmnl.us/terms"');
    expect(html).toContain('href="/privacy#delete-data"');
    expect(html).toContain('href="https://trmnl.com/terms"');
    expect(html).toContain("/trmnl-android-companion/blob/main/LICENSE");
    expect(html).toContain("/trmnl-companion-worker/blob/main/LICENSE");
    expect(html).not.toMatch(/<script\b/i);
  });

  it("serves the privacy policy and deletion instructions without a session", async () => {
    const app = createApp();
    const instance = { ...env, PUBLIC_ORIGIN: "https://custom.example", RETENTION_DAYS: "1" };
    const response = await app.request("https://alias.example/privacy", {}, instance);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expectExternalStylePolicy(response, "private, no-cache");
    const html = await response.text();
    expectWebStyles(html, "site");
    expect(html).toContain("<h1>TRMNL Companion Privacy Policy</h1>");
    expect(html).toContain('rel="canonical" href="https://custom.example/privacy"');
    expect(html).toContain('id="delete-data"');
    expect(html).toContain("Delete All Synced Data &amp; Unpair Devices");
    expect(html).toContain("retain summaries for 1 day.");
    expect(html).toContain('href="mailto:security@hossain.dev"');
    expect(html).not.toMatch(/<script\b/i);
  });

  it("escapes special characters once in site metadata, docs text, and sitemap XML", async () => {
    const app = createApp();
    const instance = { ...env, PUBLIC_ORIGIN: "https://display&partner.example" };
    const escaped = "https://display&amp;partner.example";
    const docs = await app.request("https://alias.example/docs", {}, instance);
    expect(docs.status).toBe(200);
    const html = await docs.text();
    expect(html).toContain(`rel="canonical" href="${escaped}/docs"`);
    expect(html).toContain(`property="og:url" content="${escaped}/docs"`);
    expect(html).toContain(`<code>${escaped}/</code>`);
    expect(html).not.toContain("&amp;amp;");
    const sitemap = await app.request("https://alias.example/sitemap.xml", {}, instance);
    expect(await sitemap.text()).toContain(`<loc>${escaped}/docs</loc>`);
  });

  it("uses the configured origin, retention, and pairing lifetime on self-hosted pages", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const origin = "https://display.example.org:8443";
    const alias = "https://alias.example.org";
    const instance = {
      ...env, PUBLIC_ORIGIN: `${origin}/`, RETENTION_DAYS: "14", PAIR_CODE_TTL_SECONDS: "90",
    };

    for (const path of ["/", "/docs"]) {
      const res = await app.request(`${alias}${path}?ignored=yes`, {}, instance);
      const html = await res.text();
      expect(html).toContain(`rel="canonical" href="${origin}${path}"`);
      expect(html).toContain(`property="og:url" content="${origin}${path}"`);
      expect(html).toContain(`property="og:image" content="${origin}/assets/og-dashboard-white-frame.jpg"`);
      expect(html).toContain(`name="twitter:image" content="${origin}/assets/og-dashboard-white-frame.jpg"`);
      expect(html).not.toContain("https://companion.trmnl.us");
      expect(html).toContain(path === "/" ? "rolling 14-day retention" : "prunes synced metrics after 14 days");
      if (path === "/docs") expect(html).toContain("1 minute 30 seconds");
    }

    const sitemapRes = await app.request(`${alias}/sitemap.xml`, {}, instance);
    expect(sitemapRes.status).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain(`<loc>${origin}/</loc>`);
    expect(sitemapXml).toContain(`<loc>${origin}/docs</loc>`);
    expect(sitemapXml).not.toContain("companion.trmnl.us");

    const { sessionCookie, trmnlToken } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const portal = await app.request(`${alias}/portal`, { headers: { Cookie: sessionCookie } }, instance);
    expect(await portal.text()).toContain("Rolling 14-day retention");
    const markup = await app.request(`${alias}/markup`, {
      method: "POST", headers: { Authorization: `Bearer ${trmnlToken}` },
    }, instance);
    expect(await markup.text()).toContain("Private 14-day rolling sync");
    const res = await app.request(
      `${alias}/portal/pair-code`,
      { method: "POST", headers: { Cookie: sessionCookie, Origin: alias } },
      instance,
    );
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain(`&amp;api=${encodeURIComponent(origin)}"`);
    expect(html).toContain("1 minute 30 seconds");
  });

  it("uses the request origin without configuration and rejects invalid public origins", async () => {
    const app = createApp();
    const url = "https://display.example.org/docs";
    const res = await app.request(url, {}, { ...env, PUBLIC_ORIGIN: undefined });
    expect(await res.text()).toContain(`rel="canonical" href="${url}"`);

    for (const origin of ["http://display.example", "https://user@display.example", url]) {
      const bad = await app.request(url, {}, { ...env, PUBLIC_ORIGIN: origin });
      expect(bad.status).toBe(500);
    }
  });

  it("handles GET /portal, invalid settings (400), device revoke via portal, and expired session (401)", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account, sessionCookie } = await seedAccount({ nowMs: FIXED_NOW_MS });

    // Unauthenticated -> 401 HTML with Open TRMNL fallback CTA
    const noCookie = await app.request("https://companion.trmnl.us/portal", {}, env);
    expect(noCookie.status).toBe(401);
    const noCookieHtml = await noCookie.text();
    expectWebStyles(noCookieHtml);
    expectExternalStylePolicy(noCookie, "no-store");
    expect(noCookieHtml).toContain("<title>Session Expired - TRMNL Companion</title>");
    expect(noCookieHtml).toContain(`href="${env.TRMNL_BASE_URL}"`);
    expect(noCookieHtml).toContain("Open TRMNL");
    expect(noCookieHtml).toContain('href="/docs"');

    // Validly signed but expired session cookie -> 401 HTML with direct return link to TRMNL plugin settings
    const expiredApp = createApp({ nowMs: () => FIXED_NOW_MS + 31 * 60 * 1000 });
    const expiredRes = await expiredApp.request(
      "https://companion.trmnl.us/portal",
      { headers: { Cookie: sessionCookie } },
      env,
    );
    expect(expiredRes.status).toBe(401);
    const expiredHtml = await expiredRes.text();
    expect(expiredHtml).toContain("Session Expired");
    expect(expiredHtml).toContain(
      `href="${env.TRMNL_BASE_URL}/plugin_settings/${account.plugin_setting_id}/edit"`,
    );
    expect(expiredHtml).toContain("Return to TRMNL Plugin Settings");
    expect(expiredHtml).not.toContain("Display Preferences");

    // Tampered cookie -> 401 HTML without leaking any plugin_setting_id
    const tamperedRes = await app.request(
      "https://companion.trmnl.us/portal",
      { headers: { Cookie: `${sessionCookie}tampered` } },
      env,
    );
    expect(tamperedRes.status).toBe(401);
    const tamperedHtml = await tamperedRes.text();
    expect(tamperedHtml).toContain("Open TRMNL");
    expect(tamperedHtml).not.toContain("/plugin_settings/");

    // Authenticated GET /portal
    const portalRes = await app.request(
      "https://companion.trmnl.us/portal",
      { headers: { Cookie: sessionCookie } },
      env,
    );
    expect(portalRes.status).toBe(200);
    const portalHtml = await portalRes.text();
    expect(portalHtml).toContain("Display Preferences");
    expect(portalHtml).toContain("No Android devices paired yet.");
    expect(portalHtml).toContain("<title>TRMNL Companion - Settings &amp; Pairing</title>");
    expectWebStyles(portalHtml, "portal");
    expectExternalStylePolicy(portalRes, "no-store");

    // Invalid portal settings -> 400 with error banner
    const badSettings = await app.request(
      "https://companion.trmnl.us/portal/settings",
      {
        method: "POST",
        headers: {
          Cookie: sessionCookie,
          Origin: "https://companion.trmnl.us",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          display_mode: "combined",
          dashboard_style: "unknown_style",
          step_goal: "10000",
          sleep_goal_min: "480",
          screen_goal_min: "180",
          timezone: "UTC",
        }).toString(),
      },
      env,
    );
    expect(badSettings.status).toBe(400);
    const badSettingsHtml = await badSettings.text();
    expect(badSettingsHtml).toContain("banner-err");
    expectWebStyles(badSettingsHtml, "portal");
    expectExternalStylePolicy(badSettings, "no-store");

    // Pair a device, then revoke via portal form POST
    const { formatted } = await seedPairingCode(account.id, Math.floor(FIXED_NOW_MS / 1000) + 600);
    const pairRes = await app.request(
      "https://companion.trmnl.us/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.50" },
        body: JSON.stringify({ code: formatted, deviceName: "Pixel <Travel> & Home" }),
      },
      env,
    );
    const { deviceId } = (await pairRes.json()) as { deviceId: string };
    const listed = await app.request("https://companion.trmnl.us/portal", {
      headers: { Cookie: sessionCookie },
    }, env);
    const listedHtml = await listed.text();
    expect(listedHtml).toContain("Pixel &lt;Travel&gt; &amp; Home");
    expect(listedHtml).not.toContain("Pixel <Travel>");
    expect(listedHtml).toContain("Awaiting sync");
    expect(listedHtml).toContain(`action="/portal/devices/${deviceId}/revoke"`);

    const { sessionCookie: otherSession } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const otherRevoke = await app.request(
      `https://companion.trmnl.us/portal/devices/${deviceId}/revoke`,
      { method: "POST", headers: { Cookie: otherSession, Origin: "https://companion.trmnl.us" } },
      env,
    );
    expect(await otherRevoke.text()).toContain("Device not found.");


    const revokeForm = await app.request(
      `https://companion.trmnl.us/portal/devices/${deviceId}/revoke`,
      {
        method: "POST",
        headers: { Cookie: sessionCookie, Origin: "https://companion.trmnl.us" },
      },
      env,
    );
    expect(revokeForm.status).toBe(200);
    expect(await revokeForm.text()).toContain("Device revoked");

    // Revoking again reports not found
    const revokeAgain = await app.request(
      `https://companion.trmnl.us/portal/devices/${deviceId}/revoke`,
      {
        method: "POST",
        headers: { Cookie: sessionCookie, Origin: "https://companion.trmnl.us" },
      },
      env,
    );
    expect(revokeAgain.status).toBe(200);
    expect(await revokeAgain.text()).toContain("Device not found");
  });

  it("handles TRMNL /install error params, /markup missing token, and rejects removed /uninstall alias", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { trmnlToken } = await seedAccount({ nowMs: FIXED_NOW_MS });

    const badInstall = await app.request("https://companion.trmnl.us/install", {}, env);
    expect(badInstall.status).toBe(400);
    expectWebStyles(await badInstall.text());

    const noMarkupAuth = await app.request(
      "https://companion.trmnl.us/markup",
      { method: "POST" },
      env,
    );
    expect(noMarkupAuth.status).toBe(401);
    expect(noMarkupAuth.headers.get("Cache-Control")).toBe("no-store");

    const badWebhookAuth = await app.request(
      "https://companion.trmnl.us/webhook/installed",
      { method: "POST" },
      env,
    );
    expect(badWebhookAuth.status).toBe(401);

    // Legacy /uninstall alias is removed
    const removedAlias = await app.request(
      "https://companion.trmnl.us/uninstall",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${trmnlToken}` },
      },
      env,
    );
    expect(removedAlias.status).toBe(404);
  });

  it("actually deletes expired pairing codes, stale metrics, and expired rate limits in scheduled cleanup", async () => {
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const nowSec = Math.floor(FIXED_NOW_MS / 1000);

    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO pairing_codes (code_hash, account_id, expires_at, used_at) VALUES (?, ?, ?, NULL)",
      ).bind("expired_hash", account.id, nowSec - 100),
      env.DB.prepare(
        "INSERT INTO health_daily (account_id, date, steps, updated_at) VALUES (?, ?, ?, ?)",
      ).bind(account.id, "2026-10-01", 5000, "2026-10-01T00:00:00Z"),
      env.DB.prepare(
        "INSERT INTO screen_time_daily (account_id, date, total_minutes, updated_at) VALUES (?, ?, ?, ?)",
      ).bind(account.id, "2026-10-01", 120, "2026-10-01T00:00:00Z"),
      env.DB.prepare(
        "INSERT INTO rate_limits (bucket_key, count, reset_at) VALUES (?, ?, ?)",
      ).bind("old:bucket:1", 5, nowSec - 60),
    ]);

    await runScheduledCleanup(env, FIXED_NOW_MS);

    const [codes, health, screen, rl] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) as c FROM pairing_codes").first<{ c: number }>(),
      env.DB.prepare("SELECT COUNT(*) as c FROM health_daily").first<{ c: number }>(),
      env.DB.prepare("SELECT COUNT(*) as c FROM screen_time_daily").first<{ c: number }>(),
      env.DB.prepare("SELECT COUNT(*) as c FROM rate_limits").first<{ c: number }>(),
    ]);

    expect(codes?.c).toBe(0);
    expect(health?.c).toBe(0);
    expect(screen?.c).toBe(0);
    expect(rl?.c).toBe(0);
  });

  it("supports ALLOW_DEV_PREVIEW in non-production and blocks it in production", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });

    const devRes = await app.request(
      "https://companion.trmnl.us/markup?mode=health",
      {
        method: "POST",
        headers: { Authorization: "Bearer dev-local-token" },
      },
      { ...env, ENVIRONMENT: "development", ALLOW_DEV_PREVIEW: "true" },
    );
    expect(devRes.status).toBe(200);
    expect(devRes.headers.get("Cache-Control")).toBe("no-store");
    const devJson = (await devRes.json()) as { markup: string };
    expect(devJson.markup).toContain("8,420");

    const prodRes = await app.request(
      "https://companion.trmnl.us/markup?mode=health",
      {
        method: "POST",
        headers: { Authorization: "Bearer dev-local-token" },
      },
      { ...env, ENVIRONMENT: "production", ALLOW_DEV_PREVIEW: "true" },
    );
    expect(prodRes.status).toBe(401);
    expect(prodRes.headers.get("Cache-Control")).toBe("no-store");
  });

  it("redirects GET requests on POST-only portal action routes back to /portal", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { sessionCookie } = await seedAccount({ nowMs: FIXED_NOW_MS });

    for (const path of [
      "/portal/settings",
      "/portal/pair-code",
      "/portal/devices/some-id/revoke",
      "/portal/data/delete",
    ]) {
      const res = await app.request(
        `https://companion.trmnl.us${path}`,
        { method: "GET", headers: { Cookie: sessionCookie } },
        env,
      );
      expect(res.status).toBe(302);
      expect(res.headers.get("Location")).toBe("/portal");
    }
  });

  it("shows short device ID suffix, paired date, all synced sources, and duration hints", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account, sessionCookie } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { formatted } = await seedPairingCode(account.id, Math.floor(FIXED_NOW_MS / 1000) + 600);

    const pairRes = await app.request(
      "https://companion.trmnl.us/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.88" },
        body: JSON.stringify({ code: formatted, deviceName: "Pixel 11 Pro" }),
      },
      env,
    );
    const { deviceId, ingestToken } = (await pairRes.json()) as {
      deviceId: string;
      ingestToken: string;
    };

    // Sync health, then screen_time, then health again (must not duplicate "health")
    await app.request(
      "https://companion.trmnl.us/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", steps: { today: 5000 } }),
      },
      env,
    );
    await app.request(
      "https://companion.trmnl.us/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          screenTime: { todayMinutes: 120 },
        }),
      },
      env,
    );
    await app.request(
      "https://companion.trmnl.us/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", steps: { today: 6200 } }),
      },
      env,
    );

    const portalRes = await app.request(
      "https://companion.trmnl.us/portal",
      { headers: { Cookie: sessionCookie } },
      env,
    );
    expect(portalRes.status).toBe(200);
    const html = await portalRes.text();
    const shortId = deviceId.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toLowerCase();

    expect(html).toContain(shortId);
    expect(html).toContain("Paired");
    expect(html).toContain("2026-12-23");
    expect(html).toContain('data-relative-time="true"');
    expect(html).toContain("just now");
    expect(html).toContain("Dec 23");
    expect(html).toContain("Health Connect, Screen Time");
    expect(html).not.toContain("Health Connect, Health Connect");
    expect(html).toContain("10,000 steps");
    expect(html).toContain(">8h</output>");
    expect(html).toContain(">3h</output>");
    expect(html).toContain('type="range"');
    expect(html).not.toContain("Multiple devices connected");
    expect(html).not.toContain("—");

    // Pairing a second device surfaces the multi-device last-write-wins note
    const { formatted: formatted2 } = await seedPairingCode(
      account.id,
      Math.floor(FIXED_NOW_MS / 1000) + 600,
    );
    await app.request(
      "https://companion.trmnl.us/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.89" },
        body: JSON.stringify({ code: formatted2, deviceName: "Pixel 11 Pro" }),
      },
      env,
    );
    const multiPortalRes = await app.request(
      "https://companion.trmnl.us/portal",
      { headers: { Cookie: sessionCookie } },
      env,
    );
    const multiHtml = await multiPortalRes.text();
    expect(multiHtml).toContain("Multiple devices connected");
    expect(multiHtml).toContain("last-write-wins");
    expect(multiHtml).not.toContain("—");
  });
});
