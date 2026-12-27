import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { sha256Hex } from "../src/lib/crypto.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

const ORIGIN = "https://companion.example";
const SOURCES = ["health", "screen-time"] as const;

async function pairDevice(app: ReturnType<typeof createApp>, accountId: string, deviceName: string) {
  const { formatted } = await seedPairingCode(accountId, FIXED_NOW_MS / 1000 + 600);
  const res = await app.request(
    `${ORIGIN}/api/v1/pair`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.12" },
      body: JSON.stringify({ code: formatted, deviceName }),
    },
    env,
  );
  expect(res.status).toBe(201);
  const { deviceId, ingestToken } = (await res.json()) as { deviceId: string; ingestToken: string };
  const authorization = `Bearer ${ingestToken}`;

  // Native clients send no cookies, Origin or Referer on either sync route.
  function sync(source: (typeof SOURCES)[number]) {
    const metrics = source === "health" ? { steps: { today: 5000 } } : { screenTime: { todayMinutes: 90 } };
    return app.request(
      `${ORIGIN}/api/v1/${source}/sync`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: authorization },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", ...metrics }),
      },
      env,
    );
  }

  return { deviceId, authorization, sync };
}

describe("pairing & device auth", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("exchanges a valid pairing code once and rejects replay with 400", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { formatted } = await seedPairingCode(
      account.id,
      Math.floor(FIXED_NOW_MS / 1000) + 600,
    );

    const res1 = await app.request(
      "https://companion.example/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.10" },
        body: JSON.stringify({ code: formatted.toLowerCase(), deviceName: "Pixel 9" }),
      },
      env,
    );

    expect(res1.status).toBe(201);
    const body1 = (await res1.json()) as { deviceId: string; ingestToken: string };
    expect(body1.deviceId).toBeTruthy();
    expect(body1.ingestToken.startsWith("tc_live_")).toBe(true);

    // Replay of the exact same code must fail with 400
    const res2 = await app.request(
      "https://companion.example/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.10" },
        body: JSON.stringify({ code: formatted, deviceName: "Pixel 9" }),
      },
      env,
    );
    expect(res2.status).toBe(400);
    const body2 = (await res2.json()) as { error: { code: string } };
    expect(body2.error.code).toBe("INVALID_PAIR_CODE");
  });

  it("redeems a fresh code for exactly one of two simultaneous pairing requests", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { formatted, codeHash } = await seedPairingCode(account.id, FIXED_NOW_MS / 1000 + 600);
    const names = ["Fixture Phone", "Fixture Tablet"];
    const responses = await Promise.all(names.map((deviceName) =>
      app.request(`${ORIGIN}/api/v1/pair`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.10" },
        body: JSON.stringify({ code: formatted, deviceName }),
      }, env),
    ));
    expect(responses.map((response) => response.status).sort()).toEqual([201, 400]);

    const winner = responses.findIndex((response) => response.status === 201);
    const { deviceId, ingestToken } = await responses[winner]!.json<{
      deviceId: string;
      ingestToken: string;
    }>();
    const rejected = await responses[1 - winner]!.json();
    expect(rejected).toMatchObject({ error: { code: "INVALID_PAIR_CODE" } });
    expect(rejected).not.toHaveProperty("ingestToken");

    const devices = await env.DB.prepare("SELECT id, account_id, device_name, token_hash FROM devices").all();
    expect(devices.results).toEqual([{
      id: deviceId,
      account_id: account.id,
      device_name: names[winner],
      token_hash: await sha256Hex(ingestToken),
    }]);
    const usedAt = await env.DB.prepare("SELECT used_at FROM pairing_codes WHERE code_hash = ?")
      .bind(codeHash)
      .first<number>("used_at");
    expect(usedAt).toBe(FIXED_NOW_MS / 1000);
  });

  it("rejects expired pairing codes with 400", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { formatted } = await seedPairingCode(
      account.id,
      Math.floor(FIXED_NOW_MS / 1000) - 10,
    );

    const res = await app.request(
      "https://companion.example/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.11" },
        body: JSON.stringify({ code: formatted, deviceName: "Pixel 9" }),
      },
      env,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("INVALID_PAIR_CODE");
  });

  it("shares 20 hourly uploads across both sources but isolates devices and resets next hour", async () => {
    let nowMs = FIXED_NOW_MS;
    const app = createApp({ nowMs: () => nowMs });
    const { account } = await seedAccount({ nowMs });
    const phone = await pairDevice(app, account.id, "Phone");
    const tablet = await pairDevice(app, account.id, "Tablet");

    for (let round = 0; round < 10; round++) {
      for (const source of SOURCES) {
        expect((await phone.sync(source)).status).toBe(200);
      }
    }

    // The fixed clock starts exactly on the hour.
    nowMs += 3_599_000;
    for (const source of SOURCES) {
      const limited = await phone.sync(source);
      expect(limited.status).toBe(429);
      expect(limited.headers.get("Retry-After")).toBe("1");
      expect(await limited.json()).toMatchObject({ error: { code: "RATE_LIMITED" } });
    }
    const independent = await tablet.sync("health");
    expect(independent.status).toBe(200);
    expect(independent.headers.get("X-RateLimit-Remaining")).toBe("19");

    nowMs += 1000;
    const reset = await phone.sync("screen-time");
    expect(reset.status).toBe(200);
    expect(reset.headers.get("X-RateLimit-Remaining")).toBe("19");
  });

  it("requires a same-origin owner session and revokes only the selected device on both routes", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const owner = await seedAccount({ nowMs: FIXED_NOW_MS });
    const other = await seedAccount({ nowMs: FIXED_NOW_MS });
    const phone = await pairDevice(app, owner.account.id, "Phone");
    const tablet = await pairDevice(app, owner.account.id, "Tablet");
    const revoke = (headers: Record<string, string>) =>
      app.request(`${ORIGIN}/api/v1/devices/${phone.deviceId}`, { method: "DELETE", headers }, env);

    const bearer = { Authorization: phone.authorization };
    expect((await app.request(`${ORIGIN}/portal`, { headers: bearer }, env)).status).toBe(401);
    expect((await revoke(bearer)).status).toBe(401);
    const crossSite = await revoke({ Cookie: owner.sessionCookie, Origin: "https://other.example" });
    expect(crossSite.status).toBe(403);
    expect((await revoke({ Cookie: other.sessionCookie, Origin: ORIGIN })).status).toBe(404);

    for (const source of SOURCES) {
      expect((await phone.sync(source)).status).toBe(200);
      expect((await tablet.sync(source)).status).toBe(200);
    }

    expect((await revoke({ Cookie: owner.sessionCookie, Origin: ORIGIN })).status).toBe(200);
    for (const source of SOURCES) {
      const denied = await phone.sync(source);
      expect(denied.status).toBe(401);
      expect(await denied.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
      expect((await tablet.sync(source)).status).toBe(200);
    }
  });

  it("enforces 10/min per-IP rate limit on /api/v1/pair with Retry-After", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });

    for (let i = 0; i < 10; i++) {
      const res = await app.request(
        "https://companion.example/api/v1/pair",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.99" },
          body: JSON.stringify({ code: "ABCD-EFGH", deviceName: "Pixel" }),
        },
        env,
      );
      expect(res.status).toBe(400);
    }

    const limited = await app.request(
      "https://companion.example/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.99" },
        body: JSON.stringify({ code: "ABCD-EFGH", deviceName: "Pixel" }),
      },
      env,
    );
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
