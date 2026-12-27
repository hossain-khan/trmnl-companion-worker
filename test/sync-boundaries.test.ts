import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/index.js";
import { resetDatabase, seedAccount, seedPairingCode } from "./helpers.js";

const ORIGIN = "https://companion.example";
const NOW = Date.parse("2027-01-01T00:01:00Z");
const TODAY = "2027-01-01";
const SOURCES = {
  health: {
    table: "health_daily",
    metricColumn: "steps",
    metrics: { steps: { today: 5000, last7Days: [4000, 5000] } },
  },
  "screen-time": {
    table: "screen_time_daily",
    metricColumn: "total_minutes",
    metrics: { screenTime: { todayMinutes: 90, last7DaysMinutes: [60, 90] } },
  },
} as const;
type Source = keyof typeof SOURCES;
const sourceNames = Object.keys(SOURCES) as Source[];

function syncPayload(source: Source, date: string) {
  return JSON.stringify({ schemaVersion: 1, date, ...SOURCES[source].metrics });
}

async function syncFixture(retentionDays = "30") {
  const app = createApp({ nowMs: () => NOW });
  const instance = { ...env, RETENTION_DAYS: retentionDays };
  const { account, sessionCookie } = await seedAccount({ nowMs: NOW });
  const { formatted } = await seedPairingCode(account.id, NOW / 1000 + 600);
  const paired = await app.request(`${ORIGIN}/api/v1/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.34" },
    body: JSON.stringify({ code: formatted, deviceName: "Sync fixture phone" }),
  }, instance);
  expect(paired.status).toBe(201);
  const { deviceId, ingestToken } = await paired.json<{ deviceId: string; ingestToken: string }>();

  async function sync(source: Source, body: string | ReadableStream<Uint8Array>) {
    return app.request(`${ORIGIN}/api/v1/${source}/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ingestToken}` },
      body,
    }, instance);
  }

  function removeAccess(action: "revoke" | "wipe") {
    const path = action === "revoke" ? `devices/${deviceId}/revoke` : "data/delete";
    return app.request(`${ORIGIN}/portal/${path}`, {
      method: "POST",
      headers: { Cookie: sessionCookie, Origin: ORIGIN },
    }, instance);
  }

  async function dates(source: Source) {
    const { results } = await env.DB.prepare(
      `SELECT date FROM ${SOURCES[source].table} WHERE account_id = ? ORDER BY date`,
    ).bind(account.id).all<{ date: string }>();
    return results.map(({ date }) => date);
  }

  return { account, deviceId, sync, removeAccess, dates };
}

function pauseAtBodyRead(payload: string) {
  let reading!: () => void;
  let release!: () => void;
  const started = new Promise<void>((resolve) => { reading = resolve; });
  const resume = new Promise<void>((resolve) => { release = resolve; });
  // A zero buffer makes pull wait for the handler to read after bearer authentication.
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      reading();
      await resume;
      controller.enqueue(new TextEncoder().encode(payload));
      controller.close();
    },
  }, { highWaterMark: 0 });
  return { body, started, release };
}

describe.each(sourceNames)("%s sync boundaries", (source) => {
  beforeEach(resetDatabase);

  it.each(["revoke", "wipe"] as const)("rejects an in-flight sync after a portal %s", async (action) => {
    const fixture = await syncFixture();
    // Both sources have existing history. The paused request would add an older day and trends.
    for (const name of sourceNames) {
      expect((await fixture.sync(name, syncPayload(name, TODAY))).status).toBe(200);
    }
    const before = await Promise.all(sourceNames.map(fixture.dates));
    const paused = pauseAtBodyRead(syncPayload(source, "2026-12-30"));
    const pending = fixture.sync(source, paused.body);
    try {
      // If the handler returns before reading, fail immediately instead of waiting on the latch.
      const phase = await Promise.race([
        paused.started.then(() => "reading"),
        pending.then((response) => response.status),
      ]);
      expect(phase).toBe("reading");
      expect((await fixture.removeAccess(action)).status).toBe(200);
      const device = await env.DB.prepare("SELECT id FROM devices WHERE id = ?").bind(fixture.deviceId).first();
      expect(device).toBeNull();
    } finally {
      paused.release();
    }

    const denied = await pending;
    expect(denied.status).toBe(401);
    expect(await denied.json()).toMatchObject({
      error: { code: "UNAUTHORIZED", message: "Device token is no longer active." },
    });
    expect(await Promise.all(sourceNames.map(fixture.dates))).toEqual(action === "revoke" ? before : [[], []]);
    expect(await env.DB.prepare("SELECT id FROM accounts WHERE id = ?").bind(fixture.account.id).first())
      .toEqual({ id: fixture.account.id });
  });

  it("enforces date bounds and prunes only rows older than a custom retention cutoff", async () => {
    const fixture = await syncFixture("3");
    // January 1 UTC with three days of retention gives a December 29 storage
    // cutoff and a December 28 inclusive upload floor.
    const cases = [
      { date: "2026-12-27", status: 400 },
      { date: "2026-12-28", status: 200 },
      { date: "2026-12-29", status: 200 },
      { date: TODAY, status: 200 },
      { date: "2027-01-02", status: 200 },
      { date: "2027-01-03", status: 400 },
    ] as const;

    // Seed a stale row that must be deleted even though it can no longer be uploaded.
    const { table, metricColumn } = SOURCES[source];
    await env.DB.prepare(
      `INSERT INTO ${table} (account_id, date, ${metricColumn}, updated_at) VALUES (?, ?, ?, ?)`,
    ).bind(fixture.account.id, "2026-12-27", 50, "2026-12-27T00:00:00Z").run();
    expect(await fixture.dates(source)).toEqual(["2026-12-27"]);

    for (const { date, status } of cases) {
      const response = await fixture.sync(source, syncPayload(source, date));
      expect(response.status, date).toBe(status);
      if (status === 400) {
        expect(await response.json()).toMatchObject({ error: { code: "INVALID_DATE" } });
      } else {
        expect(await response.json()).toMatchObject({ ok: true, date });
      }
      if (date === "2026-12-28") expect(await fixture.dates(source)).toEqual([]);
    }

    expect(await fixture.dates(source)).toEqual(["2026-12-29", "2026-12-31", TODAY, "2027-01-02"]);
  });
});
