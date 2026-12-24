import type { MiddlewareHandler } from "hono";
import type { AppContextEnv } from "../env.js";
import { sha256Hex } from "../lib/crypto.js";
import { apiError } from "../lib/http.js";

export interface RateLimitOptions {
  scope: string;
  limit: number;
  windowSeconds: number;
  keyExtractor: (c: Parameters<MiddlewareHandler<AppContextEnv>>[0]) => Promise<string> | string;
  nowMs?: () => number;
}

/**
 * Returns a truncated SHA-256 hash of the trusted Cloudflare platform client IP header.
 * Ignores caller-controlled X-Forwarded-For to prevent rate-limit spoofing.
 */
export async function getClientIpHash(req: Request): Promise<string> {
  const ip = req.headers.get("cf-connecting-ip")?.trim() || "unknown";
  return (await sha256Hex(ip)).slice(0, 24);
}

/**
 * Atomic D1-backed fixed-window rate limiter.
 * Supports arbitrary windows (60s for `/pair`, 3600s for `/sync`) consistently
 * across Cloudflare edge, local dev, and Miniflare tests.
 */
export function createRateLimitMiddleware(
  options: RateLimitOptions,
): MiddlewareHandler<AppContextEnv> {
  const { scope, limit, windowSeconds, keyExtractor } = options;
  const nowMs = options.nowMs ?? (() => Date.now());

  return async (c, next) => {
    const nowSec = Math.floor(nowMs() / 1000);
    const windowId = Math.floor(nowSec / windowSeconds);
    const resetAt = (windowId + 1) * windowSeconds;
    const subjectKey = await keyExtractor(c);
    const bucketKey = `${scope}:${subjectKey}:${windowId}`;

    const row = await c.env.DB.prepare(
      `INSERT INTO rate_limits (bucket_key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
      .bind(bucketKey, resetAt)
      .first<{ count: number }>();

    const count = row?.count ?? 1;
    const remaining = Math.max(0, limit - count);
    c.header("X-RateLimit-Limit", String(limit));
    c.header("X-RateLimit-Remaining", String(remaining));
    c.header("X-RateLimit-Reset", String(resetAt));

    if (count > limit) {
      const retryAfter = Math.max(1, resetAt - nowSec);
      c.header("Retry-After", String(retryAfter));
      return apiError(c, 429, "RATE_LIMITED", "Too many requests. Please retry later.");
    }

    await next();
  };
}
