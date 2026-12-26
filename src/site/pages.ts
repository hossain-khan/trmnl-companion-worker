import pkg from "../../package.json";
import { formatPairingLifetime } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import { ICONS, TRMNL_THEME_CSS, WORKS_WITH_TRMNL_BADGE_HTML } from "../portal/theme.js";
import { SITE_CSS } from "./styles.js";

const REPO = "https://github.com/hossain-khan/trmnl-companion-worker";
const ANDROID_RELEASES = "https://github.com/hossain-khan/trmnl-android-companion/releases/latest";
const HOSTING = `${REPO}/blob/main/docs/SELF_HOSTING.md`;
const DASHBOARDS = [
  { id: "combined", asset: "combined", label: "Combined: Daily Goals", desc: "Steps, sleep, and screen time against your goals." },
  { id: "combined-breakdown", asset: "breakdown_combined", label: "Combined: Screen Time Breakdown", desc: "Screen time and app categories, alongside health metrics." },
  { id: "health", asset: "health", label: "Health Only", desc: "Steps, sleep stages, and heart rate." },
  { id: "screen-time", asset: "screen_time", label: "Screen Time Only", desc: "Daily usage, budget, unlocks, and category bars." },
] as const;
const APP_FLOW_STEPS = [
  ["01-pair-display", "Pair display", "Scan a single-use QR code."],
  ["02-dashboard", "Dashboard", "See status and controls."],
  ["03-health-connect", "Health Connect", "Choose health categories."],
  ["04-screen-time", "Screen Time", "Share aggregated usage."],
  ["05-verify-payload", "Review data", "Check the payload before sync."],
] as const;

function seo(origin: string, path: string, title: string, description: string): string {
  const url = escapeHtml(origin + path);
  const image = escapeHtml(origin + "/assets/og-dashboard-white-frame.jpg");
  return `<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="TRMNL Companion">
<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${image}">
<meta property="og:image:width" content="1774"><meta property="og:image:height" content="887">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">`;
}

function header(signedIn: boolean): string {
  return `<header class="site-header"><a class="site-brand" href="/" aria-label="TRMNL Companion home">${ICONS.display}<span><strong>TRMNL Companion</strong><small>Android wellbeing on e-paper</small></span></a><nav class="top-nav" aria-label="Main"><a href="/docs">Setup guide</a><a href="${REPO}">GitHub</a><a class="btn btn-outline btn-sm" href="${signedIn ? "/portal" : "https://trmnl.com"}">${signedIn ? "Settings" : "Open TRMNL"}</a></nav></header>`;
}
function footer(): string {
  return `<footer class="site-footer"><div class="footer-grid"><div class="footer-brand"><strong>TRMNL Companion</strong><p>Private wellbeing sync for <span class="nowrap">e-paper</span> displays.</p></div><div><strong>Product</strong><a href="/docs">Setup and privacy</a><a href="/docs#faq">FAQ</a></div><div><strong>Developers</strong><a href="${REPO}">Source code</a><a href="${HOSTING}">Self-hosting</a><a href="${REPO}/releases">Releases</a></div><div><strong>Support</strong><a href="${REPO}/issues">Report an issue</a><a href="${REPO}/security/policy">Security policy</a><a href="/healthz">Service status</a></div></div><div class="footer-bottom"><span class="footer-meta">Copyright 2026 Hossain Khan · Apache 2.0 · v${pkg.version}</span>${WORKS_WITH_TRMNL_BADGE_HTML}</div></footer>`;
}
function layout(origin: string, path: string, title: string, description: string, signedIn: boolean, content: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><title>${escapeHtml(title)}</title>${seo(origin,path,title,description)}<style>${TRMNL_THEME_CSS}${SITE_CSS}</style></head><body><div class="page page-wide">${header(signedIn)}<main>${content}</main>${footer()}</div></body></html>`;
}
function dashboardCards(): string {
  return DASHBOARDS.map((d,i)=>`<article class="dashboard-card"><a href="#preview-${d.id}" aria-label="Enlarge ${d.label} dashboard"><picture><source srcset="/assets/dashboards/${d.asset}-dark.webp" media="(prefers-color-scheme: dark)"><img src="/assets/dashboards/${d.asset}-og_png.webp" alt="Sample ${d.label} dashboard on a TRMNL display" ${i===0?'fetchpriority="high"':'loading="lazy"'}></picture></a><h3>${d.label}</h3><p>${d.desc}</p><a class="preview-expand" href="#preview-${d.id}">View larger</a></article>`).join("");
}
function appFlowLightboxes(): string {
  return APP_FLOW_STEPS.map(
    (s) =>
      `<div class="lightbox" id="flow-${s[0]}" role="dialog" aria-modal="true" aria-label="${s[1]} screen preview"><a class="lightbox-backdrop" href="#app-flow" aria-label="Close preview"></a><div class="lightbox-frame"><picture><source srcset="/assets/app-flow/${s[0]}-dark.webp" media="(prefers-color-scheme: dark)"><img src="/assets/app-flow/${s[0]}-light.webp" alt="${s[1]} screen in the TRMNL Companion Android app" width="560" height="1250"></picture><a class="lightbox-close" href="#app-flow">Close preview</a></div></div>`,
  ).join("");
}
function lightboxes(): string {
  return DASHBOARDS.map(d=>`<div class="lightbox" id="preview-${d.id}" role="dialog" aria-modal="true" aria-label="${d.label} dashboard preview"><a class="lightbox-backdrop" href="#" aria-label="Close preview"></a><div class="lightbox-frame"><picture><source srcset="/assets/dashboards/${d.asset}-dark.webp" media="(prefers-color-scheme: dark)"><img src="/assets/dashboards/${d.asset}-og_png.webp" alt="Sample ${d.label} dashboard. Values are illustrative."></picture><a class="lightbox-close" href="#">Close preview</a></div></div>`).join("");
}
function home(origin: string, signedIn: boolean, retentionDays: number): string {
  const cards = dashboardCards();
  const content = `<section class="hero" aria-labelledby="hero-heading">
<div class="hero-badge">${ICONS.android}<span>Android App - Coming Soon on Google Play</span></div>
<h1 id="hero-heading">Your daily wellbeing, calmly on e-paper.</h1>
<p class="hero-lead">Sync opt-in <strong>Health Connect</strong> and <strong>Android Screen Time</strong> summaries from your phone to your TRMNL display. Zero ads, zero tracking, rolling ${retentionDays}-day retention.</p>
<input type="checkbox" id="coming-soon-toggle" class="visually-hidden">
<div class="hero-actions"><label for="coming-soon-toggle" class="btn btn-primary" role="button">Install on TRMNL ${ICONS.arrowRight}</label><a class="btn btn-outline" href="/docs">Setup &amp; Privacy Guide</a></div>
<div class="soon-collapse" role="status" aria-live="polite"><div class="soon-inner"><div class="soon-banner"><div class="confetti-burst" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="soon-body">${ICONS.sparkles}<span><strong>Almost here!</strong> The TRMNL Companion plugin isn't publicly available yet and is coming soon. Thanks for checking it out.</span></div><label for="coming-soon-toggle" class="soon-dismiss" role="button">Dismiss</label></div></div></div>
</section>
<div class="banner banner-info banner-split">
  <div class="banner-content">${ICONS.phone}<span><strong>Coming soon on TRMNL &amp; Google Play.</strong> Find the latest Android app release on GitHub.</span></div>
  <div class="download-badges">
    <a class="github-release-badge" href="${ANDROID_RELEASES}">
      <img src="/assets/github-logo.svg" alt="" width="24" height="24">
      <span><small>Get the Android app on</small><strong>GitHub Releases</strong></span>
    </a>
    <div class="play-badge-wrap" role="img" aria-label="Google Play - Coming soon"><img src="/assets/google-play.svg" alt="" width="180" height="53" decoding="async"><span class="play-ribbon" aria-hidden="true">Soon</span></div>
  </div>
</div>
<section class="dashboard-section" aria-labelledby="dashboard-heading"><div class="section-heading"><p class="eyebrow">A clearer daily check-in</p><h2 id="dashboard-heading">Your data, at a glance.</h2><p>Sample values below show the dashboard layouts. Your display uses your own synced summaries.</p></div><div class="dashboard-grid">${cards}</div></section>
<section class="feature-grid" aria-label="Key features"><article class="feature-card"><h3>Choose what you share</h3><p>Opt in to daily health summaries and aggregated screen time categories.</p></article><article class="feature-card"><h3>Keep control</h3><p>Pairing codes expire. Revoke devices and delete synced data from your portal.</p></article><article class="feature-card"><h3>Run your own service</h3><p>Deploy the open-source Worker with your Cloudflare account and database.</p><a href="${HOSTING}">Read the self-hosting guide</a></article></section>
<section class="open-source" aria-labelledby="source-heading"><div><p class="eyebrow">Transparent by design</p><h2 id="source-heading">Open source. Yours to inspect.</h2><p>The Worker is published under Apache 2.0. Review how pairing, synchronization and data retention work, or run your own instance.</p></div><div class="source-actions"><a class="btn btn-primary" href="${REPO}">Explore the source</a><a href="${REPO}/blob/main/docs/ANDROID_API.md">Android API</a><a href="${REPO}/releases/tag/v${pkg.version}">Release v${pkg.version}</a></div></section>
${lightboxes()}`;
  return layout(origin,"/","TRMNL Companion - Daily wellbeing on e-paper","Bring opt-in Health Connect and aggregated screen time summaries to your TRMNL display. Open-source Worker, Apache 2.0, self-hostable.",signedIn,content);
}
function docs(origin: string, signedIn: boolean, retention: number, ttl: number): string {
  const gatewayUrl = escapeHtml(`${origin}/`);
  const steps = APP_FLOW_STEPS.map(
    (s, i) =>
      `<li><strong>${s[1]}.</strong> ${[
        "Install the plugin from your TRMNL dashboard if it’s available to your account.",
        "Open plugin Settings and generate a single-use code. Select Back to Settings when you’re done pairing.",
        `Install the <a href="${ANDROID_RELEASES}">Companion Android app</a> and scan the QR code to connect to <code>${gatewayUrl}</code>.`,
        "Choose the health and screen time categories you want to sync.",
        "Review permissions and inspect the compact JSON payload before syncing.",
      ][i]}</li>`,
  ).join("");
  const flow = APP_FLOW_STEPS.map(
    (s) =>
      `<figure class="flow-step"><a class="flow-shot-link" href="#flow-${s[0]}" aria-label="Enlarge ${s[1]} screen"><picture><source srcset="/assets/app-flow/${s[0]}-dark.webp" media="(prefers-color-scheme: dark)"><img loading="lazy" src="/assets/app-flow/${s[0]}-light.webp" alt="${s[1]} screen in the Android app" width="560" height="1250" decoding="async"></picture></a><figcaption><strong>${s[1]}</strong><span>${s[2]}</span></figcaption></figure>`,
  ).join("");
  const content=`<section class="docs-intro"><p class="eyebrow">Setup and privacy guide</p><h1>Connect your phone and display.</h1><p>Pair once, choose what to share and check your daily summaries on e-paper.</p><nav class="docs-nav" aria-label="On this page"><a href="#connect">Getting started</a><a href="#privacy">Privacy and data</a><a href="#faq">FAQ</a><a href="#support">Support</a></nav></section>
<section class="card" id="connect"><div class="card-head"><div class="icon-plate plate-sand">${ICONS.qr}</div><div class="card-head-text"><h2>Get started</h2><p>Three minutes to pair, then Android sync runs in the background.</p></div></div><ol class="steps">${steps}</ol></section>
<section class="card" id="app-flow"><div class="card-head"><div class="icon-plate plate-lavender">${ICONS.phone}</div><div class="card-head-text"><h2>Android setup</h2><p>Choose permissions and review sharing in the app.</p></div></div><div class="flow-grid">${flow}</div></section>
<section class="card" id="dashboard-settings"><div class="card-head"><div class="icon-plate plate-rose">${ICONS.sliders}</div><div class="card-head-text"><h2>Choose a dashboard</h2><p>Choose Health Only, Screen Time Only, or either Combined Wellness style. Set daily step, sleep, and screen time goals in Settings. Saved preferences apply on the next TRMNL refresh.</p></div></div><div class="dashboard-grid compact">${dashboardCards()}</div></section>
<section class="card" id="privacy"><div class="card-head"><div class="icon-plate plate-sage">${ICONS.shield}</div><div class="card-head-text"><h2>Privacy and data</h2><p>Understand what leaves your phone and what the service retains.</p></div></div><dl class="data-list"><div><dt>Data sent</dt><dd>Daily summaries selected in Android, including health categories and aggregated screen time. No raw app titles are needed by the Worker.</dd></div><div><dt>Stored summaries</dt><dd>This server prunes synced metrics after ${retention} ${retention === 1 ? "day" : "days"}. Dashboard settings and the account installation remain until changed or uninstalled.</dd></div><div><dt>Pairing</dt><dd>Codes are single-use and expire after ${formatPairingLifetime(ttl)}. Device tokens are stored as SHA-256 digests.</dd></div><div><dt>Stop sharing</dt><dd>Disabling a category stops future uploads. Previously synced values may remain until automatic cleanup or data deletion.</dd></div><div><dt>Delete data</dt><dd>The portal can erase summaries and revoke all paired devices while keeping the plugin installed. Uninstalling deletes the account.</dd></div></dl></section>
<section class="card" id="faq"><div class="card-head"><div class="icon-plate plate-sand">${ICONS.helpCircle}</div><div class="card-head-text"><h2>Frequently asked</h2><p>Quick answers on pairing, syncing, and self-hosting.</p></div></div><details><summary>Pairing code invalid or expired?</summary><p>Generate a fresh code from plugin Settings. Codes expire after ${formatPairingLifetime(ttl)} and can be used once.</p></details><details><summary>Why is the dashboard empty?</summary><p>Check pairing, Android permissions, selected sharing categories and whether a sync succeeded.</p></details><details><summary>Why is an update delayed?</summary><p>Android background scheduling and the TRMNL display refresh are separate. Check network access, WorkManager status and the last successful sync.</p></details><details><summary>Can I connect more than one phone?</summary><p>You can pair multiple phones, but their summaries are not merged. Use one active phone for syncing and revoke old devices in Settings.</p></details><details><summary>Can I use a self-hosted server?</summary><p>Yes, when the Android build supports custom server origins. Review and approve the exact HTTPS origin before pairing.</p></details></section>
<section class="card" id="support"><div class="card-head"><div class="icon-plate plate-lavender">${ICONS.messageCircle}</div><div class="card-head-text"><h2>Community and support</h2><p>Report product issues publicly. Send security concerns privately.</p></div></div><div class="source-actions"><a href="${REPO}/issues">Report an issue</a><a href="${REPO}/issues/new/choose">Suggest a feature</a><a href="${REPO}/security/policy">Security policy</a><a href="${REPO}/releases">Release history</a></div></section>`;
  return layout(origin,"/docs","TRMNL Companion - Setup and privacy guide","Pair your Android phone, configure dashboards and understand privacy, retention and self-hosting.",signedIn,content+lightboxes()+appFlowLightboxes());
}
export function renderSitePage(params:{path:"/"|"/docs";origin:string;signedIn:boolean;retentionDays:number;codeSeconds:number}):string {
 return params.path==="/docs"?docs(params.origin,params.signedIn,params.retentionDays,params.codeSeconds):home(params.origin,params.signedIn,params.retentionDays);
}
