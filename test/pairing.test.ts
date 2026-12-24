import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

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

  it("revokes a device via portal session and immediately returns 401 on next sync", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const accA = await seedAccount({ nowMs: FIXED_NOW_MS });
    const accB = await seedAccount({ nowMs: FIXED_NOW_MS });

    const { formatted } = await seedPairingCode(
      accA.account.id,
      Math.floor(FIXED_NOW_MS / 1000) + 600,
    );

    const pairRes = await app.request(
      "https://companion.example/api/v1/pair",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.12" },
        body: JSON.stringify({ code: formatted, deviceName: "Pixel 9" }),
      },
      env,
    );
    const { deviceId, ingestToken } = (await pairRes.json()) as {
      deviceId: string;
      ingestToken: string;
    };

    // Account B cannot revoke Account A's device
    const crossRevoke = await app.request(
      `https://companion.example/api/v1/devices/${deviceId}`,
      {
        method: "DELETE",
        headers: { Cookie: accB.sessionCookie, Origin: "https://companion.example" },
      },
      env,
    );
    expect(crossRevoke.status).toBe(404);

    // Account A revokes its own device
    const revokeRes = await app.request(
      `https://companion.example/api/v1/devices/${deviceId}`,
      {
        method: "DELETE",
        headers: { Cookie: accA.sessionCookie, Origin: "https://companion.example" },
      },
      env,
    );
    expect(revokeRes.status).toBe(200);

    // Sync with revoked token -> 401
    const syncRes = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ingestToken}`,
        },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", steps: { today: 5000 } }),
      },
      env,
    );
    expect(syncRes.status).toBe(401);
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
