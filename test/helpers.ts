import { env } from "cloudflare:test";
import {
  createSessionToken,
  encryptToken,
  generatePairCode,
  SESSION_COOKIE_NAME,
  sha256Hex,
} from "../src/lib/crypto.js";
import { linkAccountOnInstalledWebhook } from "../src/repositories/accounts.js";
import { createPairingCode } from "../src/repositories/pairing.js";

export async function resetDatabase(): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM rate_limits"),
    env.DB.prepare("DELETE FROM screen_time_daily"),
    env.DB.prepare("DELETE FROM health_daily"),
    env.DB.prepare("DELETE FROM devices"),
    env.DB.prepare("DELETE FROM pairing_codes"),
    env.DB.prepare("DELETE FROM accounts"),
  ]);
}

export async function seedAccount(params?: {
  trmnlToken?: string;
  userUuid?: string;
  pluginSettingId?: number;
  nowMs?: number;
}) {
  const trmnlToken = params?.trmnlToken ?? `trmnl_tok_${crypto.randomUUID()}`;
  const userUuid = params?.userUuid ?? crypto.randomUUID();
  const nowIso = new Date(params?.nowMs ?? Date.now()).toISOString();

  const account = await linkAccountOnInstalledWebhook(env.DB, {
    accessTokenHash: await sha256Hex(trmnlToken),
    accessTokenEnc: await encryptToken(trmnlToken, env.TOKEN_ENCRYPTION_KEY),
    trmnlUserUuid: userUuid,
    pluginSettingId: params?.pluginSettingId ?? 42,
    timezone: "America/New_York",
    nowIso,
  });

  const sessionToken = await createSessionToken(
    userUuid,
    env.SESSION_SECRET,
    Math.floor((params?.nowMs ?? Date.now()) / 1000),
  );

  return {
    account,
    trmnlToken,
    userUuid,
    sessionCookie: `${SESSION_COOKIE_NAME}=${sessionToken}`,
  };
}

export async function seedPairingCode(accountId: string, expiresAtSec: number) {
  const { raw, formatted } = generatePairCode();
  const codeHash = await sha256Hex(raw);
  await createPairingCode(env.DB, { codeHash, accountId, expiresAt: expiresAtSec });
  return { raw, formatted, codeHash };
}
