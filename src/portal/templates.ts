import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import type { PublicDeviceSummary } from "../repositories/devices.js";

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

export function renderPortalPage(model: PortalRenderModel): string {
  const { account, devices, notice, error, pairing, trmnlReturnUrl } = model;

  const deviceRows =
    devices.length === 0
      ? `<p class="muted">No Android devices paired yet. Generate a QR code below to pair TRMNL Companion.</p>`
      : `<ul class="device-list">${devices
          .map(
            (d) => `<li class="device-item">
              <div>
                <strong>${escapeHtml(d.device_name)}</strong>
                <div class="muted small">
                  Last sync: ${d.last_sync_at ? `${escapeHtml(d.last_sync_at)} (${escapeHtml(d.last_sync_src ?? "unknown")})` : "Never"}
                </div>
              </div>
              <form method="post" action="/portal/devices/${encodeURIComponent(d.id)}/revoke">
                <button type="submit" class="btn btn-danger">Revoke</button>
              </form>
            </li>`,
          )
          .join("")}</ul>`;

  const pairingSection = pairing
    ? `<div class="qr-card">
        <div class="qr-svg">${pairing.qrSvg}</div>
        <div>
          <p class="code-display">${escapeHtml(pairing.formattedCode)}</p>
          <p class="muted small">Scan in <strong>TRMNL Companion</strong> or enter the code manually. Expires in ${pairing.expiresInMinutes} minutes and can only be used once.</p>
          <p class="small"><a href="${escapeHtml(pairing.pairUri)}">Open directly in Android app</a></p>
        </div>
      </div>`
    : `<p class="muted">Generate a single-use pairing QR code to connect your Android phone.</p>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TRMNL Companion — Settings &amp; Pairing</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 720px; margin: 2rem auto; padding: 0 1rem; line-height: 1.5; }
    header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #8884; padding-bottom: .75rem; margin-bottom: 1.5rem; }
    h1 { font-size: 1.4rem; margin: 0; }
    h2 { font-size: 1.1rem; margin: 0 0 .75rem; }
    section { border: 1px solid #8884; border-radius: 10px; padding: 1.25rem; margin-bottom: 1.25rem; }
    label { display: block; font-weight: 600; margin-top: .75rem; font-size: .9rem; }
    input, select { width: 100%; box-sizing: border-box; padding: .5rem .65rem; margin-top: .25rem; border-radius: 6px; border: 1px solid #8886; font: inherit; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: .75rem; }
    .btn { display: inline-block; padding: .55rem 1rem; border-radius: 6px; border: 1px solid #000; background: #111; color: #fff; font-weight: 600; cursor: pointer; text-decoration: none; font-size: .9rem; }
    .btn-secondary { background: transparent; color: inherit; border-color: #8888; }
    .btn-danger { background: #b91c1c; border-color: #991b1b; color: #fff; }
    .actions { display: flex; gap: .75rem; flex-wrap: wrap; margin-top: 1rem; }
    .banner { padding: .75rem 1rem; border-radius: 8px; margin-bottom: 1rem; font-size: .95rem; }
    .banner-ok { background: #16a34a22; border: 1px solid #16a34a88; }
    .banner-err { background: #dc262622; border: 1px solid #dc262688; }
    .muted { opacity: .75; }
    .small { font-size: .85rem; }
    .device-list { list-style: none; padding: 0; margin: 0; }
    .device-item { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .75rem 0; border-bottom: 1px solid #8883; }
    .device-item:last-child { border-bottom: none; }
    .qr-card { display: flex; gap: 1.25rem; align-items: center; flex-wrap: wrap; margin-top: .75rem; }
    .qr-svg { width: 180px; height: 180px; background: #fff; padding: 8px; border-radius: 8px; border: 1px solid #8884; }
    .qr-svg svg { width: 100%; height: 100%; display: block; }
    .code-display { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 1.5rem; font-weight: 700; letter-spacing: .12em; margin: 0 0 .25rem; }
  </style>
</head>
<body>
  <header>
    <h1>TRMNL Companion</h1>
    ${trmnlReturnUrl ? `<a class="btn btn-secondary" href="${escapeHtml(trmnlReturnUrl)}">Return to TRMNL</a>` : ""}
  </header>

  ${notice ? `<div class="banner banner-ok">${escapeHtml(notice)}</div>` : ""}
  ${error ? `<div class="banner banner-err">${escapeHtml(error)}</div>` : ""}

  <section>
    <h2>Display Preferences &amp; Goals</h2>
    <form method="post" action="/portal/settings">
      <label for="display_mode">Display Mode</label>
      <select id="display_mode" name="display_mode">
        <option value="combined" ${account.display_mode === "combined" ? "selected" : ""}>Combined Wellness (Health + Screen Time)</option>
        <option value="health" ${account.display_mode === "health" ? "selected" : ""}>Health Connect Only</option>
        <option value="screen_time" ${account.display_mode === "screen_time" ? "selected" : ""}>Screen Time Only</option>
      </select>

      <div class="grid">
        <div>
          <label for="step_goal">Daily Step Goal</label>
          <input id="step_goal" name="step_goal" type="number" min="500" max="100000" value="${account.step_goal}" required>
        </div>
        <div>
          <label for="sleep_goal_min">Sleep Goal (minutes)</label>
          <input id="sleep_goal_min" name="sleep_goal_min" type="number" min="180" max="960" value="${account.sleep_goal_min}" required>
        </div>
        <div>
          <label for="screen_goal_min">Screen Time Budget (minutes)</label>
          <input id="screen_goal_min" name="screen_goal_min" type="number" min="15" max="1440" value="${account.screen_goal_min}" required>
        </div>
      </div>

      <label for="timezone">Timezone (IANA)</label>
      <input id="timezone" name="timezone" type="text" maxlength="64" value="${escapeHtml(account.timezone)}" required>

      <div class="actions">
        <button type="submit" class="btn">Save Settings</button>
      </div>
    </form>
  </section>

  <section>
    <h2>Pair Android Device</h2>
    ${pairingSection}
    <form method="post" action="/portal/pair-code" class="actions">
      <button type="submit" class="btn">Generate New Pairing QR Code</button>
    </form>
  </section>

  <section>
    <h2>Paired Devices (${devices.length})</h2>
    ${deviceRows}
  </section>

  <section>
    <h2>Privacy &amp; Data Control</h2>
    <p class="muted small">Synced daily summaries are automatically pruned after 30 days. You can immediately erase all synced metrics and revoke all paired devices below without uninstalling the TRMNL plugin.</p>
    <form method="post" action="/portal/data/delete" class="actions">
      <button type="submit" class="btn btn-danger">Delete All Synced Data &amp; Unpair Devices</button>
    </form>
  </section>
</body>
</html>`;
}
