import type { MiddlewareHandler } from "hono";
import { deleteCookie, getCookie } from "hono/cookie";
import type { AppContextEnv } from "../env.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../lib/crypto.js";
import { apiError } from "../lib/http.js";
import { findAccountByUuid } from "../repositories/accounts.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isSameOriginMutation(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const origin = req.headers.get("origin");
  if (origin) {
    // Some browsers (e.g. Safari/Firefox) send `Origin: null` on same-origin form POSTs
    // when privacy settings or Referrer-Policy strip the origin; allow if Sec-Fetch-Site confirms same-origin.
    if (origin === "null") {
      return secFetchSite === "same-origin";
    }
    try {
      const reqOrigin = new URL(req.url).origin;
      if (origin !== reqOrigin) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

export interface SessionAuthOptions {
  nowMs?: () => number;
  jsonResponse?: boolean;
}

/**
 * Validates the signed HttpOnly `/portal` session cookie and enforces
 * same-origin CSRF checks on mutating requests.
 */
export function createSessionAuthMiddleware(
  options: SessionAuthOptions = {},
): MiddlewareHandler<AppContextEnv> {
  const nowMs = options.nowMs ?? (() => Date.now());
  const jsonResponse = options.jsonResponse ?? false;

  return async (c, next) => {
    if (MUTATING_METHODS.has(c.req.method.toUpperCase()) && !isSameOriginMutation(c.req.raw)) {
      if (jsonResponse) {
        return apiError(c, 403, "CSRF_REJECTED", "Cross-origin request rejected.");
      }
      return c.text("Cross-origin request rejected.", 403);
    }

    const cookie = getCookie(c, SESSION_COOKIE_NAME);
    const session = await verifySessionToken(
      cookie,
      c.env.SESSION_SECRET,
      Math.floor(nowMs() / 1000),
    );

    if (!session) {
      if (jsonResponse) {
        return apiError(c, 401, "SESSION_EXPIRED", "Portal session is missing or expired.");
      }
      return c.html(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Session Expired</title></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:3rem auto;padding:0 1rem"><h1>Session Expired</h1><p>Please reopen plugin settings from your TRMNL dashboard.</p></body></html>`,
        401,
      );
    }

    const account = await findAccountByUuid(c.env.DB, session.uuid);
    if (!account) {
      deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
      if (jsonResponse) {
        return apiError(c, 404, "ACCOUNT_NOT_FOUND", "Plugin installation not found.");
      }
      return c.html(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Not Found</title></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:3rem auto;padding:0 1rem"><h1>Installation Not Found</h1><p>This plugin instance is no longer installed.</p></body></html>`,
        404,
      );
    }

    c.set("accountId", account.id);
    c.set("sessionUuid", session.uuid);
    await next();
  };
}
