export interface DeviceRow {
  id: string;
  account_id: string;
  device_name: string;
  token_hash: string;
  last_sync_at: string | null;
  last_sync_src: string | null;
  created_at: string;
}

export type PublicDeviceSummary = Omit<DeviceRow, "token_hash">;

export async function createDevice(
  db: D1Database,
  params: {
    id: string;
    accountId: string;
    deviceName: string;
    tokenHash: string;
    nowIso: string;
  },
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO devices (id, account_id, device_name, token_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(params.id, params.accountId, params.deviceName, params.tokenHash, params.nowIso)
    .run();
}

export async function findDeviceByTokenHash(
  db: D1Database,
  tokenHash: string,
): Promise<DeviceRow | null> {
  return db
    .prepare("SELECT * FROM devices WHERE token_hash = ?")
    .bind(tokenHash)
    .first<DeviceRow>();
}

export async function listDevicesByAccount(
  db: D1Database,
  accountId: string,
): Promise<PublicDeviceSummary[]> {
  const res = await db
    .prepare(
      `SELECT id, account_id, device_name, last_sync_at, last_sync_src, created_at
       FROM devices
       WHERE account_id = ?
       ORDER BY created_at DESC`,
    )
    .bind(accountId)
    .all<PublicDeviceSummary>();

  return res.results;
}

/**
 * Deletes a paired device scoped to `accountId`. Returns true if a device was deleted.
 */
export async function revokeDevice(
  db: D1Database,
  params: { deviceId: string; accountId: string },
): Promise<boolean> {
  const result = await db
    .prepare("DELETE FROM devices WHERE id = ? AND account_id = ?")
    .bind(params.deviceId, params.accountId)
    .run();
  return (result.meta.changes ?? 0) > 0;
}
