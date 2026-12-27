import { SiteLayout } from "../layouts/SiteLayout.js";

export function PrivacyPage({
  origin,
  signedIn,
  retentionDays,
}: {
  origin: string;
  signedIn: boolean;
  retentionDays: number;
}) {
  return (
    <SiteLayout
      origin={origin}
      path="/privacy"
      title="TRMNL Companion Privacy Policy"
      description="How TRMNL Companion handles Health Connect and screen time data, and how to delete synced summaries."
      signedIn={signedIn}
    >
      <section class="docs-intro">
        <h1>TRMNL Companion Privacy Policy</h1>
        <p>
          This policy covers the TRMNL Companion Android app and the Companion
          gateway hosted by Hossain Khan.
        </p>
        <nav class="docs-nav" aria-label="On this page">
          <a href="#data">Data we handle</a>
          <a href="#sharing">Where data goes</a>
          <a href="#retention">Security and retention</a>
          <a href="#delete-data">Delete data</a>
          <a href="#contact">Contact</a>
        </nav>
      </section>

      <section class="card" id="data" aria-labelledby="data-heading">
        <h2 id="data-heading">Data we handle</h2>
        <dl class="data-list">
          <div>
            <dt>Health Connect</dt>
            <dd>
              The app reads the health categories you allow, such as steps,
              sleep and sleep stages, heart rate, heart rate variability, active
              calories, and exercise. Optional background access lets the app
              read and sync summaries while it is closed. The app uses
              read-only access and summarizes records on your phone. Raw
              Health Connect records stay on your phone.
            </dd>
          </div>
          <div>
            <dt>Android Usage Access</dt>
            <dd>
              If enabled, the app summarizes screen time, unlocks, notification
              counts, time by app category, daily usage trends, and first
              unlock or last active times. Raw usage events, individual app
              names, notification text, and window contents are kept off the
              gateway.
            </dd>
          </div>
          <div>
            <dt>Plugin and device information</dt>
            <dd>
              The gateway stores a TRMNL user identifier, plugin settings
              identifier, account timezone, and display preferences to
              associate your installation with your dashboard. It also stores
              the paired phone's device name, device identifier, and sync
              status so you can manage paired devices.
            </dd>
          </div>
        </dl>
      </section>

      <section class="card" id="sharing" aria-labelledby="sharing-heading">
        <h2 id="sharing-heading">Where data goes</h2>
        <p>
          When you pair a phone and enable a sync source, the app sends daily
          summaries over HTTPS to your paired gateway. We use those summaries
          to provide the dashboard you configured. The gateway returns
          dashboard markup containing selected summary values to TRMNL when it
          requests a display refresh.
        </p>
        <p>
          The official gateway runs on Cloudflare Workers and stores data in
          Cloudflare D1. If you choose a custom gateway, its operator receives
          your summaries and controls that gateway's storage, retention, and
          deletion practices. We do not use these summaries for advertising or
          third-party analytics, or sell them.
        </p>
      </section>

      <section class="card" id="retention" aria-labelledby="retention-heading">
        <h2 id="retention-heading">Security and retention</h2>
        <p>
          The app stores your revocable device token on the phone in encrypted
          storage. The gateway stores hashes of pairing codes and Android
          device tokens, and encrypts TRMNL access tokens. The settings portal
          requires a signed session from TRMNL. The gateway also keeps temporary
          rate-limit records, including hashed network identifiers on pairing
          and install requests, to protect the service from abuse.
        </p>
        <p>
          The hosted gateway prunes synced daily summaries on a rolling
          schedule. This gateway is configured to retain summaries for{" "}
          {retentionDays} {retentionDays === 1 ? "day" : "days"}. Device
          records remain until revocation, data deletion, or plugin uninstall.
          The installation record and display settings remain until you uninstall
          the plugin.
        </p>
      </section>

      <section class="card" id="delete-data" aria-labelledby="delete-heading">
        <h2 id="delete-heading">Stop syncing or delete data</h2>
        <dl class="data-list">
          <div>
            <dt>Stop future uploads</dt>
            <dd>
              Turn off a sync source on the Android dashboard or choose{" "}
              <strong>Disconnect This Device</strong> under Manage. This leaves
              summaries already stored on the gateway in place. To invalidate a
              phone's sync token, revoke the device in the plugin settings.
            </dd>
          </div>
          <div>
            <dt>Delete synced summaries</dt>
            <dd>
              Open the TRMNL Companion plugin settings from your{" "}
              <a href="https://trmnl.com/">TRMNL dashboard</a>. Under{" "}
              <strong>Privacy &amp; Data Control</strong>, select{" "}
              <strong>Delete All Synced Data &amp; Unpair Devices</strong> and
              confirm. The gateway deletes synced summaries and pairing codes,
              revokes all paired devices, and keeps the plugin installed.
            </dd>
          </div>
          <div>
            <dt>Remove the plugin installation</dt>
            <dd>
              Uninstall TRMNL Companion from TRMNL to remove the gateway's
              installation record and associated data. These controls affect
              the gateway. You can manage your original health records in
              Health Connect and your TRMNL account through TRMNL.
            </dd>
          </div>
        </dl>
        <p>
          If you cannot access the plugin settings,{" "}
          <a href="#contact">contact us for deletion help</a>. For a custom
          gateway, contact its operator.
        </p>
      </section>

      <section class="card" id="contact" aria-labelledby="contact-heading">
        <h2 id="contact-heading">Privacy contact</h2>
        <p>
          For privacy questions or help deleting your data on the hosted
          service, email Hossain Khan at{" "}
          <a href="mailto:security@hossain.dev">security@hossain.dev</a>.
          Please leave out health records, pairing codes, and credentials.
        </p>
      </section>
    </SiteLayout>
  );
}
