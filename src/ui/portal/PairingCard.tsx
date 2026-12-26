import { raw } from "hono/html";
import { formatPairingLifetime } from "../../lib/date.js";
import { renderQrSvg } from "../../lib/qr.js";
import { Icon } from "../components/Branding.js";

export interface PairingDetails {
  formattedCode: string;
  pairUri: string;
  ttlSeconds: number;
}

function PairingCode({ pairing }: { pairing: PairingDetails }) {
  return (
    <div class="qr-card">
      <div
        class="qr-svg"
        role="img"
        aria-label={`Pairing QR code for ${pairing.formattedCode}`}
      >
        {/* The QR renderer generates SVG from the same URI used by the Android app link. */}
        {raw(renderQrSvg(pairing.pairUri))}
      </div>
      <div class="qr-details">
        <div class="code-row">
          <div class="code-plate">
            <p id="pairing-code" class="code-display">
              {pairing.formattedCode}
            </p>
          </div>
          <span class="copy-wrap">
            {/* portal-pairing.js reveals this button and reports feedback in its next sibling. */}
            <button
              type="button"
              class="btn btn-outline btn-sm copy-button"
              command="--copy"
              commandfor="pairing-code"
              hidden
            >
              <span class="copy-state copy-state-idle">
                <Icon name="copy" />
                <span>Copy</span>
              </span>
              <span class="copy-state copy-state-done" aria-hidden="true">
                <Icon name="checkCircle" />
                <span>Copied</span>
              </span>
              <span class="copy-state copy-state-failed" aria-hidden="true">
                <Icon name="alertCircle" />
                <span>Failed</span>
              </span>
            </button>
            <span class="copy-tip visually-hidden" role="status"></span>
          </span>
        </div>
        <p class="muted small">
          Scan this QR code in <strong>TRMNL Companion</strong> or enter the
          code manually. Expires in{" "}
          <span class="tnum">{formatPairingLifetime(pairing.ttlSeconds)}</span>{" "}
          and can only be used once.
        </p>
        <p class="small">
          <a href={pairing.pairUri}>Open directly in Android app</a>
        </p>
      </div>
    </div>
  );
}

export function PairingCard({ pairing }: { pairing?: PairingDetails }) {
  return (
    <section class="card" aria-labelledby="pair-heading">
      <div class="card-head">
        <div class="icon-plate plate-rose">
          <Icon name="qr" />
        </div>
        <div class="card-head-text">
          <h2 id="pair-heading">Pair Android Device</h2>
          <p>Single-use pairing code</p>
        </div>
      </div>
      {pairing ? (
        <PairingCode pairing={pairing} />
      ) : (
        <p class="muted small">
          Generate a single-use pairing QR code to securely link your Android
          phone without sharing any TRMNL credentials.
        </p>
      )}
      <form method="post" action="/portal/pair-code" class="actions">
        <button type="submit" class="btn btn-primary">
          {pairing ? "Generate Another Code" : "Generate New Pairing QR Code"}
        </button>
      </form>
    </section>
  );
}
