import {
  formatLocalTimestamp,
  formatRelativeTime,
  formatShortDate,
} from "../../lib/date.js";
import type { PublicDeviceSummary } from "../../repositories/devices.js";
import { Icon } from "../components/Branding.js";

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

function DeviceRow({
  device,
  nowMs,
  timeZone,
}: {
  device: PublicDeviceSummary;
  nowMs: number;
  timeZone: string;
}) {
  const pairedDate = device.created_at?.slice(0, 10);
  const formattedPairedDate =
    pairedDate && /^\d{4}-\d{2}-\d{2}$/.test(pairedDate)
      ? formatShortDate(pairedDate)
      : pairedDate;
  return (
    <li class="device-item">
      <div class="device-meta">
        <div>
          <strong>{device.device_name}</strong>{" "}
          <span class="muted small tnum">
            · {formatShortDeviceId(device.id)}
          </span>
          <span
            class={
              device.last_sync_at
                ? "status-pill"
                : "status-pill status-pill-muted"
            }
          >
            <span class="dot" aria-hidden="true" />
            {device.last_sync_at ? "Synced" : "Awaiting sync"}
          </span>
          <div class="muted small">
            {device.last_sync_at ? (
              <>
                Last sync{" "}
                <time
                  class="tnum sync-time"
                  datetime={device.last_sync_at}
                  title={formatLocalTimestamp(device.last_sync_at, timeZone)}
                  data-relative-time="true"
                >
                  {formatRelativeTime(device.last_sync_at, nowMs)}
                </time>{" "}
                · {formatSyncSources(device.last_sync_src)}
              </>
            ) : (
              "No data received yet"
            )}
            {pairedDate ? (
              <>
                {" "}
                · Paired{" "}
                <time class="tnum" datetime={pairedDate} title={pairedDate}>
                  {formattedPairedDate}
                </time>
              </>
            ) : null}
          </div>
        </div>
      </div>
      <form
        method="post"
        action={`/portal/devices/${encodeURIComponent(device.id)}/revoke`}
      >
        <button type="submit" class="btn btn-danger btn-sm">
          Revoke
        </button>
      </form>
    </li>
  );
}

export function PairedDevices({
  devices,
  nowMs,
  timeZone,
}: {
  devices: PublicDeviceSummary[];
  nowMs: number;
  timeZone: string;
}) {
  return (
    <section class="card" aria-labelledby="devices-heading">
      <div class="card-head">
        <div class="icon-plate plate-lavender">
          <Icon name="phone" />
        </div>
        <div class="card-head-text">
          <h2 id="devices-heading">
            Paired Devices (<span class="tnum">{devices.length}</span>)
          </h2>
          <p>Revoking a device immediately invalidates its sync token</p>
        </div>
      </div>
      {devices.length > 1 ? (
        <div class="banner banner-info" role="note">
          <Icon name="alertCircle" />
          <span>
            <strong>Multiple devices connected.</strong> Syncing multiple
            devices is not supported yet - the most recent sync wins
            (last-write-wins). If you re-paired the same phone, revoke the older
            entry below.
          </span>
        </div>
      ) : null}
      {devices.length > 0 ? (
        <ul class="device-list">
          {devices.map((device) => (
            <DeviceRow device={device} nowMs={nowMs} timeZone={timeZone} />
          ))}
        </ul>
      ) : (
        <div class="empty-state">
          No Android devices paired yet. Generate a single-use QR code above to
          connect <strong>TRMNL Companion</strong>.
        </div>
      )}
    </section>
  );
}
