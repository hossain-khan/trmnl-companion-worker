import { addDaysToIsoDate } from "../lib/date.js";
import type { ScreenTimeCategory, ScreenTimeSyncPayload } from "../schemas/screen-time.js";

export interface ScreenTimeDailyRow {
  account_id: string;
  date: string;
  total_minutes: number;
  unlocks: number | null;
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
): Promise<void> {
  const { accountId, deviceId, payload, cutoffDate, nowIso } = params;
  const statements: D1PreparedStatement[] = [];

  // Optional 7-day seed for prior days (oldest -> yesterday)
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
               VALUES (?, ?, ?, ?)
               ON CONFLICT(account_id, date) DO UPDATE SET
                 total_minutes = COALESCE(screen_time_daily.total_minutes, excluded.total_minutes),
                 updated_at = excluded.updated_at`,
            )
            .bind(accountId, pastDate, pastMinutes, nowIso),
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
          account_id, date, total_minutes, unlocks, categories_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(account_id, date) DO UPDATE SET
          total_minutes = excluded.total_minutes,
          unlocks = COALESCE(excluded.unlocks, screen_time_daily.unlocks),
          categories_json = COALESCE(excluded.categories_json, screen_time_daily.categories_json),
          updated_at = excluded.updated_at`,
      )
      .bind(
        accountId,
        payload.date,
        payload.screenTime.todayMinutes,
        payload.screenTime.unlocks ?? null,
        categoriesJson,
        nowIso,
      ),
  );

  // Rolling retention prune
  statements.push(
    db
      .prepare("DELETE FROM screen_time_daily WHERE account_id = ? AND date < ?")
      .bind(accountId, cutoffDate),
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
         WHERE id = ?`,
      )
      .bind(nowIso, deviceId),
  );

  await db.batch(statements);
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
