import { formatPairingLifetime } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import type { PublicDeviceSummary } from "../repositories/devices.js";
import { webStylesheetLinks } from "../lib/web-styles.js";
import { ICONS, WORKS_WITH_TRMNL_BADGE_HTML } from "./theme.js";

export interface PortalRenderModel {
  account: AccountRow;
  devices: PublicDeviceSummary[];
  retentionDays: number;
  notice?: string;
  error?: string;
  trmnlReturnUrl?: string;
}

interface PairingDetails {
  formattedCode: string;
  pairUri: string;
  qrSvg: string;
  ttlSeconds: number;
}

const DASHBOARD_OPTIONS = [
  {
    value: "daily_goals",
    title: "Daily Goals",
    description: "Steps, sleep, and screen budget at a glance.",
    preview: `<rect x="8" y="9" width="26" height="34" rx="3" fill="none"/>
      <rect x="37" y="9" width="26" height="34" rx="3" fill="none"/>
      <rect x="66" y="9" width="26" height="34" rx="3" fill="none"/>
      <path d="M16 20h10m19 0h10m19 0h10M13 33h16m13 0h16m13 0h16" stroke-width="2"/>`,
  },
  {
    value: "screen_time_breakdown",
    title: "Screen Time Breakdown",
    description: "Screen time and app categories up front.",
    preview: `<rect x="8" y="9" width="39" height="34" rx="3" fill="currentColor"/>
      <path class="dashboard-preview-cutout" d="M17 22h21m-16 9h11" stroke-width="2"/>
      <rect x="51" y="9" width="41" height="34" rx="3" fill="none"/>
      <path d="M57 20h28m-28 7h23m-23 7h16" stroke-width="2"/>`,
  },
] as const;

function formatSyncTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${iso.slice(0, 10)} · ${iso.slice(11, 16)} UTC`;
}

function formatSyncSources(raw: string | null): string {
  if (!raw) return "Pending";
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return "Pending";
  const unique = [...new Set(parts)];
  const order: Record<string, number> = { health: 0, screen_time: 1 };
  unique.sort((a, b) => (order[a] ?? 99) - (order[b] ?? 99));
  return unique
    .map((src) => {
      if (src === "health") return "Health Connect";
      if (src === "screen_time") return "Screen Time";
      return src;
    })
    .join(", ");
}

function formatShortDeviceId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(-4) || id.slice(-4)).toLowerCase();
}

function formatHoursMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${m}m`;
}

export function renderPortalPage(model: PortalRenderModel): string {
  const { account, devices, retentionDays, notice, error, trmnlReturnUrl } = model;

  const deviceRows =
    devices.length === 0
      ? `<div class="empty-state">No Android devices paired yet. Generate a single-use QR code above to connect <strong>TRMNL Companion</strong>.</div>`
      : `<ul class="device-list">${devices
          .map((d) => {
            const hasSynced = Boolean(d.last_sync_at);
            const shortId = formatShortDeviceId(d.id);
            const pairedDate = d.created_at ? d.created_at.slice(0, 10) : "";
            const pill = hasSynced
              ? `<span class="status-pill"><span class="dot" aria-hidden="true"></span>Synced</span>`
              : `<span class="status-pill status-pill-muted"><span class="dot" aria-hidden="true"></span>Awaiting sync</span>`;
            const detailParts: string[] = [];
            if (d.last_sync_at) {
              detailParts.push(
                `Last sync <span class="tnum">${escapeHtml(formatSyncTimestamp(d.last_sync_at))}</span>`,
              );
              detailParts.push(escapeHtml(formatSyncSources(d.last_sync_src)));
            } else {
              detailParts.push("No data received yet");
            }
            if (pairedDate) {
              detailParts.push(`Paired <span class="tnum">${escapeHtml(pairedDate)}</span>`);
            }
            return `<li class="device-item">
              <div class="device-meta">
                <div>
                  <strong>${escapeHtml(d.device_name)}</strong> <span class="muted small tnum">&middot; ${escapeHtml(shortId)}</span>${pill}
                  <div class="muted small">${detailParts.join(" &middot; ")}</div>
                </div>
              </div>
              <form method="post" action="/portal/devices/${encodeURIComponent(d.id)}/revoke">
                <button type="submit" class="btn btn-danger btn-sm">Revoke</button>
              </form>
            </li>`;
          })
          .join("")}</ul>`;

  const headerAction = trmnlReturnUrl
    ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(trmnlReturnUrl)}">Return to TRMNL ${ICONS.arrowRight}</a>`
    : "";
  return renderPortalLayout({
    title: "Settings &amp; Pairing",
    subtitle: "Android Wellbeing &amp; Display Settings",
    headerAction,
    scriptSrc: "/assets/portal-preferences.js",
    body: `
      ${
        notice
          ? `<div class="banner banner-ok" role="status">${ICONS.checkCircle}<span>${escapeHtml(notice)}</span></div>`
          : ""
      }
      ${
        error
          ? `<div class="banner banner-err" role="alert">${ICONS.alertCircle}<span>${escapeHtml(error)}</span></div>`
          : ""
      }

      ${renderPairingCard()}
      <section class="card" aria-labelledby="prefs-heading">
        <div class="preferences-header">
          <div class="card-head">
            <div class="icon-plate plate-sand">${ICONS.sliders}</div>
            <div class="card-head-text">
              <h2 id="prefs-heading">Display Preferences &amp; Goals</h2>
              <p>Saved settings apply on the next TRMNL refresh.</p>
            </div>
          </div>
          <div id="preferences-feedback" class="preferences-feedback" hidden>
            <div id="preferences-status" class="preferences-status" role="status" aria-atomic="true">
              <span class="preferences-badge">
                <span class="preferences-icon" data-icon="neutral">${ICONS.sync}</span>
                <span class="preferences-icon" data-icon="saved">${ICONS.checkCircle}</span>
                <span class="preferences-icon" data-icon="error">${ICONS.alertCircle}</span>
                <span id="preferences-status-label"></span>
              </span>
              <span id="preferences-status-detail" class="hint" hidden></span>
            </div>
            <button id="retry-preferences" type="submit" form="display-preferences" class="btn btn-outline btn-sm" hidden>Retry</button>
          </div>
        </div>
        <form id="display-preferences" method="post" action="/portal/settings" aria-labelledby="prefs-heading">
          <div class="field">
            <label for="display_mode">Display Mode</label>
            <select id="display_mode" name="display_mode">
              <option value="combined" ${account.display_mode === "combined" ? "selected" : ""}>Combined Wellness (Health + Screen Time)</option>
              <option value="health" ${account.display_mode === "health" ? "selected" : ""}>Health Connect Only</option>
              <option value="screen_time" ${account.display_mode === "screen_time" ? "selected" : ""}>Screen Time Only</option>
            </select>
          </div>

          <fieldset class="dashboard-picker" aria-describedby="dashboard-style-hint">
            <legend>Combined Dashboard Style</legend>
            <p id="dashboard-style-hint" class="hint">Applies to Combined Wellness. Your choice is saved when you switch display modes.</p>
            <div class="field-grid">
              ${DASHBOARD_OPTIONS.map((option) => `
                <label class="dashboard-option">
                  <input type="radio" name="dashboard_style" value="${option.value}"${account.dashboard_style === option.value ? " checked" : ""}>
                  <span class="dashboard-option-content">
                    <svg viewBox="0 0 100 52" fill="none" stroke="currentColor" aria-hidden="true">${option.preview}</svg>
                    <strong>${option.title}</strong>
                    <span class="hint">${option.description}</span>
                  </span>
                </label>
              `).join("")}
            </div>
          </fieldset>

          <div class="field-grid">
            <div class="field">
              <label for="step_goal">Daily Step Goal</label>
              <input id="step_goal" name="step_goal" type="number" inputmode="numeric" min="500" max="100000" value="${account.step_goal}" required>
            </div>
            <div class="field">
              <label for="sleep_goal_min">Sleep Goal (min)</label>
              <input id="sleep_goal_min" name="sleep_goal_min" type="number" inputmode="numeric" min="180" max="960" value="${account.sleep_goal_min}" aria-describedby="sleep-hint" required>
              <span id="sleep-hint" class="hint tnum">${account.sleep_goal_min} min = ${formatHoursMinutes(account.sleep_goal_min)}</span>
            </div>
            <div class="field">
              <label for="screen_goal_min">Screen Budget (min)</label>
              <input id="screen_goal_min" name="screen_goal_min" type="number" inputmode="numeric" min="15" max="1440" value="${account.screen_goal_min}" aria-describedby="screen-hint" required>
              <span id="screen-hint" class="hint tnum">${account.screen_goal_min} min = ${formatHoursMinutes(account.screen_goal_min)}</span>
            </div>
          </div>

          <div class="actions">
            <button id="save-preferences" type="submit" class="btn btn-outline">Save Settings</button>
          </div>
        </form>
        <p class="hint">Saved account timezone: <code>${escapeHtml(account.timezone)}</code></p>
      </section>

      <section class="card" aria-labelledby="devices-heading">
        <div class="card-head">
          <div class="icon-plate plate-lavender">${ICONS.phone}</div>
          <div class="card-head-text">
            <h2 id="devices-heading">Paired Devices (<span class="tnum">${devices.length}</span>)</h2>
            <p>Revoking a device immediately invalidates its sync token</p>
          </div>
        </div>
        ${
          devices.length > 1
            ? `<div class="banner banner-info" role="note">${ICONS.alertCircle}<span><strong>Multiple devices connected.</strong> Syncing multiple devices is not supported yet - the most recent sync wins (last-write-wins). If you re-paired the same phone, revoke the older entry below.</span></div>`
            : ""
        }
        ${deviceRows}
      </section>

      <section class="card" aria-labelledby="privacy-heading">
        <div class="card-head">
          <div class="icon-plate plate-sage">${ICONS.shield}</div>
          <div class="card-head-text">
            <h2 id="privacy-heading">Privacy &amp; Data Control</h2>
            <p>Rolling ${retentionDays}-day retention · hashed tokens · zero telemetry logs</p>
          </div>
        </div>
        <p class="muted small">Synced daily summaries are automatically pruned after ${retentionDays} ${retentionDays === 1 ? "day" : "days"}. You can immediately erase all synced metrics and revoke all paired devices below without uninstalling the TRMNL plugin.</p>
        <details class="confirm-details">
          <summary class="btn btn-danger">Delete All Synced Data &amp; Unpair Devices</summary>
          <div class="confirm-panel" role="region" aria-label="Confirm data deletion">
            <strong>Are you sure?</strong> This permanently erases all synced Health Connect and Screen Time summaries and immediately disconnects every paired Android device. Your TRMNL plugin installation stays active.
            <form method="post" action="/portal/data/delete" class="actions">
              <button type="submit" class="btn btn-danger-solid btn-sm">Yes, Delete Everything</button>
            </form>
          </div>
        </details>
      </section>`,
  });
}

export function renderPairingPage(pairing: PairingDetails): string {
  return renderPortalLayout({
    title: "Pair Android Device",
    subtitle: "Android Device Pairing",
    headerAction: `<a class="btn btn-outline btn-sm" href="/portal">${ICONS.arrowLeft} Back to Settings</a>`,
    scriptSrc: "/assets/portal-pairing.js",
    body: renderPairingCard(pairing),
  });
}

function renderPairingCard(pairing?: PairingDetails): string {
  const pairingSection = pairing
    ? `<div class="qr-card">
        <div class="qr-svg" role="img" aria-label="Pairing QR code for ${escapeHtml(pairing.formattedCode)}">${pairing.qrSvg}</div>
        <div class="qr-details">
          <div class="code-row">
            <div class="code-plate">
              <p id="pairing-code" class="code-display">${escapeHtml(pairing.formattedCode)}</p>
            </div>
            <span class="copy-wrap">
              <button type="button" class="btn btn-outline btn-sm copy-button" command="--copy" commandfor="pairing-code" hidden>
                <span class="copy-icon-idle">${ICONS.copy}</span>
                <span class="copy-icon-done">${ICONS.checkCircle}</span>
                <span>Copy</span>
              </button>
              <span class="copy-tip" role="status"></span>
            </span>
          </div>
          <p class="muted small">Scan this QR code in <strong>TRMNL Companion</strong> or enter the code manually. Expires in <span class="tnum">${formatPairingLifetime(pairing.ttlSeconds)}</span> and can only be used once.</p>
          <p class="small"><a href="${escapeHtml(pairing.pairUri)}">Open directly in Android app</a></p>
        </div>
      </div>`
    : `<p class="muted small">Generate a single-use pairing QR code to securely link your Android phone without sharing any TRMNL credentials.</p>`;

  return `<section class="card" aria-labelledby="pair-heading">
        <div class="card-head">
          <div class="icon-plate plate-rose">${ICONS.qr}</div>
          <div class="card-head-text">
            <h2 id="pair-heading">Pair Android Device</h2>
            <p>Single-use pairing code</p>
          </div>
        </div>
        ${pairingSection}
        <form method="post" action="/portal/pair-code" class="actions">
          <button type="submit" class="btn btn-primary">${pairing ? "Generate Another Code" : "Generate New Pairing QR Code"}</button>
        </form>
      </section>`;
}

function renderPortalLayout(options: {
  title: string;
  subtitle: string;
  headerAction: string;
  scriptSrc?: string;
  body: string;
}): string {
  const { title, subtitle, headerAction, scriptSrc, body } = options;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>TRMNL Companion - ${title}</title>
  ${webStylesheetLinks("portal")}
</head>
<body>
  <div class="page">
    <header class="site-header">
      <div class="brand">
        <div class="brand-mark">${ICONS.display}</div>
        <div class="brand-text">
          <h1>TRMNL Companion</h1>
          <p class="subtitle">${subtitle}</p>
        </div>
      </div>
      ${headerAction}
    </header>

    <main>
      ${body}
    </main>

    <footer class="site-footer">
      <nav class="footer-links" aria-label="Footer">
        <span>TRMNL Companion · Private Wellbeing Sync</span>
        <a href="/docs">Documentation</a>
      </nav>
      ${WORKS_WITH_TRMNL_BADGE_HTML}
    </footer>
  </div>
  ${scriptSrc ? `<script src="${scriptSrc}" defer></script>` : ""}
</body>
</html>`;
}
