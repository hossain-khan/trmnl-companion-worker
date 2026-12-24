export async function createPairingCode(
  db: D1Database,
  params: {
    codeHash: string;
    accountId: string;
    expiresAt: number;
  },
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO pairing_codes (code_hash, account_id, expires_at, used_at)
       VALUES (?, ?, ?, NULL)`,
    )
    .bind(params.codeHash, params.accountId, params.expiresAt)
    .run();
}

/**
 * Atomically marks an unexpired, unused pairing code as consumed and returns its `account_id`.
 * Immune to TOCTOU races and replay attacks.
 */
export async function consumePairingCodeAtomically(
  db: D1Database,
  params: {
    codeHash: string;
    nowSeconds: number;
  },
): Promise<string | null> {
  const row = await db
    .prepare(
      `UPDATE pairing_codes
       SET used_at = ?
       WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?
       RETURNING account_id`,
    )
    .bind(params.nowSeconds, params.codeHash, params.nowSeconds)
    .first<{ account_id: string }>();

  return row?.account_id ?? null;
}

/**
 * Atomically redeems an unexpired, unused pairing code and registers the new device
 * in a single D1 batch transaction so a concurrent wipe or replay cannot leave an
 * orphaned device or consume a code twice.
 */
export async function redeemPairingCodeAndCreateDevice(
  db: D1Database,
  params: {
    codeHash: string;
    nowSeconds: number;
    deviceId: string;
    deviceName: string;
    tokenHash: string;
    nowIso: string;
  },
): Promise<string | null> {
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO devices (id, account_id, device_name, token_hash, created_at)
         SELECT ?, account_id, ?, ?, ?
         FROM pairing_codes
         WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?`,
      )
      .bind(
        params.deviceId,
        params.deviceName,
        params.tokenHash,
        params.nowIso,
        params.codeHash,
        params.nowSeconds,
      ),
    db
      .prepare(
        `UPDATE pairing_codes
         SET used_at = ?
         WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?
         RETURNING account_id`,
      )
      .bind(params.nowSeconds, params.codeHash, params.nowSeconds),
  ]);

  const insertedRows = results[0]?.meta.changes ?? 0;
  const consumed = results[1]?.results?.[0] as { account_id?: string } | undefined;
  if (insertedRows > 0 && consumed?.account_id) {
    return consumed.account_id;
  }
  return null;
}

export async function pruneExpiredPairingCodes(
  db: D1Database,
  nowSeconds: number,
): Promise<void> {
  await db
    .prepare("DELETE FROM pairing_codes WHERE expires_at < ? OR used_at IS NOT NULL")
    .bind(nowSeconds)
    .run();
}
