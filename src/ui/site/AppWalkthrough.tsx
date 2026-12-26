import { Preview } from "../components/Preview.js";
import { ANDROID_RELEASES } from "./links.js";

const STEPS = [
  ["01-pair-display", "Pair display", "Scan a single-use QR code."],
  ["02-dashboard", "Dashboard", "See status and controls."],
  ["03-health-connect", "Health Connect", "Choose health categories."],
  ["04-screen-time", "Screen Time", "Share aggregated usage."],
  ["05-verify-payload", "Review data", "Check the payload before sync."],
] as const;

export function SetupSteps({ origin }: { origin: string }) {
  return (
    <ol class="steps">
      <li>
        <strong>Pair display.</strong> Install the plugin from your TRMNL
        dashboard if it’s available to your account.
      </li>
      <li>
        <strong>Dashboard.</strong> Open plugin Settings and generate a
        single-use code. Select Back to Settings when you’re done pairing.
      </li>
      <li>
        <strong>Health Connect.</strong> Install the{" "}
        <a href={ANDROID_RELEASES}>Companion Android app</a> and scan the QR
        code to connect to <code>{origin}/</code>.
      </li>
      <li>
        <strong>Screen Time.</strong> Choose the health and screen time
        categories you want to sync.
      </li>
      <li>
        <strong>Review data.</strong> Review permissions and inspect the compact
        JSON payload before syncing.
      </li>
    </ol>
  );
}

function WalkthroughPicture({
  asset,
  alt,
  thumbnail,
}: {
  asset: (typeof STEPS)[number][0];
  alt: string;
  thumbnail?: boolean;
}) {
  return (
    <picture>
      <source
        srcset={`/assets/app-flow/${asset}-dark.webp`}
        media="(prefers-color-scheme: dark)"
      />
      <img
        src={`/assets/app-flow/${asset}-light.webp`}
        alt={alt}
        width="560"
        height="1250"
        loading={thumbnail ? "lazy" : undefined}
        decoding={thumbnail ? "async" : undefined}
      />
    </picture>
  );
}

export function AppWalkthrough() {
  return (
    <div class="flow-grid">
      {STEPS.map(([asset, label, description]) => (
        <figure class="flow-step">
          <a
            class="flow-shot-link"
            href={`#flow-${asset}`}
            aria-label={`Enlarge ${label} screen`}
          >
            <WalkthroughPicture
              asset={asset}
              alt={`${label} screen in the Android app`}
              thumbnail
            />
          </a>
          <figcaption>
            <strong>{label}</strong>
            <span>{description}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function AppWalkthroughPreviews() {
  return (
    <>
      {STEPS.map(([asset, label]) => (
        <Preview
          id={`flow-${asset}`}
          label={`${label} screen preview`}
          closeHref="#app-flow"
        >
          <WalkthroughPicture
            asset={asset}
            alt={`${label} screen in the TRMNL Companion Android app`}
          />
        </Preview>
      ))}
    </>
  );
}
