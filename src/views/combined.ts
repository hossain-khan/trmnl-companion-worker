import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import type { HealthDailyRow } from "../repositories/health.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import { renderEmptyViews } from "./empty.js";
import { renderHealthViews } from "./health.js";
import { clampPct, formatNumber, type TrmnlMarkupBundle } from "./layout.js";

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
type Metric = { icon: IconName; label: string; value: string };
type Goal = Metric & { target: string; progress: number; status: string };

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function shortDate(date: string): string {
  return shortDateFormatter.format(new Date(`${date}T00:00:00Z`));
}

function icon(name: IconName, size = 6): string {
  return `<svg class="w--${size} h--${size} no-shrink" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function layout(content: string, date: string, title = "TRMNL Companion"): string {
  return `<div class="layout layout--col layout--stretch-x layout--center-y gap--medium">${content}</div>
    <div class="title_bar">${icon("pulse", 4)}<span class="title">${title}</span><span class="instance">${date}</span></div>`;
}

function progress(percent: number, size = "small"): string {
  return `<div class="progress-bar progress-bar--${size} w--full" aria-hidden="true">
    <div class="track"><div class="fill" style="width: ${percent}%"></div></div>
  </div>`;
}

function value(text: string, size: string): string {
  return `<span class="value ${size}" data-fit-value="true">${escapeHtml(text)}</span>`;
}

function sourceLabel(label: string, date: string, latestDate: string): string {
  return date === latestDate ? label : `${label} · ${shortDate(date)}`;
}

function goalStatus(remaining: number, minutes = false): string {
  if (remaining <= 0) return "Goal reached";
  return minutes ? `${formatDurationMinutes(remaining)} below goal` : `${formatNumber(remaining)} steps to go`;
}

function budgetStatus(remaining: number): string {
  if (remaining === 0) return "At budget";
  return `${formatDurationMinutes(Math.abs(remaining))} ${remaining > 0 ? "under" : "over"} budget`;
}

function goalCard(goal: Goal, compact: boolean): string {
  const padding = compact ? "p--2 gap--xsmall" : "p--4 portrait:p--2 gap--medium portrait:gap--xsmall";
  const size = compact ? "value--small portrait:value--xsmall" : "value--large portrait:value--base";
  return `<div class="outline flex flex--col flex--center-x ${padding}">
    <div class="flex flex--row flex--center-y gap--xsmall">${icon(goal.icon, compact ? 5 : 7)}<span class="label">${escapeHtml(goal.label)}</span></div>
    ${value(goal.value, size)}
    ${progress(goal.progress, compact ? "xsmall" : "small")}
    <span class="label label--small">${escapeHtml(compact ? goal.status : goal.target)}</span>
    ${compact ? "" : `<span class="label label--small">${escapeHtml(goal.status)}</span>`}
  </div>`;
}

function metricStrip(metrics: Metric[], compact = false): string {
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

function dailyGoals(goals: Goal[], details: Metric[], date: string): TrmnlMarkupBundle {
  const cards = (compact: boolean, columns: string) => `<div class="grid ${columns} gap--small w--full">${goals
    .map((goal) => goalCard(goal, compact)).join("")}</div>`;
  const cols = `grid--cols-${Math.max(1, goals.length)}`;
  const detail = metricStrip(details);
  const full = goals.length === 0
    ? detail
    : `<span class="title title--xlarge">Daily goals</span>${cards(false, `${cols} portrait:grid--cols-1`)}${detail}`;
  const quadrant = goals.length === 0
    ? metricStrip(details.slice(0, 2), true)
    : `<div class="grid grid--cols-${Math.min(goals.length, 2)} portrait:grid--cols-1 gap--small w--full">
        ${goals.filter((goal) => goal.icon !== "sleep" || goals.length <= 2).map((goal) => `<div class="flex flex--col gap--xsmall">
          <span class="label">${escapeHtml(goal.label)}</span>
          ${value(goal.value, "value--small")}
        </div>`).join("")}
      </div>`;
  return {
    markup: layout(full, date),
    markup_half_horizontal: layout(goals.length ? cards(true, cols) : detail, date, "Daily Goals"),
    markup_half_vertical: layout(`${goals.length ? cards(true, "grid--cols-1") : ""}${metricStrip(details.slice(0, 2), true)}`, date, "Daily Goals"),
    markup_quadrant: layout(quadrant, date, "Daily Goals"),
  };
}

function categoryPanel(screen: ScreenTimeDailyRow, compact = false): string {
  const categories = parseCategoriesJson(screen.categories_json)
    .filter((entry) => entry && typeof entry.name === "string" && Number.isFinite(entry.minutes) && entry.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, compact ? 2 : 4);
  if (categories.length === 0) {
    return `<div class="outline p--2 flex flex--col gap--xsmall">
      <span class="title title--small">Time by category</span>
      <span class="description">No category data yet</span>
    </div>`;
  }

  const scale = Math.max(60, ...categories.map((category) => category.minutes));
  return `<div class="outline ${compact ? "p--2" : "p--4 portrait:p--2"} flex flex--col gap--xsmall">
    <span class="title title--small">Time by category</span>
    ${categories.map((category) => {
      const name = category.name.toLowerCase();
      const symbol = name === "social" || name === "video" || name === "productivity" ? name : "other";
      return `<div class="flex flex--col gap--xsmall w--full">
        <div class="grid grid--cols-5 gap--xsmall">
          <div class="col--span-4 flex flex--row flex--center-y gap--xsmall">
            ${icon(symbol, 4)}<span class="label label--small" data-clamp="1">${escapeHtml(category.name)}</span>
          </div>
          <span class="label label--small">${formatDurationMinutes(category.minutes)}</span>
        </div>
        ${progress(clampPct(category.minutes, scale), compact ? "xsmall" : "small")}
      </div>`;
    }).join("")}
  </div>`;
}

function screenBreakdown(
  screen: ScreenTimeDailyRow,
  screenGoal: Goal,
  healthMetrics: Metric[],
  date: string,
): TrmnlMarkupBundle {
  const counters = [
    screen.unlocks == null ? null : `${formatNumber(screen.unlocks)} unlocks`,
    screen.notifications_count == null ? null : `${formatNumber(screen.notifications_count)} notifications`,
  ].filter(Boolean).join(" · ");
  const hero = (size: string, compact: boolean) => `<div class="inverse flex flex--col flex--center ${compact ? "p--2 gap--xsmall" : "p--4 gap--medium portrait:gap--small"}">
    <div class="flex flex--row flex--center-y gap--xsmall">${icon("screen", compact ? 5 : 8)}
      <span class="label">${escapeHtml(screenGoal.label)}</span>
    </div>
    ${value(screenGoal.value, size)}
    <span class="label label--small">${escapeHtml(screenGoal.status)}</span>
    ${!compact && counters ? `<span class="label label--small">${escapeHtml(counters)}</span>` : ""}
  </div>`;

  return {
    markup: layout(`<span class="title title--xlarge">Screen time breakdown</span>
      <div class="grid grid--cols-2 portrait:grid--cols-1 gap--small w--full">
        ${hero("value--xxlarge portrait:value--large", false)}
        ${categoryPanel(screen)}
      </div>${metricStrip(healthMetrics)}`, date),
    markup_half_horizontal: layout(`<div class="grid grid--cols-2 gap--small w--full">
      ${hero("value--large portrait:value--small", true)}${categoryPanel(screen, true)}
    </div>`, date, "Screen Time"),
    markup_half_vertical: layout(`${hero("value--large portrait:value--base", true)}
      ${categoryPanel(screen, true)}${metricStrip(healthMetrics.slice(0, 2), true)}`, date, "Screen Time"),
    markup_quadrant: layout(hero("value--base", true), date, "Screen Time"),
  };
}

export function renderCombinedViews(
  account: AccountRow,
  healthRows: HealthDailyRow[],
  screenRows: ScreenTimeDailyRow[],
): TrmnlMarkupBundle {
  const health = healthRows.at(-1);
  const screen = screenRows.at(-1);
  const latestDate = [health?.date, screen?.date].filter((date): date is string => !!date).sort().at(-1);
  if (!latestDate) return renderEmptyViews();

  const date = shortDate(latestDate);
  const goals: Goal[] = [];
  const details: Metric[] = [];
  if (health?.steps != null) {
    goals.push({
      icon: "steps", label: sourceLabel("Steps", health.date, latestDate), value: formatNumber(health.steps),
      target: `${formatNumber(account.step_goal)} step goal`, progress: clampPct(health.steps, account.step_goal),
      status: goalStatus(account.step_goal - health.steps),
    });
  }
  if (health?.sleep_total_min != null) {
    goals.push({
      icon: "sleep", label: sourceLabel("Sleep", health.date, latestDate), value: formatDurationMinutes(health.sleep_total_min),
      target: `${formatDurationMinutes(account.sleep_goal_min)} sleep goal`, progress: clampPct(health.sleep_total_min, account.sleep_goal_min),
      status: goalStatus(account.sleep_goal_min - health.sleep_total_min, true),
    });
  }
  if (health?.distance_meters != null) {
    details.push({
      icon: "steps", label: sourceLabel("Distance", health.date, latestDate), value: `${(health.distance_meters / 1000).toFixed(1)} km`,
    });
  }
  const restingHeartRate: Metric[] = health?.hr_resting_bpm == null ? [] : [{
    icon: "pulse", label: sourceLabel("Resting heart rate", health.date, latestDate), value: `${formatNumber(health.hr_resting_bpm)} bpm`,
  }];
  details.push(...restingHeartRate);
  if (screen) {
    const screenGoal: Goal = {
      icon: "screen", label: sourceLabel("Screen time", screen.date, latestDate), value: formatDurationMinutes(screen.total_minutes),
      target: `${formatDurationMinutes(account.screen_goal_min)} screen budget`,
      progress: clampPct(screen.total_minutes, account.screen_goal_min),
      status: budgetStatus(account.screen_goal_min - screen.total_minutes),
    };
    if (account.dashboard_style === "screen_time_breakdown") {
      return screenBreakdown(screen, screenGoal, [...goals, ...restingHeartRate], date);
    }
    goals.push(screenGoal);
    if (screen.unlocks != null) {
      details.push({
        icon: "screen",
        label: sourceLabel("Unlocks", screen.date, latestDate),
        value: formatNumber(screen.unlocks),
      });
    }
  }
  if (health && goals.length === 0 && details.length === 0) return renderHealthViews(account, healthRows);
  return dailyGoals(goals, details.slice(0, 3), date);
}
