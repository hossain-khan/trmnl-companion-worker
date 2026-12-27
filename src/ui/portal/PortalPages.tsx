import type { AccountRow } from "../../repositories/accounts.js";
import type { PublicDeviceSummary } from "../../repositories/devices.js";
import { Icon } from "../components/Branding.js";
import { PortalLayout } from "../layouts/PortalLayout.js";
import { PairedDevices } from "./PairedDevices.js";
import { PairingCard, type PairingDetails } from "./PairingCard.js";
import { Preferences } from "./Preferences.js";
import { PrivacyControls } from "./PrivacyControls.js";

interface PortalRenderModel {
  account: AccountRow;
  devices: PublicDeviceSummary[];
  retentionDays: number;
  nowMs?: number;
  notice?: string;
  error?: string;
  trmnlReturnUrl?: string;
}

export function renderPortalPage({
  account,
  devices,
  retentionDays,
  nowMs = Date.now(),
  notice,
  error,
  trmnlReturnUrl,
}: PortalRenderModel): string {
  return (
    <PortalLayout
      title="TRMNL Companion - Settings &amp; Pairing"
      subtitle="Android Wellbeing &amp; Display Settings"
      script="portal-preferences"
      headerAction={
        trmnlReturnUrl ? (
          <a class="btn btn-outline btn-sm" href={trmnlReturnUrl}>
            Return to TRMNL <Icon name="arrowRight" />
          </a>
        ) : null
      }
    >
      {notice ? (
        <div class="banner banner-ok" role="status">
          <Icon name="checkCircle" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div class="banner banner-err" role="alert">
          <Icon name="alertCircle" />
          <span>{error}</span>
        </div>
      ) : null}
      <PairingCard />
      <Preferences account={account} />
      <PairedDevices
        devices={devices}
        nowMs={nowMs}
        timeZone={account.timezone}
      />
      <PrivacyControls retentionDays={retentionDays} />
    </PortalLayout>
  ).toString();
}

export function renderPairingPage(pairing: PairingDetails): string {
  return (
    <PortalLayout
      title="TRMNL Companion - Pair Android Device"
      subtitle="Android Device Pairing"
      script="portal-pairing"
      headerAction={
        <a class="btn btn-outline btn-sm" href="/portal">
          <Icon name="arrowLeft" /> Back to Settings
        </a>
      }
    >
      <PairingCard pairing={pairing} />
    </PortalLayout>
  ).toString();
}

export function renderPortalStatusPage({
  title,
  message,
  primaryHref,
  primaryLabel,
}: {
  title: string;
  message: string;
  primaryHref: string;
  primaryLabel: string;
}): string {
  return (
    <PortalLayout
      title={`${title} - TRMNL Companion`}
      subtitle="Android Wellbeing &amp; Display Settings"
      headerAction={
        <a class="btn btn-outline btn-sm" href="/">
          Home
        </a>
      }
      footerLabel="Setup &amp; Privacy Guide"
    >
      <div class="banner banner-err" role="alert">
        <Icon name="alertCircle" />
        <div>
          <strong>{title}</strong>
          <br />
          {message}
        </div>
      </div>
      <div class="actions">
        <a class="btn btn-primary" href={primaryHref}>
          {primaryLabel} <Icon name="arrowRight" />
        </a>
        <a class="btn btn-outline" href="/docs">
          Setup &amp; Privacy Guide
        </a>
      </div>
    </PortalLayout>
  ).toString();
}
