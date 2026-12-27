import { env } from "cloudflare:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/index.js";
import { createSessionToken, decryptToken, SESSION_COOKIE_NAME, sha256Hex } from "../src/lib/crypto.js";
import { findAccountByTokenHash } from "../src/repositories/accounts.js";
import { listDevicesByAccount } from "../src/repositories/devices.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const ORIGIN = "https://companion.example";
const NOW = Date.parse("2026-12-23T18:00:00Z");
const NOW_SECONDS = NOW / 1000;

function installationFixture() {
  const accessToken = "fixture-trmnl-installation-token";
  let now = NOW;
  const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ access_token: accessToken }));
  const app = createApp({ fetchImpl, nowMs: () => now });
  const callback = `${env.TRMNL_BASE_URL}/plugin_settings/new`;
  const installationUrl = (code: string) => `${ORIGIN}/install?` +
    new URLSearchParams({ code, installation_callback_url: callback });

  function install(code: string) {
    return app.request(installationUrl(code), {}, env);
  }

  function installed(uuid: string, pluginSettingId: number, timezone: string) {
    return app.request(`${ORIGIN}/webhook/installed`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ user: { uuid, plugin_setting_id: pluginSettingId, time_zone_iana: timezone } }),
    }, env);
  }

  return {
    accessToken, app, callback, fetchImpl, install, installed,
    advanceClock: () => { now += 1000; },
    account: async () => findAccountByTokenHash(env.DB, await sha256Hex(accessToken)),
  };
}

describe("TRMNL installation delivery", () => {
  beforeEach(resetDatabase);

  it("reuses the installation on retry and preserves its identity, settings, and paired device", async () => {
    const fixture = installationFixture();
    const uuid = crypto.randomUUID();
    const firstInstall = await fixture.install("original-code");
    expect(firstInstall.status).toBe(302);
    expect(firstInstall.headers.get("Location")).toBe(fixture.callback);
    expect((await fixture.installed(uuid, 42, "America/Toronto")).status).toBe(200);

    const account = (await fixture.account())!;
    const sessionToken = await createSessionToken(uuid, env.SESSION_SECRET, NOW_SECONDS);
    const settings = {
      display_mode: "screen_time",
      dashboard_style: "screen_time_breakdown",
      step_goal: "8500",
      sleep_goal_min: "510",
      screen_goal_min: "120",
    };
    const saved = await fixture.app.request(`${ORIGIN}/portal/settings`, {
      method: "POST",
      headers: {
        Cookie: `${SESSION_COOKIE_NAME}=${sessionToken}`,
        Origin: ORIGIN,
        Accept: "application/json",
      },
      body: new URLSearchParams(settings),
    }, env);
    expect(saved.status).toBe(204);

    const { formatted } = await seedPairingCode(account.id, NOW_SECONDS + 600);
    const paired = await fixture.app.request(`${ORIGIN}/api/v1/pair`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.12" },
      body: JSON.stringify({ code: formatted, deviceName: "Fixture Phone" }),
    }, env);
    expect(paired.status).toBe(201);
    const { deviceId } = await paired.json<{ deviceId: string }>();

    fixture.advanceClock();
    const retried = await fixture.install("retry-code");
    expect(retried.status).toBe(302);
    expect(retried.headers.get("Location")).toBe(fixture.callback);
    expect(fixture.fetchImpl).toHaveBeenCalledTimes(2);
    expect((await fixture.installed(uuid, 99, "UTC")).status).toBe(200);

    const after = (await fixture.account())!;
    expect(after).toMatchObject({
      id: account.id,
      created_at: account.created_at,
      updated_at: new Date(NOW + 1000).toISOString(),
      trmnl_user_uuid: uuid,
      plugin_setting_id: 42,
      timezone: "America/Toronto",
      display_mode: "screen_time",
      dashboard_style: "screen_time_breakdown",
      step_goal: 8500,
      sleep_goal_min: 510,
      screen_goal_min: 120,
    });
    expect(await decryptToken(after.access_token_enc, env.TOKEN_ENCRYPTION_KEY)).toBe(fixture.accessToken);
    expect(await env.DB.prepare("SELECT COUNT(*) FROM accounts").first<number>("COUNT(*)")).toBe(1);
    expect(await listDevicesByAccount(env.DB, account.id)).toMatchObject([
      { id: deviceId, device_name: "Fixture Phone", account_id: account.id },
    ]);
  });

  it.each([false, true])(
    "finalizes overlapping installed webhooks once (conflicting identity: %s)",
    async (conflicting) => {
      const fixture = installationFixture();
      expect((await fixture.install("pending-code")).status).toBe(302);
      const pendingAccount = (await fixture.account())!;
      const owner = crypto.randomUUID();
      const contenders = [
        { uuid: owner, setting: 42, timezone: "America/Toronto" },
        { uuid: conflicting ? crypto.randomUUID() : owner, setting: 99, timezone: "UTC" },
      ];
      const results = await Promise.all(
        contenders.map(({ uuid, setting, timezone }) => fixture.installed(uuid, setting, timezone)),
      );

      expect(results.map((response) => response.status).sort()).toEqual(
        conflicting ? [200, 409] : [200, 200],
      );
      if (conflicting) {
        const rejected = results.find((response) => response.status === 409)!;
        expect(await rejected.json()).toMatchObject({ error: { code: "CONFLICT" } });
      }
      const linked = (await fixture.account())!;
      const winner = contenders.find(({ setting }) => setting === linked.plugin_setting_id);
      expect(winner).toBeDefined();
      if (conflicting) {
        expect(results[contenders.indexOf(winner!)]?.status).toBe(200);
      }
      expect(linked).toMatchObject({
        id: pendingAccount.id,
        trmnl_user_uuid: winner!.uuid,
        timezone: winner!.timezone,
      });
      expect(await env.DB.prepare("SELECT COUNT(*) FROM accounts").first<number>("COUNT(*)")).toBe(1);
    },
  );
});

describe("TRMNL management with remote signing keys", () => {
  beforeEach(resetDatabase);

  async function managementFixture() {
    const { userUuid } = await seedAccount({ nowMs: NOW });
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    const kid = "fixture-key";
    const key = { ...await exportJWK(publicKey), kid, alg: "RS256", use: "sig" };
    const jwt = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid })
      .setSubject(userUuid)
      .setAudience(env.TRMNL_CLIENT_ID)
      .setExpirationTime(NOW_SECONDS + 60)
      .sign(privateKey);
    // The production resolver caches by URL. Each test gets its own endpoint.
    const upstream = `https://jwks-${crypto.randomUUID()}.example.test`;
    const instance = { ...env, TRMNL_BASE_URL: upstream };
    const app = createApp({ nowMs: () => NOW });
    const manageUrl = `${ORIGIN}/manage?` + new URLSearchParams({ uuid: userUuid, jwt });
    return { app, instance, manageUrl, key, endpoint: `${upstream}/.well-known/jwks.json` };
  }

  it("fetches the configured public keys and creates a usable portal session", async ({ onTestFinished }) => {
    const fixture = await managementFixture();
    const fetchJwks = vi.fn<typeof fetch>(async () => Response.json({ keys: [fixture.key] }));
    vi.stubGlobal("fetch", fetchJwks);
    onTestFinished(() => { vi.unstubAllGlobals(); });

    const response = await fixture.app.request(fixture.manageUrl, {}, fixture.instance);
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/portal");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchJwks).toHaveBeenCalledExactlyOnceWith(fixture.endpoint, expect.objectContaining({ method: "GET" }));

    const cookie = response.headers.get("Set-Cookie")?.split(";")[0];
    expect(cookie).toMatch(/^tc_portal_session=/);
    const portal = await fixture.app.request(`${ORIGIN}/portal`, { headers: { Cookie: cookie! } }, fixture.instance);
    expect(portal.status).toBe(200);
    expect(await portal.text()).toContain("Display Preferences");
  });

  it("rejects sign-in cleanly when the key endpoint is unavailable", async ({ onTestFinished }) => {
    const fixture = await managementFixture();
    const fetchJwks = vi.fn<typeof fetch>(async () => new Response("Synthetic upstream outage", { status: 503 }));
    vi.stubGlobal("fetch", fetchJwks);
    onTestFinished(() => { vi.unstubAllGlobals(); });

    const response = await fixture.app.request(fixture.manageUrl, {}, fixture.instance);
    expect(fetchJwks).toHaveBeenCalledExactlyOnceWith(fixture.endpoint, expect.objectContaining({ method: "GET" }));
    expect(response.status).toBe(403);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.has("Set-Cookie")).toBe(false);
    expect(response.headers.has("Location")).toBe(false);
    const errorPage = await response.text();
    expect(errorPage).toContain("Authentication Failed");
    expect(errorPage).toContain("JSON Web Key Set");
    expect(errorPage).not.toContain("Synthetic upstream outage");
  });
});
