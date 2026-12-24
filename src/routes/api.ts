import { Hono } from "hono";
import { getRetentionDays, type AppContextEnv, type AppRuntimeDeps } from "../env.js";
import { generateIngestToken, normalizePairCode, sha256Hex } from "../lib/crypto.js";
import { getRetentionCutoffDate, isWithinSyncDateWindow } from "../lib/date.js";
import { apiError, logStructured, readJsonWithLimit } from "../lib/http.js";
import { bearerAuthMiddleware } from "../middleware/bearer-auth.js";
import { createRateLimitMiddleware, getClientIpHash } from "../middleware/rate-limit.js";
import { createSessionAuthMiddleware } from "../middleware/session-auth.js";
import { revokeDevice } from "../repositories/devices.js";
import { upsertHealthSync } from "../repositories/health.js";
import { redeemPairingCodeAndCreateDevice } from "../repositories/pairing.js";
import { upsertScreenTimeSync } from "../repositories/screen-time.js";
import { healthSyncSchema } from "../schemas/health.js";
import { pairRequestSchema } from "../schemas/pair.js";
import { screenTimeSyncSchema } from "../schemas/screen-time.js";

const PAIR_MAX_BYTES = 1024; // 1 KB
const HEALTH_SYNC_MAX_BYTES = 4096; // 4 KB
const SCREEN_TIME_SYNC_MAX_BYTES = 2048; // 2 KB

export function createApiRoutes(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();

  const pairRateLimit = createRateLimitMiddleware({
    scope: "pair",
    limit: 10,
    windowSeconds: 60,
    keyExtractor: (c) => getClientIpHash(c.req.raw),
    nowMs,
  });

  const syncRateLimit = createRateLimitMiddleware({
    scope: "sync",
    limit: 20,
    windowSeconds: 3600,
    keyExtractor: (c) => c.get("deviceId") ?? "unknown",
    nowMs,
  });

  const sessionAuthJson = createSessionAuthMiddleware({ nowMs, jsonResponse: true });

  /**
   * POST /api/v1/pair
   * Atomically exchanges a single-use 8-char pairing code for a device Bearer token.
   */
  router.post("/pair", pairRateLimit, async (c) => {
    const start = nowMs();
    c.header("Cache-Control", "no-store");
    const parsedBody = await readJsonWithLimit(c.req.raw, PAIR_MAX_BYTES);
    if (!parsedBody.ok) {
      return apiError(c, parsedBody.status, parsedBody.code, parsedBody.message);
    }

    const validated = pairRequestSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return apiError(
        c,
        400,
        "VALIDATION_ERROR",
        validated.error.issues[0]?.message ?? "Invalid pairing request.",
      );
    }

    const normalizedCode = normalizePairCode(validated.data.code);
    const codeHash = await sha256Hex(normalizedCode);
    const nowSec = Math.floor(nowMs() / 1000);
    const deviceId = crypto.randomUUID();
    const ingestToken = generateIngestToken();
    const tokenHash = await sha256Hex(ingestToken);
    const nowIso = new Date(nowMs()).toISOString();

    const accountId = await redeemPairingCodeAndCreateDevice(c.env.DB, {
      codeHash,
      nowSeconds: nowSec,
      deviceId,
      deviceName: validated.data.deviceName,
      tokenHash,
      nowIso,
    });

    if (!accountId) {
      logStructured({
        event: "pair_rejected",
        route: "/api/v1/pair",
        status: 400,
        durationMs: nowMs() - start,
      });
      return apiError(c, 400, "INVALID_PAIR_CODE", "Pairing code is invalid or expired.");
    }

    logStructured({
      event: "pair_succeeded",
      route: "/api/v1/pair",
      status: 201,
      deviceIdHash: (await sha256Hex(deviceId)).slice(0, 16),
      durationMs: nowMs() - start,
    });

    return c.json({ deviceId, ingestToken }, 201);
  });

  /**
   * POST /api/v1/health/sync
   */
  router.post("/health/sync", bearerAuthMiddleware, syncRateLimit, async (c) => {
    const start = nowMs();
    const accountId = c.get("accountId")!;
    const deviceId = c.get("deviceId")!;

    const parsedBody = await readJsonWithLimit(c.req.raw, HEALTH_SYNC_MAX_BYTES);
    if (!parsedBody.ok) {
      return apiError(c, parsedBody.status, parsedBody.code, parsedBody.message);
    }

    const validated = healthSyncSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return apiError(
        c,
        400,
        "VALIDATION_ERROR",
        validated.error.issues[0]?.message ?? "Invalid health sync payload.",
      );
    }

    const retentionDays = getRetentionDays(c.env);
    const currentMs = nowMs();
    if (!isWithinSyncDateWindow(validated.data.date, currentMs, retentionDays)) {
      return apiError(
        c,
        400,
        "INVALID_DATE",
        "Date must be within the rolling retention window and not in the future.",
      );
    }

    const cutoffDate = getRetentionCutoffDate(currentMs, retentionDays);
    const nowIso = new Date(currentMs).toISOString();

    const committed = await upsertHealthSync(c.env.DB, {
      accountId,
      deviceId,
      payload: validated.data,
      cutoffDate,
      nowIso,
    });

    if (!committed) {
      logStructured({
        event: "sync_device_revoked",
        route: "/api/v1/health/sync",
        status: 401,
        source: "health",
        deviceIdHash: (await sha256Hex(deviceId)).slice(0, 16),
        durationMs: nowMs() - start,
      });
      return apiError(c, 401, "UNAUTHORIZED", "Device token is no longer active.");
    }

    logStructured({
      event: "sync_succeeded",
      route: "/api/v1/health/sync",
      status: 200,
      source: "health",
      deviceIdHash: (await sha256Hex(deviceId)).slice(0, 16),
      durationMs: nowMs() - start,
    });

    return c.json({
      ok: true,
      date: validated.data.date,
      nextRecommendedSyncMinutes: 60,
    });
  });

  /**
   * POST /api/v1/screen-time/sync
   */
  router.post("/screen-time/sync", bearerAuthMiddleware, syncRateLimit, async (c) => {
    const start = nowMs();
    const accountId = c.get("accountId")!;
    const deviceId = c.get("deviceId")!;

    const parsedBody = await readJsonWithLimit(c.req.raw, SCREEN_TIME_SYNC_MAX_BYTES);
    if (!parsedBody.ok) {
      return apiError(c, parsedBody.status, parsedBody.code, parsedBody.message);
    }

    const validated = screenTimeSyncSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return apiError(
        c,
        400,
        "VALIDATION_ERROR",
        validated.error.issues[0]?.message ?? "Invalid screen time sync payload.",
      );
    }

    const retentionDays = getRetentionDays(c.env);
    const currentMs = nowMs();
    if (!isWithinSyncDateWindow(validated.data.date, currentMs, retentionDays)) {
      return apiError(
        c,
        400,
        "INVALID_DATE",
        "Date must be within the rolling retention window and not in the future.",
      );
    }

    const cutoffDate = getRetentionCutoffDate(currentMs, retentionDays);
    const nowIso = new Date(currentMs).toISOString();

    const committed = await upsertScreenTimeSync(c.env.DB, {
      accountId,
      deviceId,
      payload: validated.data,
      cutoffDate,
      nowIso,
    });

    if (!committed) {
      logStructured({
        event: "sync_device_revoked",
        route: "/api/v1/screen-time/sync",
        status: 401,
        source: "screen_time",
        deviceIdHash: (await sha256Hex(deviceId)).slice(0, 16),
        durationMs: nowMs() - start,
      });
      return apiError(c, 401, "UNAUTHORIZED", "Device token is no longer active.");
    }

    logStructured({
      event: "sync_succeeded",
      route: "/api/v1/screen-time/sync",
      status: 200,
      source: "screen_time",
      deviceIdHash: (await sha256Hex(deviceId)).slice(0, 16),
      durationMs: nowMs() - start,
    });

    return c.json({
      ok: true,
      date: validated.data.date,
      nextRecommendedSyncMinutes: 60,
    });
  });

  /**
   * DELETE /api/v1/devices/:id
   * Authenticated via TRMNL portal session; strictly scoped to the caller's account.
   */
  router.delete("/devices/:id", sessionAuthJson, async (c) => {
    const accountId = c.get("accountId")!;
    const deviceId = c.req.param("id");

    const deleted = await revokeDevice(c.env.DB, { deviceId, accountId });
    if (!deleted) {
      return apiError(c, 404, "DEVICE_NOT_FOUND", "Device not found for this account.");
    }

    return c.json({ ok: true, deviceId });
  });

  return router;
}
