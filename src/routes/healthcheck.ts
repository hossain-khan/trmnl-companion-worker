import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import type { AppContextEnv, AppRuntimeDeps } from "../env.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../lib/crypto.js";
import { COMPANION_FAVICON_SVG, ICONS, TRMNL_THEME_CSS } from "../portal/theme.js";

export function createHealthcheckRoutes(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();

  router.get("/", (c) =>
    c.json({
      service: "trmnl-companion-worker",
      docs: "/docs",
      health: "/healthz",
    }),
  );

  router.get("/healthz", (c) => c.json({ ok: true }));

  router.get("/favicon.svg", (c) => {
    c.header("Cache-Control", "public, max-age=86400");
    return c.body(COMPANION_FAVICON_SVG, 200, { "Content-Type": "image/svg+xml; charset=utf-8" });
  });

  router.get("/docs", async (c) => {
    const cookie = getCookie(c, SESSION_COOKIE_NAME);
    const session = cookie
      ? await verifySessionToken(cookie, c.env.SESSION_SECRET, Math.floor(nowMs() / 1000))
      : null;
    const navAction = session
      ? `<a class="btn btn-outline btn-sm" href="/portal">${ICONS.arrowLeft} Back to Settings</a>`
      : `<a class="btn btn-outline btn-sm" href="https://trmnl.com">Open TRMNL ${ICONS.arrowRight}</a>`;
    const footerLink = session
      ? `<a href="/portal">Settings Portal</a>`
      : `<a href="https://trmnl.com">trmnl.com</a>`;

    c.header(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'",
    );
    return c.html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>TRMNL Companion — Documentation</title>
  <style>${TRMNL_THEME_CSS}</style>
</head>
<body>
  <div class="page">
    <header class="site-header">
      <div class="brand">
        <div class="brand-mark">${ICONS.display}</div>
        <div class="brand-text">
          <h1>TRMNL Companion Plugin</h1>
          <p class="subtitle">Setup &amp; Privacy Guide</p>
        </div>
      </div>
      ${navAction}
    </header>

    <main>
      <div class="banner banner-info" role="note">
        ${ICONS.checkCircle}
        <span>Displays opt-in daily <strong>Health Connect</strong> and <strong>Android Screen Time</strong> summaries on your TRMNL e-ink display.</span>
      </div>

      <section class="card" aria-labelledby="connect-heading">
        <div class="card-head">
          <div class="icon-plate plate-sand">${ICONS.qr}</div>
          <div class="card-head-text">
            <h2 id="connect-heading">How to Connect</h2>
            <p>Three quick steps to pair your Android phone</p>
          </div>
        </div>
        <ol class="steps">
          <li>Install this plugin from your TRMNL dashboard.</li>
          <li>Open the plugin's <strong>Settings</strong> page to generate a single-use pairing QR code.</li>
          <li>Scan the QR code in the <strong>TRMNL Companion</strong> Android app to start syncing.</li>
        </ol>
      </section>

      <section class="card" aria-labelledby="privacy-heading">
        <div class="card-head">
          <div class="icon-plate plate-sage">${ICONS.shield}</div>
          <div class="card-head-text">
            <h2 id="privacy-heading">Privacy First</h2>
            <p>Minimal retention and full user control</p>
          </div>
        </div>
        <ul class="kv-list">
          <li>Only aggregated daily summaries are stored with a rolling <strong>30-day</strong> retention window.</li>
          <li>Pairing codes and Android device tokens are stored exclusively as <strong>SHA-256</strong> hashes.</li>
          <li>You can revoke any device or erase all synced data at any time from the settings portal, or uninstall the plugin to permanently delete your account.</li>
        </ul>
      </section>
    </main>

    <footer class="site-footer">
      <span>TRMNL Companion · Private Wellbeing Sync</span>
      ${footerLink}
    </footer>
  </div>
</body>
</html>`);
  });

  return router;
}
