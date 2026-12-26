import { Icon } from "../components/Branding.js";

export function PrivacyControls({ retentionDays }: { retentionDays: number }) {
  return (
    <section class="card" aria-labelledby="privacy-heading">
      <div class="card-head">
        <div class="icon-plate plate-sage">
          <Icon name="shield" />
        </div>
        <div class="card-head-text">
          <h2 id="privacy-heading">Privacy &amp; Data Control</h2>
          <p>
            Rolling {retentionDays}-day retention · hashed tokens · zero
            telemetry logs
          </p>
        </div>
      </div>
      <p class="muted small">
        Synced daily summaries are automatically pruned after {retentionDays}{" "}
        {retentionDays === 1 ? "day" : "days"}. You can immediately erase all
        synced metrics and revoke all paired devices below without uninstalling
        the TRMNL plugin.
      </p>
      <details class="confirm-details">
        <summary class="btn btn-danger">
          Delete All Synced Data &amp; Unpair Devices
        </summary>
        <div
          class="confirm-panel"
          role="region"
          aria-label="Confirm data deletion"
        >
          <strong>Are you sure?</strong> This permanently erases all synced
          Health Connect and Screen Time summaries and immediately disconnects
          every paired Android device. Your TRMNL plugin installation stays
          active.
          <form method="post" action="/portal/data/delete" class="actions">
            <button type="submit" class="btn btn-danger-solid btn-sm">
              Yes, Delete Everything
            </button>
          </form>
        </div>
      </details>
    </section>
  );
}
