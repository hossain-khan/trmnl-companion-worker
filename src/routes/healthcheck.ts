import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import pkg from "../../package.json";
import { getPublicOrigin, type AppContextEnv, type AppRuntimeDeps } from "../env.js";
import { escapeHtml } from "../lib/http.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../lib/crypto.js";
import { COMPANION_FAVICON_SVG, ICONS, TRMNL_THEME_CSS, WORKS_WITH_TRMNL_BADGE_HTML } from "../portal/theme.js";

const APP_FLOW_STEPS = [
  {
    id: "step-pair",
    num: "01",
    title: "Pair Display",
    caption: "Scan the QR code or enter the 8-char code.",
    slug: "01-pair-display",
  },
  {
    id: "step-dashboard",
    num: "02",
    title: "Dashboard",
    caption: "View connection status, toggles, and last sync.",
    slug: "02-dashboard",
  },
  {
    id: "step-health",
    num: "03",
    title: "Health Connect",
    caption: "Opt in to read-only wellness categories.",
    slug: "03-health-connect",
  },
  {
    id: "step-screen-time",
    num: "04",
    title: "Screen Time",
    caption: "Aggregated categories only, no raw app names.",
    slug: "04-screen-time",
  },
  {
    id: "step-verify",
    num: "05",
    title: "Verify Payload",
    caption: "Inspect the compact JSON before syncing.",
    slug: "05-verify-payload",
  },
] as const;

function renderSeoHead(params: {
  origin: string;
  title: string;
  description: string;
  canonicalPath: string;
}): string {
  const canonicalUrl = escapeHtml(`${params.origin}${params.canonicalPath}`);
  const imageUrl = escapeHtml(`${params.origin}/assets/og-banner.jpg`);
  return `<meta name="description" content="${params.description}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#F2EFE9" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#161615" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="${canonicalUrl}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="TRMNL Companion">
  <meta property="og:title" content="${params.title}">
  <meta property="og:description" content="${params.description}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="TRMNL Companion - Privacy-first Health Connect and Screen Time sync for your e-paper display">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${params.title}">
  <meta name="twitter:description" content="${params.description}">
  <meta name="twitter:image" content="${imageUrl}">
  <meta name="twitter:image:alt" content="TRMNL Companion - Privacy-first Health Connect and Screen Time sync for your e-paper display">`;
}

const PAGE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'";

export function createHealthcheckRoutes(deps: AppRuntimeDeps = {}): Hono<AppContextEnv> {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const router = new Hono<AppContextEnv>();

  router.get("/", async (c) => {
    const cookie = getCookie(c, SESSION_COOKIE_NAME);
    const session = cookie
      ? await verifySessionToken(cookie, c.env.SESSION_SECRET, Math.floor(nowMs() / 1000))
      : null;

    const headerAction = session
      ? `<a class="btn btn-outline btn-sm" href="/portal">${ICONS.arrowLeft} Back to Settings</a>`
      : `<a class="btn btn-outline btn-sm" href="/docs">Setup Guide ${ICONS.arrowRight}</a>`;

    const flowPreviewHtml = APP_FLOW_STEPS.map(
      (s) => `<figure class="flow-step">
          <a class="flow-shot-link" href="/docs#${s.id}" aria-label="View ${s.title} in setup guide">
            <picture>
              <source srcset="/assets/app-flow/${s.slug}-dark.webp" media="(prefers-color-scheme: dark)">
              <img src="/assets/app-flow/${s.slug}-light.webp" alt="${s.title} screen in TRMNL Companion Android app" width="560" height="1138" loading="lazy" decoding="async">
            </picture>
          </a>
          <figcaption class="flow-caption">
            <strong><span class="flow-step-num">${s.num}</span>${s.title}</strong>
            <span>${s.caption}</span>
          </figcaption>
        </figure>`,
    ).join("");

    c.header("Content-Security-Policy", PAGE_CSP);
    return c.html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>TRMNL Companion - Daily Wellbeing on E-Paper</title>
  ${renderSeoHead({
    origin: getPublicOrigin(c.env, c.req.url),
    title: "TRMNL Companion - Daily Wellbeing on E-Paper",
    description:
      "Sync opt-in Health Connect and Android Screen Time summaries from your phone to your TRMNL e-paper display. Zero ads, zero tracking, rolling 30-day retention.",
    canonicalPath: "/",
  })}
  <style>${TRMNL_THEME_CSS}</style>
</head>
<body>
  <div class="page page-wide">
    <header class="site-header">
      <div class="brand">
        <div class="brand-mark">${ICONS.display}</div>
        <div class="brand-text">
          <h1>TRMNL Companion</h1>
          <p class="subtitle">Private Wellbeing Sync for E-Paper</p>
        </div>
      </div>
      ${headerAction}
    </header>

    <main>
      <section class="hero" aria-labelledby="hero-heading">
        <div class="hero-badge">
          ${ICONS.android}
          <span>Android App - Coming Soon on Google Play</span>
        </div>
        <h2 id="hero-heading">Your daily wellbeing, calmly on e-paper.</h2>
        <p class="hero-lead">
          Sync opt-in <strong>Health Connect</strong> and <strong>Android Screen Time</strong> summaries from your phone to your TRMNL display. Zero ads, zero tracking, rolling 30-day retention.
        </p>
        <input type="checkbox" id="coming-soon-toggle" class="visually-hidden">
        <div class="hero-actions">
          <label for="coming-soon-toggle" class="btn btn-primary" role="button">Install on TRMNL ${ICONS.arrowRight}</label>
          <a class="btn btn-outline" href="/docs">Setup &amp; Privacy Guide</a>
        </div>
        <div class="soon-collapse" role="status" aria-live="polite">
          <div class="soon-inner">
            <div class="soon-banner">
              <div class="confetti-burst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              <div class="soon-body">
                ${ICONS.sparkles}
                <span><strong>Almost here!</strong> The TRMNL Companion plugin isn't publicly available yet and is coming soon. Thanks for checking it out.</span>
              </div>
              <label for="coming-soon-toggle" class="soon-dismiss" role="button">Dismiss</label>
            </div>
          </div>
        </div>
      </section>

      <div class="banner banner-info banner-split" role="note">
        <div class="banner-content">
          ${ICONS.phone}
          <span><strong>Coming soon on TRMNL &amp; Google Play.</strong> Both the TRMNL plugin listing and the Android companion app are in final testing before launch.</span>
        </div>
        <div class="play-badge-wrap" role="img" aria-label="Google Play - Coming soon">
          <img src="/assets/google-play.svg" alt="" width="180" height="53" decoding="async">
          <span class="play-ribbon" aria-hidden="true">Soon</span>
        </div>
      </div>

      <section class="feature-grid" aria-label="Feature highlights">
        <article class="feature-card">
          <div class="icon-plate plate-rose">${ICONS.heart}</div>
          <h3>Health Connect</h3>
          <p>Daily steps, sleep stages, resting heart rate, HRV, and workouts - read-only and strictly opt-in.</p>
        </article>

        <article class="feature-card">
          <div class="icon-plate plate-lavender">${ICONS.phone}</div>
          <h3>Screen Time</h3>
          <p>Daily total, unlock count, category breakdown, and 7-day trends - never raw app titles or notifications.</p>
        </article>

        <article class="feature-card">
          <div class="icon-plate plate-sage">${ICONS.shield}</div>
          <h3>Private by Design</h3>
          <p>SHA-256 hashed tokens, 30-day rolling auto-prune, one-tap device revoke, and instant full data wipe.</p>
        </article>
      </section>

      <section class="card" aria-labelledby="preview-heading">
        <div class="card-head">
          <div class="icon-plate plate-sand">${ICONS.qr}</div>
          <div class="card-head-text">
            <h2 id="preview-heading">Companion App Preview</h2>
            <p>Simple QR pairing and transparent payload previews (tap any screen to inspect)</p>
          </div>
        </div>
        <div class="flow-grid">
          ${flowPreviewHtml}
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <nav class="footer-links" aria-label="Footer">
        <span>TRMNL Companion - Private Wellbeing Sync</span>
        <a href="/docs">Setup &amp; Privacy Guide</a>
        <a href="/healthz">Status</a>
      </nav>
      ${WORKS_WITH_TRMNL_BADGE_HTML}
    </footer>
  </div>
</body>
</html>`);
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

    c.header("Content-Security-Policy", PAGE_CSP);
    const flowStepsHtml = APP_FLOW_STEPS.map(
      (s) => `<figure class="flow-step">
          <a class="flow-shot-link" href="#${s.id}" aria-label="View ${s.title} screenshot full size">
            <picture>
              <source srcset="/assets/app-flow/${s.slug}-dark.webp" media="(prefers-color-scheme: dark)">
              <img src="/assets/app-flow/${s.slug}-light.webp" alt="${s.title} screen in TRMNL Companion Android app" width="560" height="1138" loading="lazy" decoding="async">
            </picture>
          </a>
          <figcaption class="flow-caption">
            <strong><span class="flow-step-num">${s.num}</span>${s.title}</strong>
            <span>${s.caption}</span>
          </figcaption>
        </figure>`,
    ).join("");

    const lightboxesHtml = APP_FLOW_STEPS.map(
      (s) => `<div id="${s.id}" class="lightbox" role="dialog" aria-modal="true" aria-label="${s.title} screenshot preview">
        <a class="lightbox-backdrop" href="#app-flow-heading" aria-label="Close preview"></a>
        <div class="lightbox-frame">
          <picture>
            <source srcset="/assets/app-flow/${s.slug}-dark.webp" media="(prefers-color-scheme: dark)">
            <img src="/assets/app-flow/${s.slug}-light.webp" alt="${s.title} screen in TRMNL Companion Android app" width="560" height="1138">
          </picture>
          <div class="lightbox-meta">
            <span><strong>${s.num} ${s.title}</strong></span>
            <a class="lightbox-close" href="#app-flow-heading">Close</a>
          </div>
        </div>
      </div>`,
    ).join("");

    return c.html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>TRMNL Companion - Documentation</title>
  ${renderSeoHead({
    origin: getPublicOrigin(c.env, c.req.url),
    title: "TRMNL Companion - Setup &amp; Privacy Guide",
    description:
      "Learn how to pair the TRMNL Companion Android app with your TRMNL e-paper display, review what is synced, and manage your privacy controls.",
    canonicalPath: "/docs",
  })}
  <style>${TRMNL_THEME_CSS}</style>
</head>
<body>
  <div class="page page-wide">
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
        <span>Displays opt-in daily <strong>Health Connect</strong> and <strong>Android Screen Time</strong> summaries on your TRMNL e-paper display.</span>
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

      <section class="card" aria-labelledby="app-flow-heading">
        <div class="card-head">
          <div class="icon-plate plate-lavender">${ICONS.phone}</div>
          <div class="card-head-text">
            <h2 id="app-flow-heading">App Setup Flow</h2>
            <p>Preview of the TRMNL Companion Android app screens (tap any screen to enlarge)</p>
          </div>
        </div>
        <div class="flow-grid">
          ${flowStepsHtml}
        </div>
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
      <nav class="footer-links" aria-label="Footer">
        <span>TRMNL Companion · Private Wellbeing Sync</span>
        ${footerLink}
      </nav>
      ${WORKS_WITH_TRMNL_BADGE_HTML}
    </footer>
  </div>
  ${lightboxesHtml}
</body>
</html>`);
  });

  return router;
}
