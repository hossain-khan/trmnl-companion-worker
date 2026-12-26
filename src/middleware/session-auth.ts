import type { MiddlewareHandler } from "hono";
import { deleteCookie, getCookie } from "hono/cookie";
import type { AppContextEnv } from "../env.js";
import { inspectSessionToken, SESSION_COOKIE_NAME } from "../lib/crypto.js";
import { apiError, escapeHtml } from "../lib/http.js";
import { findAccountByUuid } from "../repositories/accounts.js";
import { webStylesheetLinks } from "../lib/web-styles.js";
import { ICONS, WORKS_WITH_TRMNL_BADGE_HTML } from "../portal/theme.js";

function renderStatusHtml(options: {
  title: string;
  message: string;
  primaryHref: string;
  primaryLabel: string;
}): string {
  const { title, message, primaryHref, primaryLabel } = options;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>${escapeHtml(title)} - TRMNL Companion</title>
  ${webStylesheetLinks()}
</head>
<body>
  <div class="page">
    <header class="site-header">
      <div class="brand">
        <div class="brand-mark">${ICONS.display}</div>
        <div class="brand-text">
          <h1>TRMNL Companion</h1>
          <p class="subtitle">Android Wellbeing &amp; Display Settings</p>
        </div>
      </div>
      <a class="btn btn-outline btn-sm" href="/">Home</a>
    </header>
    <main>
      <div class="banner banner-err" role="alert">${ICONS.alertCircle}<div><strong>${escapeHtml(title)}</strong><br>${escapeHtml(message)}</div></div>
      <div class="actions">
        <a class="btn btn-primary" href="${escapeHtml(primaryHref)}">${escapeHtml(primaryLabel)} ${ICONS.arrowRight}</a>
        <a class="btn btn-outline" href="/docs">Setup &amp; Privacy Guide</a>
      </div>
    </main>
    <footer class="site-footer">
      <nav class="footer-links" aria-label="Footer">
        <span>TRMNL Companion · Private Wellbeing Sync</span>
        <a href="/docs">Setup &amp; Privacy Guide</a>
      </nav>
      ${WORKS_WITH_TRMNL_BADGE_HTML}
    </footer>
  </div>
</body>
</html>`;
}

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
    const inspection = await inspectSessionToken(
      cookie,
      c.env.SESSION_SECRET,
      Math.floor(nowMs() / 1000),
    );
    const trmnlBase = c.env.TRMNL_BASE_URL.replace(/\/+$/, "");

    if (inspection.status !== "valid") {
      if (jsonResponse) {
        return apiError(c, 401, "SESSION_EXPIRED", "Portal session is missing or expired.");
      }

      let primaryHref = trmnlBase;
      let primaryLabel = "Open TRMNL";
      if (inspection.status === "expired") {
        const expiredAccount = await findAccountByUuid(c.env.DB, inspection.payload.uuid);
        if (expiredAccount?.plugin_setting_id) {
          primaryHref = `${trmnlBase}/plugin_settings/${encodeURIComponent(expiredAccount.plugin_setting_id)}/edit`;
          primaryLabel = "Return to TRMNL Plugin Settings";
        }
      }

      return c.html(
        renderStatusHtml({
          title: "Session Expired",
          message:
            inspection.status === "expired"
              ? "For your security, portal sessions expire after 30 minutes. Reopen plugin settings from TRMNL to continue."
              : "Please open plugin settings from your TRMNL dashboard to sign in.",
          primaryHref,
          primaryLabel,
        }),
        401,
      );
    }

    const session = inspection.payload;
    const account = await findAccountByUuid(c.env.DB, session.uuid);
    if (!account) {
      deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
      if (jsonResponse) {
        return apiError(c, 404, "ACCOUNT_NOT_FOUND", "Plugin installation not found.");
      }
      return c.html(
        renderStatusHtml({
          title: "Installation Not Found",
          message: "This plugin instance is no longer installed.",
          primaryHref: trmnlBase,
          primaryLabel: "Open TRMNL",
        }),
        404,
      );
    }

    c.set("accountId", account.id);
    c.set("sessionUuid", session.uuid);
    await next();
  };
}
