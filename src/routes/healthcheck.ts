import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import pkg from "../../package.json";
import { getPairCodeTtlSeconds, getRetentionDays, getPublicOrigin, type AppContextEnv, type AppRuntimeDeps } from "../env.js";
import { escapeHtml } from "../lib/http.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../lib/crypto.js";
import { COMPANION_FAVICON_SVG } from "../portal/theme.js";
import { renderSitePage } from "../site/pages.js";

const PAGE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'";

export function createHealthcheckRoutes(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();

  for (const path of ["/", "/docs"] as const) {
    router.get(path, async (c) => {
      const cookie = getCookie(c, SESSION_COOKIE_NAME);
      const session = cookie
        ? await verifySessionToken(cookie, c.env.SESSION_SECRET, Math.floor(nowMs() / 1000))
        : null;
      c.header("Content-Security-Policy", PAGE_CSP);
      c.header("Cache-Control", "private, no-cache");
      return c.html(renderSitePage({
        path,
        origin: getPublicOrigin(c.env, c.req.url),
        signedIn: Boolean(session),
        retentionDays: getRetentionDays(c.env),
        codeSeconds: getPairCodeTtlSeconds(c.env),
      }));
    });
  }

  router.get("/sitemap.xml", (c) => {
    const origin = escapeHtml(getPublicOrigin(c.env, c.req.url));
    c.header("Content-Type", "application/xml; charset=utf-8");
    return c.body(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${origin}/</loc></url>
  <url><loc>${origin}/docs</loc></url>
</urlset>`);
  });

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

  router.get("/favicon.svg", (c) => {
    c.header("Cache-Control", "public, max-age=86400");
    return c.body(COMPANION_FAVICON_SVG, 200, { "Content-Type": "image/svg+xml; charset=utf-8" });
  });

  return router;
}
