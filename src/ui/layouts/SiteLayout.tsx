import type { PropsWithChildren } from "hono/jsx";
import { raw } from "hono/html";
import pkg from "../../../package.json";
import { webStylesheetPaths } from "../../lib/web-styles.js";
import { Icon, WorksWithTrmnlBadge } from "../components/Branding.js";
import { DEMO_URL, HOSTING, REPO } from "../site/links.js";

function SiteHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header class="site-header">
      <a class="site-brand" href="/" aria-label="TRMNL Companion home">
        <Icon name="display" />
        <span>
          <strong>TRMNL Companion</strong>
          <small>Android wellbeing on e-paper</small>
        </span>
      </a>
      <nav class="top-nav" aria-label="Main">
        <a href={DEMO_URL}>Live demo</a>
        <a href="/docs">Setup guide</a>
        <a href={REPO}>GitHub</a>
        <a
          class="btn btn-outline btn-sm"
          href={signedIn ? "/portal" : "https://trmnl.com"}
        >
          {signedIn ? "Settings" : "Open TRMNL"}
        </a>
      </nav>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer class="site-footer">
      <div class="footer-grid">
        <div class="footer-brand">
          <strong>TRMNL Companion</strong>
          <p>
            Private wellbeing sync for <span class="nowrap">e-paper</span>{" "}
            displays.
          </p>
        </div>
        <div>
          <strong>Product</strong>
          <a href={DEMO_URL}>Interactive demo</a>
          <a href="/docs">Setup and privacy</a>
          <a href="/docs#faq">FAQ</a>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms of service</a>
        </div>
        <div>
          <strong>Developers</strong>
          <a href={REPO}>Source code</a>
          <a href={HOSTING}>Self-hosting</a>
          <a href={`${REPO}/releases`}>Releases</a>
        </div>
        <div>
          <strong>Support</strong>
          <a href={`${REPO}/issues`}>Report an issue</a>
          <a href={`${REPO}/security/policy`}>Security policy</a>
          <a href="/healthz">Service status</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span class="footer-meta">
          Copyright 2026 Hossain Khan · Apache 2.0 · v{pkg.version}
        </span>
        <WorksWithTrmnlBadge />
      </div>
    </footer>
  );
}

type SiteLayoutProps = PropsWithChildren<{
  origin: string;
  path: "/" | "/docs" | "/privacy" | "/terms";
  title: string;
  description: string;
  signedIn: boolean;
}>;

export function SiteLayout({
  origin,
  path,
  title,
  description,
  signedIn,
  children,
}: SiteLayoutProps) {
  const url = origin + path;
  const image = origin + "/assets/og-dashboard-white-frame.jpg";

  return (
    <>
      {raw("<!doctype html>")}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width,initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <title>{title}</title>
          <meta name="description" content={description} />
          <link rel="canonical" href={url} />
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="TRMNL Companion" />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={url} />
          <meta property="og:image" content={image} />
          <meta property="og:image:width" content="1774" />
          <meta property="og:image:height" content="887" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:image" content={image} />
          {webStylesheetPaths("site").map((href) => (
            <link rel="stylesheet" href={href} />
          ))}
        </head>
        <body>
          <div class="page page-wide">
            <SiteHeader signedIn={signedIn} />
            <main>{children}</main>
            <SiteFooter />
          </div>
        </body>
      </html>
    </>
  );
}
