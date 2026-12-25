import { escapeHtml } from "../lib/http.js";

export interface TrmnlMarkupBundle {
  markup: string;
  markup_half_horizontal: string;
  markup_half_vertical: string;
  markup_quadrant: string;
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "-";
  return Math.round(n).toLocaleString("en-US");
}

export function rawPct(value: number, goal: number): number {
  if (goal <= 0 || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.round((value / goal) * 100));
}

export function clampPct(value: number, goal: number): number {
  return Math.min(100, rawPct(value, goal));
}

export function renderProgressBar(percent: number, size: "small" | "xsmall" = "small"): string {
  return `<div class="progress-bar progress-bar--${size} w--full" aria-hidden="true">
    <div class="track"><div class="fill" style="width: ${percent}%"></div></div>
  </div>`;
}

export function renderTitleBar(title: string, instance?: string): string {
  return `<div class="title_bar">
    <span class="title">${escapeHtml(title)}</span>
    ${instance ? `<span class="instance">${escapeHtml(instance)}</span>` : ""}
  </div>`;
}

export function shortDayLabel(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  return days[dt.getUTCDay()] ?? isoDate.slice(8);
}

/**
 * Formats an ISO-8601 timestamp (e.g. "2026-12-23T07:12:00-05:00") as "HH:MM"
 * while preserving the timestamp's local wall-clock time without timezone drift.
 */
export function formatShortTime(isoTimestamp: string | null | undefined): string | null {
  if (!isoTimestamp) return null;
  const match = /T(\d{2}:\d{2})/.exec(isoTimestamp);
  return match?.[1] ?? null;
}
