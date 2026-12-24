import { Hono, type Context } from "hono";
import { setCookie } from "hono/cookie";
import type { AppContextEnv, AppRuntimeDeps } from "../env.js";
import {
  createSessionToken,
  encryptToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  sha256Hex,
} from "../lib/crypto.js";
import {
  apiError,
  escapeHtml,
  extractBearerToken,
  isSafeRedirectUrl,
  logStructured,
  readJsonWithLimit,
  readTextWithLimit,
} from "../lib/http.js";
import { createRateLimitMiddleware, getClientIpHash } from "../middleware/rate-limit.js";
import {
  exchangeInstallCode,
  JwtVerificationError,
  TokenExchangeError,
  verifyManagementJwt,
} from "../lib/trmnl-oauth.js";
import {
  deleteAccountOnUninstall,
  findAccountByTokenHash,
  findAccountByUuid,
  linkAccountOnInstalledWebhook,
  upsertAccountOnInstall,
} from "../repositories/accounts.js";
import { getRecentHealthDaily } from "../repositories/health.js";
import { getRecentScreenTimeDaily } from "../repositories/screen-time.js";
import { renderCombinedViews } from "../views/combined.js";
import { renderEmptyViews } from "../views/empty.js";
import { renderHealthViews } from "../views/health.js";
import { renderPreviewScenario, type PreviewScenarioId } from "../views/preview-sample.js";
import { renderScreenTimeViews } from "../views/screen-time.js";
import { ICONS, TRMNL_THEME_CSS } from "../portal/theme.js";

function renderSimpleErrorHtml(title: string, message: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>${escapeHtml(title)} - TRMNL Companion</title>
  <style>${TRMNL_THEME_CSS}</style>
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
    </header>
    <main>
      <div class="banner banner-err" role="alert">${ICONS.alertCircle}<div><strong>${escapeHtml(title)}</strong><br>${escapeHtml(message)}</div></div>
    </main>
  </div>
</body>
</html>`;
}

const WEBHOOK_INSTALLED_MAX_BYTES = 4096; // 4 KB
const WEBHOOK_UNINSTALLED_MAX_BYTES = 2048; // 2 KB

export function createTrmnlRoutes(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();

  const installRateLimit = createRateLimitMiddleware({
    scope: "install",
    limit: 15,
    windowSeconds: 60,
    keyExtractor: (c) => getClientIpHash(c.req.raw),
    nowMs,
  });

  /**
   * 1. TRMNL Installation URL
   * GET /install?code=...&installation_callback_url=...
   */
  router.get("/install", installRateLimit, async (c) => {
    c.header("Cache-Control", "no-store");
    const code = c.req.query("code") ?? "";
    const callbackUrl = c.req.query("installation_callback_url") ?? "";

    if (!code || !callbackUrl || !isSafeRedirectUrl(callbackUrl, c.env.TRMNL_BASE_URL)) {
      return c.html(
        renderSimpleErrorHtml(
          "Invalid Installation Request",
          "Missing or invalid TRMNL installation parameters.",
        ),
        400,
      );
    }

    let accessToken: string;
    try {
      accessToken = await exchangeInstallCode(code, c.env.TRMNL_BASE_URL, fetchImpl);
    } catch (err) {
      const status = err instanceof TokenExchangeError ? err.statusCode : 502;
      const msg = err instanceof Error ? err.message : "Failed to exchange TRMNL code.";
      return c.html(renderSimpleErrorHtml("Installation Failed", msg), status);
    }

    const [accessTokenHash, accessTokenEnc] = await Promise.all([
      sha256Hex(accessToken),
      encryptToken(accessToken, c.env.TOKEN_ENCRYPTION_KEY),
    ]);

    await upsertAccountOnInstall(c.env.DB, {
      accessTokenHash,
      accessTokenEnc,
      nowIso: new Date(nowMs()).toISOString(),
    });

    logStructured({
      event: "trmnl_install_exchanged",
      route: "/install",
      status: 302,
    });

    return c.redirect(callbackUrl, 302);
  });

  /**
   * 2. TRMNL Installation Success Webhook
   * POST /webhook/installed
   */
  router.post("/webhook/installed", async (c) => {
    const token = extractBearerToken(c.req.header("Authorization"));
    if (!token) {
      return apiError(c, 401, "UNAUTHORIZED", "Missing Authorization Bearer token.");
    }

    // Authenticate against a pending or linked installation created by GET /install before reading body.
    const accessTokenHash = await sha256Hex(token);
    const existingAccount = await findAccountByTokenHash(c.env.DB, accessTokenHash);
    if (!existingAccount) {
      logStructured({
        event: "trmnl_webhook_installed_unmatched",
        route: "/webhook/installed",
        status: 401,
      });
      return apiError(c, 401, "UNAUTHORIZED", "Unknown TRMNL installation token.");
    }

    const parsedBody = await readJsonWithLimit(c.req.raw, WEBHOOK_INSTALLED_MAX_BYTES);
    if (!parsedBody.ok) {
      return apiError(c, parsedBody.status, parsedBody.code, parsedBody.message);
    }
    const body = parsedBody.data as {
      user?: {
        uuid?: unknown;
        plugin_setting_id?: unknown;
        time_zone_iana?: unknown;
      };
    };

    const userUuid = typeof body?.user?.uuid === "string" ? body.user.uuid.trim() : "";
    if (!userUuid) {
      return apiError(c, 400, "VALIDATION_ERROR", "Missing user.uuid in webhook payload.");
    }

    const pluginSettingId =
      typeof body?.user?.plugin_setting_id === "number" ? body.user.plugin_setting_id : null;
    const timezone =
      typeof body?.user?.time_zone_iana === "string" && body.user.time_zone_iana.trim()
        ? body.user.time_zone_iana.trim().slice(0, 64)
        : "UTC";

    const linkResult = await linkAccountOnInstalledWebhook(c.env.DB, {
      accessTokenHash,
      trmnlUserUuid: userUuid,
      pluginSettingId,
      timezone,
      nowIso: new Date(nowMs()).toISOString(),
    });

    if (linkResult.status === "not_found") {
      logStructured({
        event: "trmnl_webhook_installed_unmatched",
        route: "/webhook/installed",
        status: 401,
      });
      return apiError(c, 401, "UNAUTHORIZED", "Unknown TRMNL installation token.");
    }

    if (linkResult.status === "uuid_conflict" || linkResult.status === "uuid_taken") {
      logStructured({
        event: "trmnl_webhook_installed_conflict",
        route: "/webhook/installed",
        status: 409,
      });
      return apiError(c, 409, "CONFLICT", "Installation identity does not match.");
    }

    logStructured({
      event:
        linkResult.status === "already_linked"
          ? "trmnl_webhook_installed_repeat"
          : "trmnl_webhook_installed",
      route: "/webhook/installed",
      status: 200,
    });

    return c.json({ ok: true });
  });

  /**
   * 3. TRMNL Plugin Management URL
   * GET /manage?uuid=...&jwt=...
   * Verifies RS256 JWT, sets signed HttpOnly session cookie, and redirects to /portal.
   */
  router.get("/manage", async (c) => {
    c.header("Cache-Control", "no-store");
    const uuid = c.req.query("uuid") ?? "";
    const jwt = c.req.query("jwt") ?? "";

    try {
      await verifyManagementJwt({
        token: jwt,
        expectedUuid: uuid,
        clientId: c.env.TRMNL_CLIENT_ID,
        trmnlBaseUrl: c.env.TRMNL_BASE_URL,
        jwks: deps.jwks,
        currentDate: new Date(nowMs()),
      });
    } catch (err) {
      const msg =
        err instanceof JwtVerificationError ? err.message : "Invalid TRMNL management token.";
      return c.html(renderSimpleErrorHtml("Authentication Failed", msg), 403);
    }

    const account = await findAccountByUuid(c.env.DB, uuid);
    if (!account) {
      return c.html(
        renderSimpleErrorHtml(
          "Installation Not Found",
          "We could not find an active installation for this TRMNL instance.",
        ),
        404,
      );
    }

    const sessionToken = await createSessionToken(
      uuid,
      c.env.SESSION_SECRET,
      Math.floor(nowMs() / 1000),
    );
    const isHttps = new URL(c.req.url).protocol === "https:";
    setCookie(c, SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "Lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return c.redirect("/portal", 302);
  });

  /**
   * 4. TRMNL Plugin Markup URL
   * POST /markup
   */
  router.post("/markup", async (c) => {
    const start = nowMs();
    const token = extractBearerToken(c.req.header("Authorization"));
    if (!token) {
      return apiError(c, 401, "UNAUTHORIZED", "Missing Authorization Bearer token.");
    }

    const tokenHash = await sha256Hex(token);
    const account = await findAccountByTokenHash(c.env.DB, tokenHash);
    if (!account) {
      const devPreviewAllowed =
        c.env.ALLOW_DEV_PREVIEW === "true" &&
        c.env.ENVIRONMENT !== "production" &&
        token === (c.env.DEV_ACCESS_TOKEN || "dev-local-token");

      if (devPreviewAllowed) {
        const requested = (c.req.query("mode") ?? "combined") as PreviewScenarioId;
        const bundle = renderPreviewScenario(requested);
        return c.json({ ...bundle, merge_variables: { preview: true, mode: requested } });
      }
      return apiError(c, 401, "UNAUTHORIZED", "Unknown TRMNL installation token.");
    }

    const [healthRows, screenRows] = await Promise.all([
      getRecentHealthDaily(c.env.DB, account.id, 7),
      getRecentScreenTimeDaily(c.env.DB, account.id, 7),
    ]);

    let bundle;
    if (account.display_mode === "health") {
      bundle = healthRows.length > 0 ? renderHealthViews(account, healthRows) : renderEmptyViews();
    } else if (account.display_mode === "screen_time") {
      bundle =
        screenRows.length > 0 ? renderScreenTimeViews(account, screenRows) : renderEmptyViews();
    } else {
      bundle =
        healthRows.length > 0 || screenRows.length > 0
          ? renderCombinedViews(account, healthRows, screenRows)
          : renderEmptyViews();
    }

    logStructured({
      event: "markup_rendered",
      route: "/markup",
      status: 200,
      source: account.display_mode,
      durationMs: nowMs() - start,
    });

    return c.json(bundle);
  });

  /**
   * 5. TRMNL Uninstallation Webhook
   * Supports both POST /webhook/uninstalled (requires non-empty user_uuid) and legacy POST /uninstall
   * (permits an omitted empty body). Both strictly require a matching TRMNL bearer token digest.
   */
  const createUninstallHandler =
    (options: { requireUserUuid: boolean }) => async (c: Context<AppContextEnv>) => {
      const route = new URL(c.req.url).pathname;
      const token = extractBearerToken(c.req.header("Authorization"));
      if (!token) {
        return apiError(c, 401, "UNAUTHORIZED", "Missing Authorization Bearer token.");
      }

      const bodyResult = await readTextWithLimit(c.req.raw, WEBHOOK_UNINSTALLED_MAX_BYTES, {
        allowEmpty: !options.requireUserUuid,
        requiredMediaType: "application/json",
      });
      if (!bodyResult.ok) {
        return apiError(c, bodyResult.status, bodyResult.code, bodyResult.message);
      }

      const rawBody = bodyResult.text;
      let userUuid: string | undefined;
      if (rawBody.trim().length > 0) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawBody);
        } catch {
          return apiError(c, 400, "INVALID_JSON", "Malformed JSON body.");
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return apiError(c, 400, "VALIDATION_ERROR", "Uninstall payload must be a JSON object.");
        }
        const rawUuid = (parsed as { user_uuid?: unknown }).user_uuid;
        if (options.requireUserUuid) {
          if (typeof rawUuid !== "string" || rawUuid.trim().length === 0) {
            return apiError(c, 400, "VALIDATION_ERROR", "Missing or invalid user_uuid.");
          }
          userUuid = rawUuid.trim();
        } else if (rawUuid !== undefined && rawUuid !== null) {
          if (typeof rawUuid !== "string" || rawUuid.trim().length === 0) {
            return apiError(c, 400, "VALIDATION_ERROR", "Invalid user_uuid in uninstall payload.");
          }
          userUuid = rawUuid.trim();
        }
      } else if (options.requireUserUuid) {
        return apiError(c, 400, "VALIDATION_ERROR", "Missing or invalid user_uuid.");
      }

      const accessTokenHash = await sha256Hex(token);
      const result = await deleteAccountOnUninstall(c.env.DB, {
        accessTokenHash,
        trmnlUserUuid: userUuid,
      });

      if (result === "identity_mismatch") {
        logStructured({
          event: "trmnl_uninstall_mismatch",
          route,
          status: 403,
        });
        return apiError(c, 403, "FORBIDDEN", "Uninstall identity does not match.");
      }

      logStructured({
        event: result === "deleted" ? "trmnl_uninstall_deleted" : "trmnl_uninstall_unmatched",
        route,
        status: 200,
      });

      return c.json({ ok: true });
    };

  router.post("/webhook/uninstalled", createUninstallHandler({ requireUserUuid: true }));
  router.post("/uninstall", createUninstallHandler({ requireUserUuid: false }));

  return router;
}
