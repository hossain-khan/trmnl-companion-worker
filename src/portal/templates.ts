import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import type { PublicDeviceSummary } from "../repositories/devices.js";
import { ICONS, TRMNL_THEME_CSS } from "./theme.js";

export interface PortalRenderModel {
  account: AccountRow;
  devices: PublicDeviceSummary[];
  notice?: string;
  error?: string;
  pairing?: {
    formattedCode: string;
    pairUri: string;
    qrSvg: string;
    expiresInMinutes: number;
  };
  trmnlReturnUrl?: string;
}

function formatSyncTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${iso.slice(0, 10)} · ${iso.slice(11, 16)} UTC`;
}

function formatSyncSource(src: string | null): string {
  if (src === "health") return "Health Connect";
  if (src === "screen_time") return "Screen Time";
  return src ?? "Pending";
}

export function renderPortalPage(model: PortalRenderModel): string {
  const { account, devices, notice, error, pairing, trmnlReturnUrl } = model;

  const deviceRows =
    devices.length === 0
      ? `<div class="empty-state">No Android devices paired yet. Generate a single-use QR code above to connect <strong>TRMNL Companion</strong>.</div>`
      : `<ul class="device-list">${devices
          .map((d) => {
            const hasSynced = Boolean(d.last_sync_at);
            const pill = hasSynced
              ? `<span class="status-pill"><span class="dot" aria-hidden="true"></span>Synced</span>`
              : `<span class="status-pill status-pill-muted"><span class="dot" aria-hidden="true"></span>Awaiting sync</span>`;
            const detail = d.last_sync_at
              ? `Last sync <span class="tnum">${escapeHtml(formatSyncTimestamp(d.last_sync_at))}</span> · ${escapeHtml(formatSyncSource(d.last_sync_src))}`
              : "No data received yet";
            return `<li class="device-item">
              <div class="device-meta">
                <div>
                  <strong>${escapeHtml(d.device_name)}</strong>${pill}
                  <div class="muted small">${detail}</div>
                </div>
              </div>
              <form method="post" action="/portal/devices/${encodeURIComponent(d.id)}/revoke">
                <button type="submit" class="btn btn-danger btn-sm">Revoke</button>
              </form>
            </li>`;
          })
          .join("")}</ul>`;

  const pairingSection = pairing
    ? `<div class="qr-card">
        <div class="qr-svg" role="img" aria-label="Pairing QR code for ${escapeHtml(pairing.formattedCode)}">${pairing.qrSvg}</div>
        <div class="qr-details">
          <div class="code-plate">
            <p class="code-display">${escapeHtml(pairing.formattedCode)}</p>
          </div>
          <p class="muted small">Scan this QR code in <strong>TRMNL Companion</strong> or enter the code manually. Expires in <span class="tnum">${pairing.expiresInMinutes}</span> minutes and can only be used once.</p>
          <p class="small"><a href="${escapeHtml(pairing.pairUri)}">Open directly in Android app</a></p>
        </div>
      </div>`
    : `<p class="muted small">Generate a single-use pairing QR code to securely link your Android phone without sharing any TRMNL credentials.</p>`;

  const primaryPairBtnClass = pairing ? "btn btn-outline" : "btn btn-primary";
  const saveBtnClass = pairing ? "btn btn-primary" : "btn btn-ink";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <title>TRMNL Companion — Settings &amp; Pairing</title>
  <style>${TRMNL_THEME_CSS}</style>
</head>
<body>
  <div class="page">
    <header class="site-header">
      <div class="brand">
        <div class="brand-mark">${ICONS.display}</div>
        <div class="brand-text">
          <h1>TRMNL Companion</h1>
          <p class="subtitle">Android Wellbeing &amp; Display Settings</p>
        </div>
      </div>
      ${
        trmnlReturnUrl
          ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(trmnlReturnUrl)}">Return to TRMNL ${ICONS.arrowRight}</a>`
          : ""
      }
    </header>

    <main>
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

      <section class="card" aria-labelledby="pair-heading">
        <div class="card-head">
          <div class="icon-plate plate-rose">${ICONS.qr}</div>
          <div class="card-head-text">
            <h2 id="pair-heading">Pair Android Device</h2>
            <p>One-time encrypted pairing code valid for 10 minutes</p>
          </div>
        </div>
        ${pairingSection}
        <form method="post" action="/portal/pair-code" class="actions">
          <button type="submit" class="${primaryPairBtnClass}">${pairing ? "Generate Another Code" : "Generate New Pairing QR Code"}</button>
        </form>
      </section>

      <section class="card" aria-labelledby="prefs-heading">
        <div class="card-head">
          <div class="icon-plate plate-sand">${ICONS.sliders}</div>
          <div class="card-head-text">
            <h2 id="prefs-heading">Display Preferences &amp; Goals</h2>
            <p>Customize what appears on your TRMNL e-ink display</p>
          </div>
        </div>
        <form method="post" action="/portal/settings" aria-labelledby="prefs-heading">
          <div class="field">
            <label for="display_mode">Display Mode</label>
            <select id="display_mode" name="display_mode">
              <option value="combined" ${account.display_mode === "combined" ? "selected" : ""}>Combined Wellness (Health + Screen Time)</option>
              <option value="health" ${account.display_mode === "health" ? "selected" : ""}>Health Connect Only</option>
              <option value="screen_time" ${account.display_mode === "screen_time" ? "selected" : ""}>Screen Time Only</option>
            </select>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="step_goal">Daily Step Goal</label>
              <input id="step_goal" name="step_goal" type="number" inputmode="numeric" min="500" max="100000" value="${account.step_goal}" required>
            </div>
            <div class="field">
              <label for="sleep_goal_min">Sleep Goal (min)</label>
              <input id="sleep_goal_min" name="sleep_goal_min" type="number" inputmode="numeric" min="180" max="960" value="${account.sleep_goal_min}" required>
            </div>
            <div class="field">
              <label for="screen_goal_min">Screen Budget (min)</label>
              <input id="screen_goal_min" name="screen_goal_min" type="number" inputmode="numeric" min="15" max="1440" value="${account.screen_goal_min}" required>
            </div>
          </div>

          <div class="field">
            <label for="timezone">Timezone (IANA)</label>
            <input id="timezone" name="timezone" type="text" maxlength="64" autocorrect="off" autocapitalize="none" spellcheck="false" value="${escapeHtml(account.timezone)}" aria-describedby="tz-hint" required>
            <span id="tz-hint" class="hint">Example: America/New_York, Europe/London, UTC</span>
          </div>

          <div class="actions">
            <button type="submit" class="${saveBtnClass}">Save Settings</button>
          </div>
        </form>
      </section>

      <section class="card" aria-labelledby="devices-heading">
        <div class="card-head">
          <div class="icon-plate plate-lavender">${ICONS.phone}</div>
          <div class="card-head-text">
            <h2 id="devices-heading">Paired Devices (<span class="tnum">${devices.length}</span>)</h2>
            <p>Revoking a device immediately invalidates its sync token</p>
          </div>
        </div>
        ${deviceRows}
      </section>

      <section class="card" aria-labelledby="privacy-heading">
        <div class="card-head">
          <div class="icon-plate plate-sage">${ICONS.shield}</div>
          <div class="card-head-text">
            <h2 id="privacy-heading">Privacy &amp; Data Control</h2>
            <p>Rolling 30-day retention · hashed tokens · zero telemetry logs</p>
          </div>
        </div>
        <p class="muted small">Synced daily summaries are automatically pruned after 30 days. You can immediately erase all synced metrics and revoke all paired devices below without uninstalling the TRMNL plugin.</p>
        <details class="confirm-details">
          <summary class="btn btn-danger">Delete All Synced Data &amp; Unpair Devices</summary>
          <div class="confirm-panel" role="region" aria-label="Confirm data deletion">
            <strong>Are you sure?</strong> This permanently erases all synced Health Connect and Screen Time summaries and immediately disconnects every paired Android device. Your TRMNL plugin installation stays active.
            <form method="post" action="/portal/data/delete" class="actions">
              <button type="submit" class="btn btn-danger-solid btn-sm">Yes, Delete Everything</button>
            </form>
          </div>
        </details>
      </section>
    </main>

    <footer class="site-footer">
      <span>TRMNL Companion · Private Wellbeing Sync</span>
      <a href="/docs">Documentation</a>
    </footer>
  </div>
</body>
</html>`;
}
