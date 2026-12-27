import pkg from "../../../package.json";
import { Icon } from "../components/Branding.js";
import { SiteLayout } from "../layouts/SiteLayout.js";
import { DashboardCards, DashboardPreviews } from "./DashboardGallery.js";
import { ANDROID_RELEASES, DEMO_URL, HOSTING, REPO } from "./links.js";

export function HomePage({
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
      path="/"
      title="TRMNL Companion - Daily wellbeing on e-paper"
      description="Bring opt-in Health Connect and aggregated screen time summaries to your TRMNL display. Open-source Worker, Apache 2.0, self-hostable."
      signedIn={signedIn}
    >
      <section class="hero" aria-labelledby="hero-heading">
        <div class="hero-badge">
          <Icon name="android" />
          <span>Android App - Coming Soon on Google Play</span>
        </div>
        <h1 id="hero-heading">Your daily wellbeing, calmly on e-paper.</h1>
        <p class="hero-lead">
          Sync opt-in <strong>Health Connect</strong> and{" "}
          <strong>Android Screen Time</strong> summaries from your phone to your
          TRMNL display. Zero ads, zero tracking, rolling {retentionDays}-day
          retention.
        </p>
        {/* Both labels toggle this checkbox. site.css uses its checked state to show the banner. */}
        <input
          type="checkbox"
          id="coming-soon-toggle"
          class="visually-hidden"
        />
        <div class="hero-actions">
          <label
            htmlFor="coming-soon-toggle"
            class="btn btn-primary"
            role="button"
          >
            Install on TRMNL <Icon name="arrowRight" />
          </label>
          <a class="btn btn-outline" href={DEMO_URL}>
            Try Interactive Demo <Icon name="arrowRight" />
          </a>
        </div>
        <div class="soon-collapse" role="status" aria-live="polite">
          <div class="soon-inner">
            <div class="soon-banner">
              <div class="confetti-burst" aria-hidden="true">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </div>
              <div class="soon-body">
                <Icon name="sparkles" />
                <span>
                  <strong>Almost here!</strong> The TRMNL Companion plugin isn't
                  publicly available yet and is coming soon. Thanks for checking
                  it out.
                </span>
              </div>
              <label
                htmlFor="coming-soon-toggle"
                class="soon-dismiss"
                role="button"
              >
                Dismiss
              </label>
            </div>
          </div>
        </div>
      </section>
      <div class="banner banner-info banner-split">
        <div class="banner-content">
          <Icon name="phone" />
          <span>
            <strong>Coming soon on TRMNL &amp; Google Play.</strong> Find the
            latest Android app release on GitHub.
          </span>
        </div>
        <div class="download-badges">
          <a class="github-release-badge" href={ANDROID_RELEASES}>
            <img src="/assets/github-logo.svg" alt="" width="24" height="24" />
            <span>
              <small>Get the Android app on</small>
              <strong>GitHub Releases</strong>
            </span>
          </a>
          <div
            class="play-badge-wrap"
            role="img"
            aria-label="Google Play - Coming soon"
          >
            <img
              src="/assets/google-play.svg"
              alt=""
              width="180"
              height="53"
              decoding="async"
            />
            <span class="play-ribbon" aria-hidden="true">
              Soon
            </span>
          </div>
        </div>
      </div>
      <section class="dashboard-section" aria-labelledby="dashboard-heading">
        <div class="section-heading">
          <p class="eyebrow">A clearer daily check-in</p>
          <h2 id="dashboard-heading">Your data, at a glance.</h2>
          <p>
            Sample values below show the dashboard layouts. Your display uses
            your own synced summaries.
          </p>
        </div>
        <div class="dashboard-grid">
          <DashboardCards />
        </div>
      </section>
      <section class="feature-grid" aria-label="Key features">
        <article class="feature-card">
          <h3>Choose what you share</h3>
          <p>
            Opt in to daily health summaries and aggregated screen time
            categories.
          </p>
        </article>
        <article class="feature-card">
          <h3>Keep control</h3>
          <p>
            Pairing codes expire. Revoke devices and delete synced data from
            your portal.
          </p>
        </article>
        <article class="feature-card">
          <h3>Run your own service</h3>
          <p>
            Deploy the open-source Worker with your Cloudflare account and
            database.
          </p>
          <a href={HOSTING}>Read the self-hosting guide</a>
        </article>
      </section>
      <section class="open-source" aria-labelledby="source-heading">
        <div>
          <p class="eyebrow">Transparent by design</p>
          <h2 id="source-heading">Open source. Yours to inspect.</h2>
          <p>
            The Worker is published under Apache 2.0. Review how pairing,
            synchronization and data retention work, or run your own instance.
          </p>
        </div>
        <div class="source-actions">
          <a class="btn btn-primary" href={REPO}>
            Explore the source
          </a>
          <a href={`${REPO}/blob/main/docs/ANDROID_API.md`}>Android API</a>
          <a href={`${REPO}/releases/tag/v${pkg.version}`}>
            Release v{pkg.version}
          </a>
        </div>
      </section>
      <DashboardPreviews />
    </SiteLayout>
  );
}
