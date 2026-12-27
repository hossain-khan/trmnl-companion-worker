import { SiteLayout } from "../layouts/SiteLayout.js";
import { HOSTING, REPO } from "./links.js";

export function TermsPage({
  origin,
  signedIn,
}: {
  origin: string;
  signedIn: boolean;
}) {
  return (
    <SiteLayout
      origin={origin}
      path="/terms"
      title="TRMNL Companion Terms of Service"
      description="Terms for using the TRMNL Companion Android app and hosted gateway."
      signedIn={signedIn}
    >
      <section class="docs-intro">
        <h1>TRMNL Companion Terms of Service</h1>
        <p>
          These terms cover the TRMNL Companion Android app and the Companion
          gateway operated by Hossain Khan. They describe how to use the
          service, what it depends on, and how to stop using it.
        </p>
        <nav class="docs-nav" aria-label="On this page">
          <a href="#using-companion">Using Companion</a>
          <a href="#wellbeing">Wellbeing summaries</a>
          <a href="#privacy-and-deletion">Privacy and deletion</a>
          <a href="#license">Open-source license</a>
          <a href="#availability">Availability and changes</a>
          <a href="#support">Support</a>
        </nav>
      </section>

      <section class="card" id="using-companion" aria-labelledby="using-heading">
        <h2 id="using-heading">Using Companion</h2>
        <p>
          Companion lets you send selected health and screen time summaries
          from Android to a gateway for display through the TRMNL plugin. Sync
          needs an internet connection and a paired installation. Android
          permissions determine which sources the app can read.
        </p>
        <p>
          Pair only with installations you own or have permission to use.
          Keep pairing codes and device credentials private. Revoke devices you
          no longer use in the plugin settings. Do not access other users'
          data, interfere with the service, or bypass its access controls.
        </p>
        <p>
          TRMNL provides the account, plugin platform, and display services
          under its <a href="https://trmnl.com/terms">own terms</a>. If you use
          a self-hosted gateway, its operator manages that instance. See the{" "}
          <a href={HOSTING}>self-hosting guide</a> for how it is configured.
        </p>
      </section>

      <section class="card" id="wellbeing" aria-labelledby="wellbeing-heading">
        <h2 id="wellbeing-heading">Wellbeing summaries</h2>
        <p>
          The dashboard is for personal information and general wellbeing.
          It is not a medical device or a substitute for medical advice,
          diagnosis, or treatment. Summaries can be incomplete or delayed
          depending on the source data, permissions, sync, and display
          refresh. Do not rely on the dashboard for emergencies or medical
          decisions.
        </p>
      </section>

      <section class="card" id="privacy-and-deletion" aria-labelledby="data-heading">
        <h2 id="data-heading">Privacy and deletion</h2>
        <p>
          The <a href="/privacy">Privacy Policy</a> explains what the app
          reads, what the gateway receives, and how summaries reach your
          display. You can stop future uploads from the app. To remove
          summaries already sent, follow the{" "}
          <a href="/privacy#delete-data">data deletion instructions</a>.
        </p>
      </section>

      <section class="card" id="license" aria-labelledby="license-heading">
        <h2 id="license-heading">Open-source license</h2>
        <p>
          The{" "}
          <a href="https://github.com/hossain-khan/trmnl-android-companion/blob/main/LICENSE">
            Android app
          </a>{" "}
          and <a href={`${REPO}/blob/main/LICENSE`}>gateway source</a> are
          available under the Apache License 2.0. That license governs use,
          modification, and redistribution of the source. These terms
          describe use of the Companion service.
        </p>
      </section>

      <section class="card" id="availability" aria-labelledby="availability-heading">
        <h2 id="availability-heading">Availability and changes</h2>
        <p>
          The app and hosted gateway are provided as available. Connectivity,
          Android compatibility, and the TRMNL platform can affect whether
          features work. Features and support may change, and updates may be
          needed to continue using the service.
        </p>
        <p>
          We post revisions to these terms on this page. You can stop using
          the service by disconnecting your phone and removing the plugin.
          Applicable consumer rights continue to apply.
        </p>
      </section>

      <section class="card" id="support" aria-labelledby="support-heading">
        <h2 id="support-heading">Support</h2>
        <p>
          For questions about Companion, see the{" "}
          <a href="/docs#support">support section of the setup guide</a>.
          For privacy or deletion inquiries, use the{" "}
          <a href="/privacy#contact">privacy contact</a>.
        </p>
      </section>
    </SiteLayout>
  );
}
