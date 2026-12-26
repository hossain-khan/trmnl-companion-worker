import { Hono } from "hono";
import { getRetentionDays, type AppContextEnv, type AppRuntimeDeps, type Env } from "./env.js";
import { getRetentionCutoffDate } from "./lib/date.js";
import { apiError, logStructured } from "./lib/http.js";
import { pruneStaleHealthRows } from "./repositories/health.js";
import { pruneExpiredPairingCodes } from "./repositories/pairing.js";
import { pruneStaleScreenTimeRows } from "./repositories/screen-time.js";
import { createApiRoutes } from "./routes/api.js";
import { createHealthcheckRoutes } from "./routes/healthcheck.js";
import { createSiteRoutes } from "./routes/site.js";
import { createPortalRoutes } from "./routes/portal.js";
import { createTrmnlRoutes } from "./routes/trmnl.js";

export function createApp(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const app = new Hono<AppContextEnv>();

  // Global security headers on all responses
  app.use("*", async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "same-origin");
    c.header("X-Frame-Options", "DENY");
  });

  app.route("/", createHealthcheckRoutes());
  app.route("/", createSiteRoutes(deps));
  app.route("/", createTrmnlRoutes(deps));
  app.route("/portal", createPortalRoutes(deps));
  app.route("/api/v1", createApiRoutes(deps));

  app.notFound((c) => {
    if (new URL(c.req.url).pathname.startsWith("/api/")) {
      return apiError(c, 404, "NOT_FOUND", "Endpoint not found.");
    }
    return c.text("Not Found", 404);
  });

  app.onError((_err, c) => {
    const isApi = new URL(c.req.url).pathname.startsWith("/api/");
    logStructured({
      event: "unhandled_error",
      route: isApi ? "/api/*" : "web",
      status: 500,
    });
    if (isApi) {
      return apiError(c, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
    }
    return c.text("Internal Server Error", 500);
  });

  return app;
}

/**
 * Daily Cron Trigger safety net (`0 4 * * *`):
 * - Prunes expired/used pairing codes
 * - Prunes stale health & screen time rows beyond RETENTION_DAYS
 * - Prunes expired rate limit buckets
 */
export async function runScheduledCleanup(env: Env, nowMs: number = Date.now()): Promise<void> {
  const nowSec = Math.floor(nowMs / 1000);
  const cutoffDate = getRetentionCutoffDate(nowMs, getRetentionDays(env));

  await Promise.all([
    pruneExpiredPairingCodes(env.DB, nowSec),
    pruneStaleHealthRows(env.DB, cutoffDate),
    pruneStaleScreenTimeRows(env.DB, cutoffDate),
    env.DB.prepare("DELETE FROM rate_limits WHERE reset_at < ?").bind(nowSec).run(),
  ]);

  logStructured({
    event: "scheduled_cleanup_complete",
    route: "cron",
    status: 200,
  });
}

const defaultApp = createApp();

export default {
  fetch: defaultApp.fetch,
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledCleanup(env));
  },
};
