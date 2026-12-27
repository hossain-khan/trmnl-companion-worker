import type { PropsWithChildren } from "hono/jsx";
import { formatPairingLifetime } from "../../lib/date.js";
import { Icon } from "../components/Branding.js";
import { SiteLayout } from "../layouts/SiteLayout.js";
import {
  AppWalkthrough,
  AppWalkthroughPreviews,
  SetupSteps,
} from "./AppWalkthrough.js";
import { DashboardCards, DashboardPreviews } from "./DashboardGallery.js";
import { DEMO_URL, REPO } from "./links.js";

function SectionHeading({
  plate,
  icon,
  title,
  children,
}: PropsWithChildren<{
  plate: "sand" | "lavender" | "rose" | "sage";
  icon: Parameters<typeof Icon>[0]["name"];
  title: string;
}>) {
  return (
    <div class="card-head">
      <div class={`icon-plate plate-${plate}`}>
        <Icon name={icon} />
      </div>
      <div class="card-head-text">
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
    </div>
  );
}

export function DocsPage({
  origin,
  signedIn,
  retentionDays,
  codeSeconds,
}: {
  origin: string;
  signedIn: boolean;
  retentionDays: number;
  codeSeconds: number;
}) {
  const pairingLifetime = formatPairingLifetime(codeSeconds);
  return (
    <SiteLayout
      origin={origin}
      path="/docs"
      title="TRMNL Companion - Setup and privacy guide"
      description="Pair your Android phone, configure dashboards and understand privacy, retention and self-hosting."
      signedIn={signedIn}
    >
      <section class="docs-intro">
        <p class="eyebrow">Setup and privacy guide</p>
        <h1>Connect your phone and display.</h1>
        <p>
          Pair once, choose what to share and check your daily summaries on
          e-paper.
        </p>
        <nav class="docs-nav" aria-label="On this page">
          <a href="#connect">Getting started</a>
          <a href="#privacy">Privacy and data</a>
          <a href="#faq">FAQ</a>
          <a href="#support">Support</a>
        </nav>
      </section>
      <section class="card" id="connect">
        <SectionHeading plate="sand" icon="qr" title="Get started">
          Three minutes to pair, then Android sync runs in the background.
        </SectionHeading>
        <SetupSteps origin={origin} />
      </section>
      <section class="card" id="app-flow">
        <SectionHeading plate="lavender" icon="phone" title="Android setup">
          Choose permissions and review sharing in the app, or{" "}
          <a href={DEMO_URL}>try the interactive 3D walkthrough</a>.
        </SectionHeading>
        <AppWalkthrough />
      </section>
      <section class="card" id="dashboard-settings">
        <SectionHeading plate="rose" icon="sliders" title="Choose a dashboard">
          Choose Health Only, Screen Time Only, or either Combined Wellness
          style. Set daily step, sleep, and screen time goals in Settings. Saved
          preferences apply on the next TRMNL refresh.
        </SectionHeading>
        <div class="dashboard-grid compact">
          <DashboardCards />
        </div>
      </section>
      <section class="card" id="privacy">
        <SectionHeading plate="sage" icon="shield" title="Privacy and data">
          Understand what leaves your phone and what the service retains.
        </SectionHeading>
        <dl class="data-list">
          <div>
            <dt>Data sent</dt>
            <dd>
              Daily summaries selected in Android, including health categories
              and aggregated screen time. No raw app titles are needed by the
              Worker.
            </dd>
          </div>
          <div>
            <dt>Stored summaries</dt>
            <dd>
              This server prunes synced metrics after {retentionDays}{" "}
              {retentionDays === 1 ? "day" : "days"}. Dashboard settings and the
              account installation remain until changed or uninstalled.
            </dd>
          </div>
          <div>
            <dt>Pairing</dt>
            <dd>
              Codes are single-use and expire after {pairingLifetime}. Device
              tokens are stored as SHA-256 digests.
            </dd>
          </div>
          <div>
            <dt>Stop sharing</dt>
            <dd>
              Disabling a category stops future uploads. Previously synced
              values may remain until automatic cleanup or data deletion.
            </dd>
          </div>
          <div>
            <dt>Delete data</dt>
            <dd>
              The portal can erase summaries and revoke all paired devices while
              keeping the plugin installed. Uninstalling deletes the account.
            </dd>
          </div>
        </dl>
        <p>
          Read the <a href="/privacy">privacy policy</a> or see{" "}
          <a href="/privacy#delete-data">how to delete synced data</a>.
        </p>
      </section>
      <section class="card" id="faq">
        <SectionHeading plate="sand" icon="helpCircle" title="Frequently asked">
          Quick answers on pairing, syncing, and self-hosting.
        </SectionHeading>
        <details>
          <summary>Pairing code invalid or expired?</summary>
          <p>
            Generate a fresh code from plugin Settings. Codes expire after{" "}
            {pairingLifetime} and can be used once.
          </p>
        </details>
        <details>
          <summary>Why is the dashboard empty?</summary>
          <p>
            Check pairing, Android permissions, selected sharing categories and
            whether a sync succeeded.
          </p>
        </details>
        <details>
          <summary>Why is an update delayed?</summary>
          <p>
            Android background scheduling and the TRMNL display refresh are
            separate. Check network access, WorkManager status and the last
            successful sync.
          </p>
        </details>
        <details>
          <summary>Can I connect more than one phone?</summary>
          <p>
            You can pair multiple phones, but their summaries are not merged.
            Use one active phone for syncing and revoke old devices in Settings.
          </p>
        </details>
        <details>
          <summary>Can I use a self-hosted server?</summary>
          <p>
            Yes, when the Android build supports custom server origins. Review
            and approve the exact HTTPS origin before pairing.
          </p>
        </details>
      </section>
      <section class="card" id="support">
        <SectionHeading
          plate="lavender"
          icon="messageCircle"
          title="Community and support"
        >
          Report product issues publicly. Send security concerns privately.
        </SectionHeading>
        <div class="source-actions">
          <a href={`${REPO}/issues`}>Report an issue</a>
          <a href={`${REPO}/issues/new/choose`}>Suggest a feature</a>
          <a href={`${REPO}/security/policy`}>Security policy</a>
          <a href={`${REPO}/releases`}>Release history</a>
        </div>
      </section>
      <DashboardPreviews />
      <AppWalkthroughPreviews />
    </SiteLayout>
  );
}
