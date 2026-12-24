import { renderTitleBar, type TrmnlMarkupBundle } from "./layout.js";

/**
 * Friendly onboarding screen shown before an Android device has been paired or synced.
 */
export function renderEmptyViews(): TrmnlMarkupBundle {
  const full = `<div class="layout layout--col gap--medium">
    <div class="flex flex--col flex--center-x flex--center-y gap--small" style="padding: 24px 16px; text-align: center;">
      <div class="title title--large">Pair your Android phone</div>
      <div class="description" style="max-width: 520px;">
        Open this plugin's settings in your TRMNL dashboard to generate a single-use pairing QR code, then scan it in <strong>TRMNL Companion</strong>.
      </div>
      <div class="label label--outline">Health Connect · Screen Time · Private 30-day rolling sync</div>
    </div>
  </div>
  ${renderTitleBar("TRMNL Companion", "Waiting for device")}`;

  const halfHorizontal = `<div class="layout layout--row flex--center-y flex--between" style="padding: 12px 16px;">
    <div class="flex flex--col gap--xsmall">
      <div class="title">Pair your Android phone</div>
      <div class="description">Open plugin settings in TRMNL and scan the QR code in TRMNL Companion.</div>
    </div>
    <div class="label label--outline">Not paired</div>
  </div>
  ${renderTitleBar("TRMNL Companion", "Setup")}`;

  const halfVertical = `<div class="layout layout--col flex--center-x flex--center-y gap--small" style="padding: 16px; text-align: center;">
    <div class="title">Pair Android Phone</div>
    <div class="description">Open plugin settings in TRMNL to generate a pairing QR code.</div>
    <div class="label label--outline">TRMNL Companion</div>
  </div>
  ${renderTitleBar("TRMNL Companion", "Setup")}`;

  const quadrant = `<div class="layout layout--col flex--center-x flex--center-y gap--xsmall" style="padding: 10px; text-align: center;">
    <div class="title title--small">Pair Phone</div>
    <div class="label">Open TRMNL settings → QR</div>
  </div>
  ${renderTitleBar("Companion", "Setup")}`;

  return {
    markup: full,
    markup_half_horizontal: halfHorizontal,
    markup_half_vertical: halfVertical,
    markup_quadrant: quadrant,
  };
}
