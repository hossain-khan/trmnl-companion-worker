import { raw } from "hono/html";
import type { Child, PropsWithChildren } from "hono/jsx";
import { webStylesheetPaths } from "../../lib/web-styles.js";
import { Icon, WorksWithTrmnlBadge } from "../components/Branding.js";

export function PortalLayout({
  title,
  subtitle,
  headerAction,
  script,
  footerLabel = "Documentation",
  children,
}: PropsWithChildren<{
  title: string;
  subtitle: string;
  headerAction?: Child;
  script?: "portal-preferences" | "portal-pairing";
  footerLabel?: string;
}>) {
  return (
    <>
      {raw("<!doctype html>")}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <meta name="robots" content="noindex, nofollow" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <title>{title}</title>
          {/* The session status page has no enhancement script and uses the shared styles only. */}
          {webStylesheetPaths(script ? "portal" : undefined).map((href) => (
            <link rel="stylesheet" href={href} />
          ))}
        </head>
        <body>
          <div class="page">
            <header class="site-header">
              <div class="brand">
                <div class="brand-mark">
                  <Icon name="display" />
                </div>
                <div class="brand-text">
                  <h1>TRMNL Companion</h1>
                  <p class="subtitle">{subtitle}</p>
                </div>
              </div>
              {headerAction}
            </header>
            <main>{children}</main>
            <footer class="site-footer">
              <nav class="footer-links" aria-label="Footer">
                <span>TRMNL Companion · Private Wellbeing Sync</span>
                <a href="/docs">{footerLabel}</a>
              </nav>
              <WorksWithTrmnlBadge />
            </footer>
          </div>
          {script ? <script src={`/assets/${script}.js`} defer /> : null}
        </body>
      </html>
    </>
  );
}
