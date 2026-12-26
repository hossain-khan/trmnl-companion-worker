import { Hono } from "hono";
import pkg from "../../package.json";
import type { AppContextEnv } from "../env.js";

export function createHealthcheckRoutes(): Hono<AppContextEnv> {
  const router = new Hono<AppContextEnv>();

  router.get("/healthz", (c) => {
    const rawCommit =
      c.env.COMMIT_SHA ||
      c.env.WORKERS_CI_COMMIT_SHA ||
      c.env.CF_VERSION_METADATA?.tag ||
      c.env.CF_VERSION_METADATA?.id ||
      "dev";
    const commit = rawCommit.length > 12 ? rawCommit.slice(0, 7) : rawCommit;
    return c.json({
      ok: true,
      version: pkg.version,
      commit,
    });
  });

  return router;
}
