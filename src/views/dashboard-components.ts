import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { ScreenTimeCategory } from "../schemas/screen-time.js";
import { clampPct, formatNumber, renderProgressBar, shortDayLabel } from "./layout.js";

const ICONS = {
  steps: '<ellipse cx="7.8" cy="8.1" rx="3" ry="4.5" transform="rotate(-18 7.8 8.1)"/><path d="m6.7 14.5 2.9-.7.5 2a1.5 1.5 0 0 1-2.9.7Z"/><ellipse cx="17.6" cy="12.8" rx="3" ry="4.3" transform="rotate(20 17.6 12.8)"/><path d="m15 19.1 2.9.8-.5 1.8a1.5 1.5 0 0 1-2.9-.8Z"/>',
  sleep: '<path d="M14 2.7a9 9 0 1 0 7.3 13.9A8.4 8.4 0 0 1 14 2.7Z"/><path d="M18 3v6m-3-3h6"/>',
  screen: '<rect x="6" y="2.2" width="12" height="19.6" rx="2.5"/><path d="M10 5.5h4m-3 13h2"/>',
  pulse: '<path d="M20.8 5.7c-2.2-2.3-5.7-1.7-8.8 1.7-3.1-3.4-6.6-4-8.8-1.7C.4 8.6 3 13.4 12 20c9-6.6 11.6-11.4 8.8-14.3Z"/><path d="M3 11h4l1.5-2 2.5 5 2.5-4 1.5 1h6"/>',
  social: '<path d="M4 4h16v12H10l-5 4v-4H4z"/><path d="M8 9h8m-8 3h5"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  productivity: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M9 6V3h6v3M4 12h16m-8-1v3"/>',
  other: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
} as const;

type IconName = keyof typeof ICONS;
export type Metric = { icon: IconName; label: string; value: string };
export type Goal = Metric & { target: string; progress: number; status: string };

export function icon(name: IconName, size = 6): string {
  return `<svg class="w--${size} h--${size} no-shrink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

export function layout(content: string, date: string, title = "TRMNL Companion"): string {
  return `<div class="layout layout--col layout--stretch-x layout--center-y gap--medium">${content}</div>
    <div class="title_bar">${icon("pulse", 4)}<span class="title">${title}</span><span class="instance">${date}</span></div>`;
}

export function value(text: string, size: string): string {
  return `<span class="value ${size}" data-fit-value="true">${escapeHtml(text)}</span>`;
}

export function goalStatus(remaining: number, minutes = false): string {
  if (remaining <= 0) return "Goal reached";
  return minutes ? `${formatDurationMinutes(remaining)} below goal` : `${formatNumber(remaining)} steps to go`;
}

export function budgetStatus(remaining: number): string {
  if (remaining === 0) return "At budget";
  return `${formatDurationMinutes(Math.abs(remaining))} ${remaining > 0 ? "under" : "over"} budget`;
}

export function goalCard(goal: Goal, compact: boolean): string {
  const padding = compact ? "p--2 gap--xsmall" : "p--4 portrait:p--2 gap--medium portrait:gap--xsmall";
  const size = compact ? "value--small portrait:value--xsmall" : "value--large portrait:value--base";
  return `<div class="outline flex flex--col flex--center-x ${padding}">
    <div class="flex flex--row flex--center-y gap--xsmall">${icon(goal.icon, compact ? 5 : 7)}<span class="label">${escapeHtml(goal.label)}</span></div>
    ${value(goal.value, size)}
    ${renderProgressBar(goal.progress, compact ? "xsmall" : "small")}
    <span class="label label--small">${escapeHtml(compact ? goal.status : goal.target)}</span>
    ${compact ? "" : `<span class="label label--small">${escapeHtml(goal.status)}</span>`}
  </div>`;
}

export function metricStrip(metrics: Metric[], compact = false): string {
  if (metrics.length === 0) return "";
  const cols = compact ? "grid--cols-1" : `grid--cols-${metrics.length} portrait:grid--cols-1`;
  return `<div class="grid ${cols} gap--small w--full">
    ${metrics.map((metric) => `<div class="flex flex--row flex--center-y gap--xsmall">
      ${icon(metric.icon, compact ? 4 : 6)}
      <span class="label">${escapeHtml(metric.value)}</span>
      <span class="description">${escapeHtml(metric.label)}</span>
    </div>`).join("")}
  </div>`;
}

export function categoryPanel(categories: ScreenTimeCategory[], compact: boolean): string {
  const scale = Math.max(60, categories[0]!.minutes);
  return `<div class="outline ${compact ? "p--2" : "p--4 portrait:p--2"} flex flex--col gap--xsmall">
    <span class="title title--small">Time by category</span>
    ${categories.slice(0, compact ? 2 : 4).map((category) => {
      const name = category.name.toLowerCase();
      const symbol = name === "social" || name === "video" || name === "productivity" ? name : "other";
      const duration = compact ? `${formatNumber(category.minutes)}m` : formatDurationMinutes(category.minutes);
      return `<div class="flex flex--col gap--xsmall w--full">
        <div class="grid grid--cols-3 gap--xsmall">
          <div class="col--span-2 flex flex--row flex--center-y gap--xsmall">
            ${icon(symbol, 4)}<span class="label label--small" data-clamp="1">${escapeHtml(category.name)}</span>
          </div>
          <span class="label label--small text--right">${duration}</span>
        </div>
        ${renderProgressBar(clampPct(category.minutes, scale), compact ? "xsmall" : "small")}
      </div>`;
    }).join("")}
  </div>`;
}

export function detailBars(title: string, rows: { label: string; value: string; percent: number }[]): string {
  return `<div class="outline p--2 flex flex--col gap--xsmall w--full">
    <span class="title title--small">${escapeHtml(title)}</span>
    ${rows.map(({ label, value, percent }) => `<div class="grid grid--cols-3 gap--xsmall flex--center-y">
      <span class="label label--small">${escapeHtml(label)}</span>
      ${renderProgressBar(percent, "xsmall")}
      <span class="label label--small text--right">${escapeHtml(value)}</span>
    </div>`).join("")}
  </div>`;
}

export function weeklyTrend(
  title: string,
  rows: { date: string; amount: number | null }[],
  format: (amount: number) => string,
): string {
  const days = rows.slice(-7).filter((row): row is { date: string; amount: number } => row.amount != null);
  if (days.length < 2) return "";
  const scale = Math.max(1, ...days.map((day) => day.amount));
  return `<div class="outline p--2 flex flex--col gap--xsmall w--full">
    <span class="title title--small">${escapeHtml(title)}</span>
    <div class="flex flex--row gap--small w--full">
      ${days.map((day) => `<div class="grow min-w--0 flex flex--col gap--xsmall">
        <span class="label label--small">${shortDayLabel(day.date)}</span>
        ${renderProgressBar(clampPct(day.amount, scale), "xsmall")}
        <span class="label label--small landscape:visible portrait:hidden">${escapeHtml(format(day.amount))}</span>
      </div>`).join("")}
    </div>
  </div>`;
}
