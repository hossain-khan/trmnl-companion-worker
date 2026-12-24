import type { MiddlewareHandler } from "hono";
import type { AppContextEnv } from "../env.js";
import { sha256Hex } from "../lib/crypto.js";
import { apiError, extractBearerToken } from "../lib/http.js";
import { findDeviceByTokenHash } from "../repositories/devices.js";

/**
 * Authenticates Android Companion requests using `Authorization: Bearer <ingest_token>`.
 * Looks up the SHA-256 hash in D1 `devices` and injects `accountId` + `deviceId`.
 */
export const bearerAuthMiddleware: MiddlewareHandler<AppContextEnv> = async (c, next) => {
  const token = extractBearerToken(c.req.header("Authorization"));
  if (!token) {
    return apiError(c, 401, "UNAUTHORIZED", "Missing or invalid Bearer token.");
  }

  const tokenHash = await sha256Hex(token);
  const device = await findDeviceByTokenHash(c.env.DB, tokenHash);
  if (!device) {
    return apiError(c, 401, "UNAUTHORIZED", "Invalid or revoked device token.");
  }

  c.set("accountId", device.account_id);
  c.set("deviceId", device.id);
  await next();
};
