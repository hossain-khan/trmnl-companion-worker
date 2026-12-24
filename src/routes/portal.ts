import { Hono } from "hono";
import { getPairCodeTtlSeconds, type AppContextEnv, type AppRuntimeDeps } from "../env.js";
import { generatePairCode, sha256Hex } from "../lib/crypto.js";
import { buildPairUri, renderQrSvg } from "../lib/qr.js";
import { createSessionAuthMiddleware } from "../middleware/session-auth.js";
import { renderPortalPage } from "../portal/templates.js";
import {
  findAccountById,
  updateAccountSettings,
  wipeAccountData,
  type AccountRow,
} from "../repositories/accounts.js";
import { listDevicesByAccount, revokeDevice } from "../repositories/devices.js";
import { createPairingCode } from "../repositories/pairing.js";
import { portalSettingsSchema } from "../schemas/portal.js";

const PORTAL_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

function getTrmnlReturnUrl(trmnlBaseUrl: string, account: AccountRow): string | undefined {
  if (!account.plugin_setting_id) return undefined;
  return `${trmnlBaseUrl.replace(/\/+$/, "")}/plugin_settings/${account.plugin_setting_id}/edit?force_refresh=true`;
}

export function createPortalRoutes(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();
  const sessionAuth = createSessionAuthMiddleware({ nowMs, jsonResponse: false });

  router.use("*", async (c, next) => {
    await next();
    c.header("Content-Security-Policy", PORTAL_CSP);
    c.header("Cache-Control", "no-store");
  });

  router.use("*", sessionAuth);

  router.get("/", async (c) => {
    const accountId = c.get("accountId")!;
    const [account, devices] = await Promise.all([
      findAccountById(c.env.DB, accountId),
      listDevicesByAccount(c.env.DB, accountId),
    ]);
    if (!account) return c.text("Account not found", 404);

    return c.html(
      renderPortalPage({
        account,
        devices,
        trmnlReturnUrl: getTrmnlReturnUrl(c.env.TRMNL_BASE_URL, account),
      }),
    );
  });

  router.post("/settings", async (c) => {
    const accountId = c.get("accountId")!;
    const form = await c.req.parseBody();

    const parsed = portalSettingsSchema.safeParse({
      display_mode: form.display_mode,
      step_goal: form.step_goal,
      sleep_goal_min: form.sleep_goal_min,
      screen_goal_min: form.screen_goal_min,
      timezone: form.timezone,
    });

    if (!parsed.success) {
      const [account, devices] = await Promise.all([
        findAccountById(c.env.DB, accountId),
        listDevicesByAccount(c.env.DB, accountId),
      ]);
      if (!account) return c.text("Account not found", 404);
      return c.html(
        renderPortalPage({
          account,
          devices,
          error: parsed.error.issues[0]?.message ?? "Invalid settings.",
          trmnlReturnUrl: getTrmnlReturnUrl(c.env.TRMNL_BASE_URL, account),
        }),
        400,
      );
    }

    const updated = await updateAccountSettings(
      c.env.DB,
      accountId,
      parsed.data,
      new Date(nowMs()).toISOString(),
    );
    if (!updated) return c.text("Account not found", 404);
    const devices = await listDevicesByAccount(c.env.DB, accountId);

    return c.html(
      renderPortalPage({
        account: updated,
        devices,
        notice: "Settings saved.",
        trmnlReturnUrl: getTrmnlReturnUrl(c.env.TRMNL_BASE_URL, updated),
      }),
    );
  });

  router.post("/pair-code", async (c) => {
    const accountId = c.get("accountId")!;
    const ttlSeconds = getPairCodeTtlSeconds(c.env);
    const { raw, formatted } = generatePairCode();
    const codeHash = await sha256Hex(raw);
    const expiresAt = Math.floor(nowMs() / 1000) + ttlSeconds;

    await createPairingCode(c.env.DB, { codeHash, accountId, expiresAt });

    const [account, devices] = await Promise.all([
      findAccountById(c.env.DB, accountId),
      listDevicesByAccount(c.env.DB, accountId),
    ]);
    if (!account) return c.text("Account not found", 404);

    const origin = new URL(c.req.url).origin;
    const pairUri = buildPairUri({
      scheme: c.env.APP_SCHEME,
      formattedCode: formatted,
      apiBaseUrl: origin,
    });
    const qrSvg = renderQrSvg(pairUri);

    return c.html(
      renderPortalPage({
        account,
        devices,
        notice: "New single-use pairing code generated.",
        pairing: {
          formattedCode: formatted,
          pairUri,
          qrSvg,
          expiresInMinutes: Math.max(1, Math.round(ttlSeconds / 60)),
        },
        trmnlReturnUrl: getTrmnlReturnUrl(c.env.TRMNL_BASE_URL, account),
      }),
    );
  });

  router.post("/devices/:id/revoke", async (c) => {
    const accountId = c.get("accountId")!;
    const deviceId = c.req.param("id");
    const revoked = await revokeDevice(c.env.DB, { deviceId, accountId });

    const [account, devices] = await Promise.all([
      findAccountById(c.env.DB, accountId),
      listDevicesByAccount(c.env.DB, accountId),
    ]);
    if (!account) return c.text("Account not found", 404);

    return c.html(
      renderPortalPage({
        account,
        devices,
        notice: revoked ? "Device revoked. It can no longer sync." : undefined,
        error: revoked ? undefined : "Device not found.",
        trmnlReturnUrl: getTrmnlReturnUrl(c.env.TRMNL_BASE_URL, account),
      }),
    );
  });

  router.post("/data/delete", async (c) => {
    const accountId = c.get("accountId")!;
    await wipeAccountData(c.env.DB, accountId);

    const [account, devices] = await Promise.all([
      findAccountById(c.env.DB, accountId),
      listDevicesByAccount(c.env.DB, accountId),
    ]);
    if (!account) return c.text("Account not found", 404);

    return c.html(
      renderPortalPage({
        account,
        devices,
        notice: "All synced metrics have been deleted and all paired devices revoked.",
        trmnlReturnUrl: getTrmnlReturnUrl(c.env.TRMNL_BASE_URL, account),
      }),
    );
  });

  router.get("/settings", (c) => c.redirect("/portal", 302));
  router.get("/pair-code", (c) => c.redirect("/portal", 302));
  router.get("/devices/:id/revoke", (c) => c.redirect("/portal", 302));
  router.get("/data/delete", (c) => c.redirect("/portal", 302));

  return router;
}
