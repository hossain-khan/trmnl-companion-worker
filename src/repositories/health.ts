import { addDaysToIsoDate } from "../lib/date.js";
import type { HealthSyncPayload, WorkoutEntry } from "../schemas/health.js";

export interface HealthDailyRow {
  account_id: string;
  date: string;
  steps: number | null;
  active_calories_kcal: number | null;
  total_calories_kcal: number | null;
  distance_meters: number | null;
  floors_climbed: number | null;
  sleep_total_min: number | null;
  sleep_awake_min: number | null;
  sleep_light_min: number | null;
  sleep_deep_min: number | null;
  sleep_rem_min: number | null;
  hr_resting_bpm: number | null;
  hr_min_bpm: number | null;
  hr_max_bpm: number | null;
  hr_avg_bpm: number | null;
  hr_peak_bpm: number | null;
  hrv_rmssd_ms: number | null;
  spo2_percent: number | null;
  respiratory_rate_bpm: number | null;
  workouts_json: string | null;
  updated_at: string;
}

export function parseWorkoutsJson(raw: string | null): WorkoutEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkoutEntry[]) : [];
  } catch {
    return [];
  }
}

export async function upsertHealthSync(
  db: D1Database,
  params: {
    accountId: string;
    deviceId: string;
    payload: HealthSyncPayload;
    cutoffDate: string;
    nowIso: string;
  },
): Promise<boolean> {
  const { accountId, deviceId, payload, cutoffDate, nowIso } = params;
  const statements: D1PreparedStatement[] = [];

  // Optional 7-day seed for prior days (oldest -> yesterday); does not overwrite richer existing rows.
  // Every write checks commit-time active device ownership so a concurrent wipe/revoke leaves no rows.
  const last7 = payload.steps?.last7Days;
  if (last7 && last7.length > 1) {
    const len = last7.length;
    for (let i = 0; i < len - 1; i++) {
      const daysAgo = len - 1 - i;
      const pastDate = addDaysToIsoDate(payload.date, -daysAgo);
      const pastSteps = last7[i];
      if (pastDate >= cutoffDate && typeof pastSteps === "number") {
        statements.push(
          db
            .prepare(
              `INSERT INTO health_daily (account_id, date, steps, updated_at)
               SELECT ?, ?, ?, ?
               WHERE EXISTS (SELECT 1 FROM devices WHERE id = ? AND account_id = ?)
               ON CONFLICT(account_id, date) DO UPDATE SET
                 steps = COALESCE(health_daily.steps, excluded.steps),
                 updated_at = excluded.updated_at`,
            )
            .bind(accountId, pastDate, pastSteps, nowIso, deviceId, accountId),
        );
      }
    }
  }

  // Upsert today's full health snapshot (guarded by active device ownership)
  const workoutsJson = payload.workouts ? JSON.stringify(payload.workouts) : null;
  statements.push(
    db
      .prepare(
        `INSERT INTO health_daily (
          account_id, date, steps, active_calories_kcal, total_calories_kcal, distance_meters, floors_climbed,
          sleep_total_min, sleep_awake_min, sleep_light_min, sleep_deep_min, sleep_rem_min,
          hr_resting_bpm, hr_min_bpm, hr_max_bpm, hr_avg_bpm, hr_peak_bpm,
          hrv_rmssd_ms, spo2_percent, respiratory_rate_bpm, workouts_json, updated_at
        )
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE EXISTS (SELECT 1 FROM devices WHERE id = ? AND account_id = ?)
        ON CONFLICT(account_id, date) DO UPDATE SET
          steps = COALESCE(excluded.steps, health_daily.steps),
          active_calories_kcal = COALESCE(excluded.active_calories_kcal, health_daily.active_calories_kcal),
          total_calories_kcal = COALESCE(excluded.total_calories_kcal, health_daily.total_calories_kcal),
          distance_meters = COALESCE(excluded.distance_meters, health_daily.distance_meters),
          floors_climbed = COALESCE(excluded.floors_climbed, health_daily.floors_climbed),
          sleep_total_min = COALESCE(excluded.sleep_total_min, health_daily.sleep_total_min),
          sleep_awake_min = COALESCE(excluded.sleep_awake_min, health_daily.sleep_awake_min),
          sleep_light_min = COALESCE(excluded.sleep_light_min, health_daily.sleep_light_min),
          sleep_deep_min = COALESCE(excluded.sleep_deep_min, health_daily.sleep_deep_min),
          sleep_rem_min = COALESCE(excluded.sleep_rem_min, health_daily.sleep_rem_min),
          hr_resting_bpm = COALESCE(excluded.hr_resting_bpm, health_daily.hr_resting_bpm),
          hr_min_bpm = COALESCE(excluded.hr_min_bpm, health_daily.hr_min_bpm),
          hr_max_bpm = COALESCE(excluded.hr_max_bpm, health_daily.hr_max_bpm),
          hr_avg_bpm = COALESCE(excluded.hr_avg_bpm, health_daily.hr_avg_bpm),
          hr_peak_bpm = COALESCE(excluded.hr_peak_bpm, health_daily.hr_peak_bpm),
          hrv_rmssd_ms = COALESCE(excluded.hrv_rmssd_ms, health_daily.hrv_rmssd_ms),
          spo2_percent = COALESCE(excluded.spo2_percent, health_daily.spo2_percent),
          respiratory_rate_bpm = COALESCE(excluded.respiratory_rate_bpm, health_daily.respiratory_rate_bpm),
          workouts_json = COALESCE(excluded.workouts_json, health_daily.workouts_json),
          updated_at = excluded.updated_at`,
      )
      .bind(
        accountId,
        payload.date,
        payload.steps?.today ?? null,
        payload.activeCaloriesKcal ?? null,
        payload.totalCaloriesKcal ?? null,
        payload.distanceMeters ?? null,
        payload.floorsClimbed ?? null,
        payload.sleep?.totalMinutes ?? null,
        payload.sleep?.stages?.awake ?? null,
        payload.sleep?.stages?.light ?? null,
        payload.sleep?.stages?.deep ?? null,
        payload.sleep?.stages?.rem ?? null,
        payload.heartRate?.restingBpm ?? null,
        payload.heartRate?.minBpm ?? null,
        payload.heartRate?.maxBpm ?? null,
        payload.heartRate?.avgBpm ?? null,
        payload.heartRate?.peakBpm ?? null,
        payload.hrvRmssdMs ?? null,
        payload.spo2Percent ?? null,
        payload.respiratoryRateBpm ?? null,
        workoutsJson,
        nowIso,
        deviceId,
        accountId,
      ),
  );

  // Rolling retention prune (guarded by active device ownership)
  statements.push(
    db
      .prepare(
        `DELETE FROM health_daily
         WHERE account_id = ? AND date < ?
           AND EXISTS (SELECT 1 FROM devices WHERE id = ? AND account_id = ?)`,
      )
      .bind(accountId, cutoffDate, deviceId, accountId),
  );

  // Touch device last_sync metadata (accumulate all synced sources without duplicates)
  statements.push(
    db
      .prepare(
        `UPDATE devices
         SET last_sync_at = ?,
             last_sync_src = CASE
               WHEN last_sync_src IS NULL OR last_sync_src = '' THEN 'health'
               WHEN instr(',' || last_sync_src || ',', ',health,') > 0 THEN last_sync_src
               ELSE last_sync_src || ',health'
             END
         WHERE id = ? AND account_id = ?`,
      )
      .bind(nowIso, deviceId, accountId),
  );

  const results = await db.batch(statements);
  const deviceTouchResult = results[results.length - 1];
  return (deviceTouchResult?.meta.changes ?? 0) > 0;
}

/**
 * Returns up to `limit` most recent daily health rows ordered chronologically (oldest -> newest).
 */
export async function getRecentHealthDaily(
  db: D1Database,
  accountId: string,
  limit = 7,
): Promise<HealthDailyRow[]> {
  const res = await db
    .prepare(
      `SELECT * FROM (
        SELECT * FROM health_daily
        WHERE account_id = ?
        ORDER BY date DESC
        LIMIT ?
      ) ORDER BY date ASC`,
    )
    .bind(accountId, limit)
    .all<HealthDailyRow>();

  return res.results;
}

export async function pruneStaleHealthRows(db: D1Database, cutoffDate: string): Promise<void> {
  await db.prepare("DELETE FROM health_daily WHERE date < ?").bind(cutoffDate).run();
}
