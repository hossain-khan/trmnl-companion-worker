import type { DashboardStyle, DisplayMode, PortalSettingsInput } from "../schemas/portal.js";

export interface AccountRow {
  id: string;
  trmnl_user_uuid: string | null;
  plugin_setting_id: number | null;
  access_token_hash: string;
  access_token_enc: string;
  display_mode: DisplayMode;
  dashboard_style: DashboardStyle;
  step_goal: number;
  sleep_goal_min: number;
  screen_goal_min: number;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export async function findAccountById(db: D1Database, id: string): Promise<AccountRow | null> {
  return db.prepare("SELECT * FROM accounts WHERE id = ?").bind(id).first<AccountRow>();
}

export async function findAccountByTokenHash(
  db: D1Database,
  accessTokenHash: string,
): Promise<AccountRow | null> {
  return db
    .prepare("SELECT * FROM accounts WHERE access_token_hash = ?")
    .bind(accessTokenHash)
    .first<AccountRow>();
}

export async function findAccountByUuid(
  db: D1Database,
  trmnlUserUuid: string,
): Promise<AccountRow | null> {
  return db
    .prepare("SELECT * FROM accounts WHERE trmnl_user_uuid = ?")
    .bind(trmnlUserUuid)
    .first<AccountRow>();
}

export async function upsertAccountOnInstall(
  db: D1Database,
  params: {
    accessTokenHash: string;
    accessTokenEnc: string;
    nowIso: string;
  },
): Promise<AccountRow> {
  const existing = await findAccountByTokenHash(db, params.accessTokenHash);
  if (existing) {
    await db
      .prepare(
        "UPDATE accounts SET access_token_enc = ?, updated_at = ? WHERE id = ?",
      )
      .bind(params.accessTokenEnc, params.nowIso, existing.id)
      .run();
    return { ...existing, access_token_enc: params.accessTokenEnc, updated_at: params.nowIso };
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO accounts (
        id, access_token_hash, access_token_enc, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(id, params.accessTokenHash, params.accessTokenEnc, params.nowIso, params.nowIso)
    .run();

  const created = await findAccountById(db, id);
  if (!created) {
    throw new Error("Failed to load newly created account");
  }
  return created;
}

export type LinkInstallResult =
  | { status: "linked"; account: AccountRow }
  | { status: "already_linked"; account: AccountRow }
  | { status: "not_found" }
  | { status: "uuid_conflict" }
  | { status: "uuid_taken" };

/**
 * Finalizes a pending account created during GET /install OAuth exchange.
 * Never creates an account for an unknown bearer token, and uses an atomic
 * conditional UPDATE so concurrent deliveries cannot overwrite a linked UUID.
 */
export async function linkAccountOnInstalledWebhook(
  db: D1Database,
  params: {
    accessTokenHash: string;
    trmnlUserUuid: string;
    pluginSettingId: number | null;
    timezone: string;
    nowIso: string;
  },
): Promise<LinkInstallResult> {
  const existing = await findAccountByTokenHash(db, params.accessTokenHash);
  if (!existing) {
    return { status: "not_found" };
  }

  if (existing.trmnl_user_uuid !== null) {
    if (existing.trmnl_user_uuid === params.trmnlUserUuid) {
      return { status: "already_linked", account: existing };
    }
    return { status: "uuid_conflict" };
  }

  try {
    const updated = await db
      .prepare(
        `UPDATE accounts
         SET trmnl_user_uuid = ?, plugin_setting_id = ?, timezone = ?, updated_at = ?
         WHERE id = ? AND trmnl_user_uuid IS NULL
         RETURNING *`,
      )
      .bind(
        params.trmnlUserUuid,
        params.pluginSettingId,
        params.timezone,
        params.nowIso,
        existing.id,
      )
      .first<AccountRow>();

    if (updated) {
      return { status: "linked", account: updated };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE constraint failed") && msg.includes("trmnl_user_uuid")) {
      return { status: "uuid_taken" };
    }
    throw err;
  }

  // Concurrent delivery won the race; re-read to distinguish idempotent repeat vs conflict.
  const latest = await findAccountByTokenHash(db, params.accessTokenHash);
  if (!latest) {
    return { status: "not_found" };
  }
  if (latest.trmnl_user_uuid === params.trmnlUserUuid) {
    return { status: "already_linked", account: latest };
  }
  return { status: "uuid_conflict" };
}

export async function updateAccountSettings(
  db: D1Database,
  accountId: string,
  settings: PortalSettingsInput,
  nowIso: string,
): Promise<AccountRow | null> {
  await db
    .prepare(
      `UPDATE accounts
       SET display_mode = ?, dashboard_style = COALESCE(?, dashboard_style),
           step_goal = ?, sleep_goal_min = ?, screen_goal_min = ?, timezone = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      settings.display_mode,
      settings.dashboard_style ?? null,
      settings.step_goal,
      settings.sleep_goal_min,
      settings.screen_goal_min,
      settings.timezone,
      nowIso,
      accountId,
    )
    .run();
  return findAccountById(db, accountId);
}

/**
 * Deletes all paired devices, pairing codes, and telemetry rows for an account
 * while keeping the TRMNL plugin installation active.
 */
export async function wipeAccountData(db: D1Database, accountId: string): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM pairing_codes WHERE account_id = ?").bind(accountId),
    db.prepare("DELETE FROM devices WHERE account_id = ?").bind(accountId),
    db.prepare("DELETE FROM health_daily WHERE account_id = ?").bind(accountId),
    db.prepare("DELETE FROM screen_time_daily WHERE account_id = ?").bind(accountId),
  ]);
}

export type UninstallResult = "deleted" | "not_found" | "identity_mismatch";

/**
 * Full teardown on TRMNL uninstall; relies on ON DELETE CASCADE for all child tables.
 * Strictly requires a matching TRMNL bearer token digest (never deletes by UUID alone).
 * If trmnlUserUuid is provided, it must match the installation owned by that token.
 */
export async function deleteAccountOnUninstall(
  db: D1Database,
  params: { accessTokenHash: string; trmnlUserUuid?: string },
): Promise<UninstallResult> {
  const existing = await findAccountByTokenHash(db, params.accessTokenHash);
  if (!existing) {
    return "not_found";
  }

  if (
    params.trmnlUserUuid !== undefined &&
    existing.trmnl_user_uuid !== null &&
    existing.trmnl_user_uuid !== params.trmnlUserUuid
  ) {
    return "identity_mismatch";
  }

  const result =
    params.trmnlUserUuid !== undefined
      ? await db
          .prepare(
            `DELETE FROM accounts
             WHERE access_token_hash = ?
               AND (trmnl_user_uuid IS NULL OR trmnl_user_uuid = ?)`,
          )
          .bind(params.accessTokenHash, params.trmnlUserUuid)
          .run()
      : await db
          .prepare("DELETE FROM accounts WHERE access_token_hash = ?")
          .bind(params.accessTokenHash)
          .run();

  if ((result.meta.changes ?? 0) > 0) {
    return "deleted";
  }

  // Concurrent duplicate uninstall may have deleted the row between our initial read and DELETE.
  const latest = await findAccountByTokenHash(db, params.accessTokenHash);
  if (!latest) {
    return "not_found";
  }
  return "identity_mismatch";
}
