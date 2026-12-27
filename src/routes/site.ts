import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import {
  getPairCodeTtlSeconds,
  getRetentionDays,
  getPublicOrigin,
  type AppContextEnv,
  type AppRuntimeDeps,
} from "../env.js";
import { escapeHtml } from "../lib/http.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../lib/crypto.js";
import { COMPANION_FAVICON_SVG } from "../portal/theme.js";
import { createElement } from "hono/jsx";
import { HomePage } from "../ui/site/HomePage.js";
import { DocsPage } from "../ui/site/DocsPage.js";
import { PrivacyPage } from "../ui/site/PrivacyPage.js";
import { TermsPage } from "../ui/site/TermsPage.js";

const SITE_PAGES = {
  "/": HomePage,
  "/docs": DocsPage,
  "/privacy": PrivacyPage,
  "/terms": TermsPage,
};

const PAGE_CSP =
  "default-src 'none'; style-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'";

export function createSiteRoutes(
  deps: AppRuntimeDeps = {},
): Hono<AppContextEnv> {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();

  for (const [path, Page] of Object.entries(SITE_PAGES)) {
    router.get(path, async (c) => {
      const cookie = getCookie(c, SESSION_COOKIE_NAME);
      const session = cookie
        ? await verifySessionToken(
            cookie,
            c.env.SESSION_SECRET,
            Math.floor(nowMs() / 1000),
          )
        : null;
      c.header("Content-Security-Policy", PAGE_CSP);
      c.header("Cache-Control", "private, no-cache");
      return c.html(
        createElement(Page, {
          origin: getPublicOrigin(c.env, c.req.url),
          signedIn: Boolean(session),
          retentionDays: getRetentionDays(c.env),
          codeSeconds: getPairCodeTtlSeconds(c.env),
        }).toString(),
      );
    });
  }

  router.get("/sitemap.xml", (c) => {
    const origin = escapeHtml(getPublicOrigin(c.env, c.req.url));
    c.header("Content-Type", "application/xml; charset=utf-8");
    return c.body(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(SITE_PAGES).map((path) => `  <url><loc>${origin}${path}</loc></url>`).join("\n")}
</urlset>`);
  });

  router.get("/favicon.svg", (c) => {
    c.header("Cache-Control", "public, max-age=86400");
    return c.body(COMPANION_FAVICON_SVG, 200, {
      "Content-Type": "image/svg+xml; charset=utf-8",
    });
  });

  return router;
}
