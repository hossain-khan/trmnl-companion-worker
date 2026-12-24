import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { getRecentHealthDaily } from "../src/repositories/health.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const FIXED_NOW_MS = Date.parse("2026-12-23T18:00:00Z");

async function pairNewDevice(app: ReturnType<typeof createApp>, accountId: string) {
  const { formatted } = await seedPairingCode(accountId, Math.floor(FIXED_NOW_MS / 1000) + 600);
  const res = await app.request(
    "https://companion.example/api/v1/pair",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.5" },
      body: JSON.stringify({ code: formatted, deviceName: "Pixel 9" }),
    },
    env,
  );
  return (await res.json()) as { deviceId: string; ingestToken: string };
}

describe("POST /api/v1/health/sync", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("upserts today's health metrics, seeds 7-day steps, and prunes rows older than 30 days", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { ingestToken } = await pairNewDevice(app, account.id);

    // Insert an old row (> 30 days old) that must be pruned on sync
    await env.DB.prepare(
      "INSERT INTO health_daily (account_id, date, steps, updated_at) VALUES (?, ?, ?, ?)",
    )
      .bind(account.id, "2026-11-01", 3000, "2026-11-01T12:00:00Z")
      .run();

    const payload = {
      schemaVersion: 1,
      date: "2026-12-23",
      timezone: "America/New_York",
      capturedAt: "2026-12-23T18:00:00-05:00",
      steps: {
        today: 8420,
        last7Days: [9100, 10250, 7400, 11020, 6800, 9540, 8420],
      },
      activeCaloriesKcal: 465,
      sleep: {
        totalMinutes: 438,
        stages: { awake: 24, light: 212, deep: 96, rem: 106 },
      },
      heartRate: { restingBpm: 58, peakBpm: 146 },
      hrvRmssdMs: 52,
      workouts: [{ type: "running", durationMinutes: 35, caloriesKcal: 340 }],
    };

    const res = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ingestToken}`,
        },
        body: JSON.stringify(payload),
      },
      env,
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      date: "2026-12-23",
      nextRecommendedSyncMinutes: 60,
    });

    const rows = await getRecentHealthDaily(env.DB, account.id, 10);
    expect(rows.length).toBe(7);
    expect(rows.some((r) => r.date === "2026-11-01")).toBe(false);
    expect(rows[rows.length - 1]?.steps).toBe(8420);
    expect(rows[rows.length - 1]?.sleep_deep_min).toBe(96);
  });

  it("rejects unknown fields (400), future dates (400), bad content-type (415), and oversize payloads (413)", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { ingestToken } = await pairNewDevice(app, account.id);

    // 415 Unsupported Media Type
    const badType = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "text/plain", Authorization: `Bearer ${ingestToken}` },
        body: "{}",
      },
      env,
    );
    expect(badType.status).toBe(415);

    // 400 Strict unknown field
    const unknownField = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", extraSneakyField: true }),
      },
      env,
    );
    expect(unknownField.status).toBe(400);

    // 400 Future date (> +1 day)
    const futureDate = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-26", steps: { today: 100 } }),
      },
      env,
    );
    expect(futureDate.status).toBe(400);

    // 413 Oversize (> 4 KB)
    const hugeBody = JSON.stringify({
      schemaVersion: 1,
      date: "2026-12-23",
      timezone: "A".repeat(4500),
    });
    const oversize = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: hugeBody,
      },
      env,
    );
    expect(oversize.status).toBe(413);
  });

  it("isolates synced data strictly per account", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const accA = await seedAccount({ nowMs: FIXED_NOW_MS });
    const accB = await seedAccount({ nowMs: FIXED_NOW_MS });
    const devA = await pairNewDevice(app, accA.account.id);

    const res = await app.request(
      "https://companion.example/api/v1/health/sync",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${devA.ingestToken}`,
        },
        body: JSON.stringify({ schemaVersion: 1, date: "2026-12-23", steps: { today: 7777 } }),
      },
      env,
    );
    expect(res.status).toBe(200);

    expect((await getRecentHealthDaily(env.DB, accA.account.id)).length).toBe(1);
    expect((await getRecentHealthDaily(env.DB, accB.account.id)).length).toBe(0);
  });

  it("persists extended Pixel/Health Connect metrics, preserves via COALESCE on partial updates, and rejects workout title/notes", async () => {
    const app = createApp({ nowMs: () => FIXED_NOW_MS });
    const { account } = await seedAccount({ nowMs: FIXED_NOW_MS });
    const { ingestToken } = await pairNewDevice(app, account.id);

    const fullRes = await app.request(
      "https://companion.trmnl.us/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          totalCaloriesKcal: 2180,
          distanceMeters: 6420,
          floorsClimbed: 14,
          heartRate: { restingBpm: 56, minBpm: 50, maxBpm: 152, avgBpm: 67, peakBpm: 152 },
          spo2Percent: 97.4,
          respiratoryRateBpm: 14.5,
          workouts: [{ type: "running", durationMinutes: 35, caloriesKcal: 340, distanceMeters: 5200 }],
        }),
      },
      env,
    );
    expect(fullRes.status).toBe(200);

    // Partial update (only steps) must preserve all extended fields via COALESCE
    const partialRes = await app.request(
      "https://companion.trmnl.us/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          steps: { today: 9100 },
        }),
      },
      env,
    );
    expect(partialRes.status).toBe(200);

    const rows = await getRecentHealthDaily(env.DB, account.id, 5);
    const today = rows[0]!;
    expect(today.steps).toBe(9100);
    expect(today.total_calories_kcal).toBe(2180);
    expect(today.distance_meters).toBe(6420);
    expect(today.floors_climbed).toBe(14);
    expect(today.hr_resting_bpm).toBe(56);
    expect(today.hr_min_bpm).toBe(50);
    expect(today.hr_max_bpm).toBe(152);
    expect(today.hr_avg_bpm).toBe(67);
    expect(today.spo2_percent).toBe(97.4);
    expect(today.respiratory_rate_bpm).toBe(14.5);

    // Privacy invariant: workout title/notes must be rejected by .strict()
    const badWorkout = await app.request(
      "https://companion.trmnl.us/api/v1/health/sync",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
        body: JSON.stringify({
          schemaVersion: 1,
          date: "2026-12-23",
          workouts: [{ type: "running", durationMinutes: 20, title: "Morning run" }],
        }),
      },
      env,
    );
    expect(badWorkout.status).toBe(400);
  });
});
