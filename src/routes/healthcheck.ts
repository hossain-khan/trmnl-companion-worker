import { Hono } from "hono";
import type { AppContextEnv } from "../env.js";

export function createHealthcheckRoutes(): Hono<AppContextEnv> {
  const router = new Hono<AppContextEnv>();

  router.get("/", (c) =>
    c.json({
      service: "trmnl-companion-worker",
      docs: "/docs",
      health: "/healthz",
    }),
  );

  router.get("/healthz", (c) => c.json({ ok: true }));

  router.get("/docs", (c) => {
    c.header(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
    );
    return c.html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TRMNL Companion — Documentation</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 680px; margin: 2.5rem auto; padding: 0 1rem; line-height: 1.6; }
    h1 { font-size: 1.5rem; }
    ol { padding-left: 1.25rem; }
    code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: .9em; }
  </style>
</head>
<body>
  <h1>TRMNL Companion Plugin</h1>
  <p>Displays opt-in daily Health Connect and Android Screen Time summaries on your TRMNL e-ink screen.</p>
  <h2>How to Connect</h2>
  <ol>
    <li>Install this plugin in your TRMNL dashboard.</li>
    <li>Open the plugin's <strong>Settings</strong> page to generate a single-use pairing QR code.</li>
    <li>Scan the QR code in the <strong>TRMNL Companion</strong> Android app.</li>
  </ol>
  <h2>Privacy</h2>
  <ul>
    <li>Only aggregated daily summaries are stored (rolling 30-day retention).</li>
    <li>Pairing codes and device tokens are stored only as SHA-256 hashes.</li>
    <li>You can revoke any device or delete all synced data at any time from the settings portal, or uninstall the plugin to permanently erase your account.</li>
  </ul>
</body>
</html>`);
  });

  return router;
}
