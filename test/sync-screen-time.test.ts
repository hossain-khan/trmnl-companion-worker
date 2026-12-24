import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { getRecentScreenTimeDaily } from "../src/repositories/screen-time.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

async function pairNewDevice(app: ReturnType<typeof createApp>, accountId: string) {
  const { formatted } = await seedPairingCode(accountId, Math.floor(FIXED_NOW_MS / 1000) + 600);
  const res = await app.request(
    "https://companion.example/api/v1/pair",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.8" },
      body: JSON.stringify({ code: formatted, deviceName: "Pixel 9" }),
    },
    env,
  );
  return (await res.json()) as { deviceId: string; ingestToken: string };
}

describe("POST /api/v1/screen-time/sync", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("upserts idempotently and enforces category array cap and 2 KB body limit", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { ingestToken } = await pairNewDevice(app, account.id);

    const basePayload = {
      schemaVersion: 1,
      date: "2026-12-23",
      timezone: "America/New_York",
      screenTime: {
        todayMinutes: 142,
        unlocks: 34,
        last7DaysMinutes: [185, 160, 128, 210, 149, 133, 142],
        categories: [
          { name: "Social", minutes: 48 },
          { name: "Video", minutes: 36 },
          { name: "Productivity", minutes: 31 },
          { name: "Other", minutes: 27 },
        ],
      },
    };

    const res1 = await app.request(
      "https://companion.example/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify(basePayload),
      },
      env,
    );
    expect(res1.status).toBe(200);

    // Idempotent update for the same day
    const updatedPayload = {
      ...basePayload,
      screenTime: { ...basePayload.screenTime, todayMinutes: 165, unlocks: 40 },
    };
    const res2 = await app.request(
      "https://companion.example/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify(updatedPayload),
      },
      env,
    );
    expect(res2.status).toBe(200);

    const rows = await getRecentScreenTimeDaily(env.DB, account.id, 10);
    expect(rows.length).toBe(7);
    expect(rows[rows.length - 1]?.total_minutes).toBe(165);
    expect(rows[rows.length - 1]?.unlocks).toBe(40);

    // > 7 categories -> 400
    const tooManyCategories = await app.request(
      "https://companion.example/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          screenTime: {
            todayMinutes: 80,
            categories: Array.from({ length: 8 }, (_, i) => ({ name: `Cat${i}`, minutes: 10 })),
          },
        }),
      },
      env,
    );
    expect(tooManyCategories.status).toBe(400);

    // > 2 KB payload -> 413
    const oversize = await app.request(
      "https://companion.example/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          timezone: "X".repeat(2200),
          screenTime: { todayMinutes: 50 },
        }),
      },
      env,
    );
    expect(oversize.status).toBe(413);
  });

  it("persists notificationsCount, last7DaysUnlocks, firstUnlockAt, and lastActiveAt without requiring categories", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { ingestToken } = await pairNewDevice(app, account.id);

    const res = await app.request(
      "https://wellbeing.trmnl.us/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          screenTime: {
            todayMinutes: 118,
            unlocks: 34,
            notificationsCount: 68,
            last7DaysMinutes: [180, 150, 118],
            last7DaysUnlocks: [42, 38, 34],
            firstUnlockAt: "2026-12-23T07:12:00-05:00",
            lastActiveAt: "2026-12-23T21:44:00-05:00",
          },
        }),
      },
      env,
    );
    expect(res.status).toBe(200);

    // Partial update preserves extended fields via COALESCE
    const partialRes = await app.request(
      "https://wellbeing.trmnl.us/api/v1/screen-time/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          screenTime: { todayMinutes: 130 },
        }),
      },
      env,
    );
    expect(partialRes.status).toBe(200);

    const rows = await getRecentScreenTimeDaily(env.DB, account.id, 10);
    expect(rows.length).toBe(3);
    expect(rows[0]?.unlocks).toBe(42);
    expect(rows[1]?.unlocks).toBe(38);
    expect(rows[2]?.total_minutes).toBe(130);
    expect(rows[2]?.unlocks).toBe(34);
    expect(rows[2]?.notifications_count).toBe(68);
    expect(rows[2]?.first_unlock_at).toBe("2026-12-23T07:12:00-05:00");
    expect(rows[2]?.last_active_at).toBe("2026-12-23T21:44:00-05:00");
  });
});
