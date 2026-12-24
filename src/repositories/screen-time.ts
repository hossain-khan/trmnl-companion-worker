import { addDaysToIsoDate } from "../lib/date.js";
import type { ScreenTimeCategory, ScreenTimeSyncPayload } from "../schemas/screen-time.js";

export interface ScreenTimeDailyRow {
  account_id: string;
  date: string;
  total_minutes: number;
  unlocks: number | null;
  notifications_count: number | null;
  first_unlock_at: string | null;
  last_active_at: string | null;
  categories_json: string | null;
  updated_at: string;
}

export function parseCategoriesJson(raw: string | null): ScreenTimeCategory[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScreenTimeCategory[]) : [];
  } catch {
    return [];
  }
}

export async function upsertScreenTimeSync(
  db: D1Database,
  params: {
    accountId: string;
    deviceId: string;
    payload: ScreenTimeSyncPayload;
    cutoffDate: string;
    nowIso: string;
  },
): Promise<boolean> {
  const { accountId, deviceId, payload, cutoffDate, nowIso } = params;
  const statements: D1PreparedStatement[] = [];

  // Optional 7-day seed for prior days (oldest -> yesterday).
  // Every write checks commit-time active device ownership so a concurrent wipe/revoke leaves no rows.
  const last7 = payload.screenTime.last7DaysMinutes;
  if (last7 && last7.length > 1) {
    const len = last7.length;
    for (let i = 0; i < len - 1; i++) {
      const daysAgo = len - 1 - i;
      const pastDate = addDaysToIsoDate(payload.date, -daysAgo);
      const pastMinutes = last7[i];
      if (pastDate >= cutoffDate && typeof pastMinutes === "number") {
        statements.push(
          db
            .prepare(
              `INSERT INTO screen_time_daily (account_id, date, total_minutes, updated_at)
               SELECT ?, ?, ?, ?
               WHERE EXISTS (SELECT 1 FROM devices WHERE id = ? AND account_id = ?)
               ON CONFLICT(account_id, date) DO UPDATE SET
                 total_minutes = COALESCE(screen_time_daily.total_minutes, excluded.total_minutes),
                 updated_at = excluded.updated_at`,
            )
            .bind(accountId, pastDate, pastMinutes, nowIso, deviceId, accountId),
        );
      }
    }
  }

  // Optional 7-day seed for prior days' unlock counts (oldest -> yesterday)
  const last7Unlocks = payload.screenTime.last7DaysUnlocks;
  if (last7Unlocks && last7Unlocks.length > 1) {
    const len = last7Unlocks.length;
    for (let i = 0; i < len - 1; i++) {
      const daysAgo = len - 1 - i;
      const pastDate = addDaysToIsoDate(payload.date, -daysAgo);
      const pastUnlocks = last7Unlocks[i];
      if (pastDate >= cutoffDate && typeof pastUnlocks === "number") {
        statements.push(
          db
            .prepare(
              `INSERT INTO screen_time_daily (account_id, date, total_minutes, unlocks, updated_at)
               SELECT ?, ?, 0, ?, ?
               WHERE EXISTS (SELECT 1 FROM devices WHERE id = ? AND account_id = ?)
               ON CONFLICT(account_id, date) DO UPDATE SET
                 unlocks = COALESCE(screen_time_daily.unlocks, excluded.unlocks),
                 updated_at = excluded.updated_at`,
            )
            .bind(accountId, pastDate, pastUnlocks, nowIso, deviceId, accountId),
        );
      }
    }
  }

  const categoriesJson = payload.screenTime.categories
    ? JSON.stringify(payload.screenTime.categories)
    : null;

  statements.push(
    db
      .prepare(
        `INSERT INTO screen_time_daily (
          account_id, date, total_minutes, unlocks, notifications_count,
          first_unlock_at, last_active_at, categories_json, updated_at
        )
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE EXISTS (SELECT 1 FROM devices WHERE id = ? AND account_id = ?)
        ON CONFLICT(account_id, date) DO UPDATE SET
          total_minutes = excluded.total_minutes,
          unlocks = COALESCE(excluded.unlocks, screen_time_daily.unlocks),
          notifications_count = COALESCE(excluded.notifications_count, screen_time_daily.notifications_count),
          first_unlock_at = COALESCE(excluded.first_unlock_at, screen_time_daily.first_unlock_at),
          last_active_at = COALESCE(excluded.last_active_at, screen_time_daily.last_active_at),
          categories_json = COALESCE(excluded.categories_json, screen_time_daily.categories_json),
          updated_at = excluded.updated_at`,
      )
      .bind(
        accountId,
        payload.date,
        payload.screenTime.todayMinutes,
        payload.screenTime.unlocks ?? null,
        payload.screenTime.notificationsCount ?? null,
        payload.screenTime.firstUnlockAt ?? null,
        payload.screenTime.lastActiveAt ?? null,
        categoriesJson,
        nowIso,
        deviceId,
        accountId,
      ),
  );

  // Rolling retention prune (guarded by active device ownership)
  statements.push(
    db
      .prepare(
        `DELETE FROM screen_time_daily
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
               WHEN last_sync_src IS NULL OR last_sync_src = '' THEN 'screen_time'
               WHEN instr(',' || last_sync_src || ',', ',screen_time,') > 0 THEN last_sync_src
               ELSE last_sync_src || ',screen_time'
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
 * Returns up to `limit` most recent daily screen time rows ordered chronologically (oldest -> newest).
 */
export async function getRecentScreenTimeDaily(
  db: D1Database,
  accountId: string,
  limit = 7,
): Promise<ScreenTimeDailyRow[]> {
  const res = await db
    .prepare(
      `SELECT * FROM (
        SELECT * FROM screen_time_daily
        WHERE account_id = ?
        ORDER BY date DESC
        LIMIT ?
      ) ORDER BY date ASC`,
    )
    .bind(accountId, limit)
    .all<ScreenTimeDailyRow>();

  return res.results;
}

export async function pruneStaleScreenTimeRows(db: D1Database, cutoffDate: string): Promise<void> {
  await db.prepare("DELETE FROM screen_time_daily WHERE date < ?").bind(cutoffDate).run();
}
