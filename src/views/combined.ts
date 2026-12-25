import { formatDurationMinutes, formatShortDate } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import type { HealthDailyRow } from "../repositories/health.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import { renderEmptyViews } from "./empty.js";
import { renderHealthViews } from "./health.js";
import { clampPct, formatNumber, type TrmnlMarkupBundle } from "./layout.js";

import {
  budgetStatus, categoryPanel, goalCard, goalStatus, icon, layout, metricStrip, value,
  type Goal, type Metric,
} from "./dashboard-components.js";

function sourceLabel(label: string, date: string, latestDate: string): string {
  return date === latestDate ? label : `${label} · ${formatShortDate(date)}`;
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

function screenBreakdown(
  screen: ScreenTimeDailyRow,
  screenGoal: Goal,
  healthMetrics: Metric[],
  date: string,
): TrmnlMarkupBundle {
  const categories = parseCategoriesJson(screen.categories_json)
    .filter((entry) => entry && typeof entry.name === "string" && Number.isFinite(entry.minutes) && entry.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  const categoryStatus = '<span class="description text--center">No category data yet</span>';
  const counters = [
    screen.unlocks == null ? null : `${formatNumber(screen.unlocks)} unlocks`,
    screen.notifications_count == null ? null : `${formatNumber(screen.notifications_count)} notifications`,
  ].filter(Boolean).join(" · ");
  const hero = (size: string, compact: boolean) => `<div class="inverse flex flex--col flex--center w--full ${compact ? "p--2 gap--xsmall" : "p--4 gap--medium portrait:gap--small"}">
    <div class="flex flex--row flex--center-y gap--xsmall">${icon("screen", compact ? 5 : 8)}
      <span class="label">${escapeHtml(screenGoal.label)}</span>
    </div>
    ${value(screenGoal.value, size)}
    <span class="label label--small">${escapeHtml(screenGoal.status)}</span>
    ${!compact && counters ? `<span class="label label--small">${escapeHtml(counters)}</span>` : ""}
  </div>`;
  const heroWithCategories = (size: string, compact: boolean) => categories.length
    ? `<div class="grid grid--cols-2 ${compact ? "" : "portrait:grid--cols-1"} gap--small w--full">
        ${hero(size, compact)}${categoryPanel(categories, compact)}
      </div>`
    : `<div class="flex flex--col gap--small w--full">
        ${hero(size, compact)}${categoryStatus}
      </div>`;

  return {
    markup: layout(`<span class="title title--xlarge">Screen time breakdown</span>
      ${heroWithCategories("value--xxlarge portrait:value--large", false)}${metricStrip(healthMetrics)}`, date),
    markup_half_horizontal: layout(heroWithCategories("value--large portrait:value--small", true), date, "Screen Time"),
    markup_half_vertical: layout(`${hero("value--large portrait:value--base", true)}
      ${categories.length ? categoryPanel(categories, true) : categoryStatus}
      ${metricStrip(healthMetrics.slice(0, 2), true)}`, date, "Screen Time"),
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

  const date = formatShortDate(latestDate);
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
