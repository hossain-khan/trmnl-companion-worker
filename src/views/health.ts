import { formatDurationMinutes, formatShortDate } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseWorkoutsJson, type HealthDailyRow } from "../repositories/health.js";
import {
  detailBars, goalCard, goalStatus, layout, metricStrip, value, weeklyTrend,
  type Goal, type Metric,
} from "./dashboard-components.js";
import { renderEmptyViews } from "./empty.js";
import { clampPct, formatNumber, type TrmnlMarkupBundle } from "./layout.js";

export function renderHealthViews(account: AccountRow, rows: HealthDailyRow[]): TrmnlMarkupBundle {
  const latest = rows.at(-1);
  if (!latest) return renderEmptyViews();

  const date = formatShortDate(latest.date);
  const title = "Health Connect";
  const goals: Goal[] = [];
  if (latest.steps != null) {
    goals.push({
      icon: "steps", label: "Steps", value: formatNumber(latest.steps),
      target: `${formatNumber(account.step_goal)} step goal`,
      progress: clampPct(latest.steps, account.step_goal),
      status: goalStatus(account.step_goal - latest.steps),
    });
  }
  if (latest.sleep_total_min != null) {
    goals.push({
      icon: "sleep", label: "Sleep", value: formatDurationMinutes(latest.sleep_total_min),
      target: `${formatDurationMinutes(account.sleep_goal_min)} sleep goal`,
      progress: clampPct(latest.sleep_total_min, account.sleep_goal_min),
      status: goalStatus(account.sleep_goal_min - latest.sleep_total_min, true),
    });
  }

  const details: Metric[] = [];
  if (latest.hr_resting_bpm != null) {
    details.push({ icon: "pulse", label: "Resting heart rate", value: `${latest.hr_resting_bpm} bpm` });
  }
  if (latest.distance_meters != null) {
    details.push({ icon: "steps", label: "Distance", value: `${(latest.distance_meters / 1000).toFixed(1)} km` });
  }
  if (latest.active_calories_kcal != null) {
    details.push({ icon: "steps", label: "Active energy", value: `${formatNumber(latest.active_calories_kcal)} kcal` });
  }
  if (latest.hrv_rmssd_ms != null) {
    details.push({ icon: "pulse", label: "HRV", value: `${Math.round(latest.hrv_rmssd_ms)} ms` });
  }
  if (latest.spo2_percent != null) {
    details.push({ icon: "pulse", label: "SpO2", value: `${latest.spo2_percent.toFixed(1)}%` });
  }
  const lead = [...goals, ...details];
  let streak = 0;
  for (const day of rows) {
    streak = day.steps != null && day.steps >= account.step_goal ? streak + 1 : 0;
  }
  const workout = parseWorkoutsJson(latest.workouts_json)[0];
  const activity = [
    streak > 0 ? `${streak}d goal streak` : "",
    latest.floors_climbed != null ? `${latest.floors_climbed} floors` : "",
    workout ? `${workout.type} · ${workout.durationMinutes}m` : "",
  ].filter(Boolean).join(" · ");
  const stages = [
    { label: "Deep", minutes: latest.sleep_deep_min ?? 0 },
    { label: "REM", minutes: latest.sleep_rem_min ?? 0 },
    { label: "Light", minutes: latest.sleep_light_min ?? 0 },
    { label: "Awake", minutes: latest.sleep_awake_min ?? 0 },
  ].filter((stage) => stage.minutes > 0);
  const stageTotal = stages.reduce((total, stage) => total + stage.minutes, 0);
  const sleep = stages.length ? detailBars("Sleep stages", stages.map((stage) => ({
    label: stage.label,
    value: formatDurationMinutes(stage.minutes),
    percent: clampPct(stage.minutes, stageTotal),
  }))) : "";
  const trend = weeklyTrend("7-day steps", rows.map((row) => ({ date: row.date, amount: row.steps })), formatNumber);
  const summary = (count: number) => lead.length
    ? `<div class="grid grid--cols-2 gap--small w--full">
        ${lead.slice(0, count).map((metric) => `<div class="flex flex--col gap--xsmall">
          <span class="label">${escapeHtml(metric.label)}</span>${value(metric.value, "value--small")}
        </div>`).join("")}
      </div>`
    : '<span class="description">No daily goals or vitals synced</span>';
  const cards = goals.length
    ? `<div class="grid grid--cols-${goals.length} gap--small w--full">${goals.map((goal) => goalCard(goal, true)).join("")}</div>`
    : summary(2);
  const breakdown = sleep || trend
    ? `<div class="grid ${sleep && trend ? "grid--cols-2" : "grid--cols-1"} gap--small w--full">${sleep}${trend}</div>`
    : "";

  return {
    markup: layout(`${cards}${breakdown}
      ${metricStrip(details.slice(0, 3))}
      ${activity ? `<span class="label label--small" data-clamp="1">${escapeHtml(activity)}</span>` : ""}`, date, title),
    markup_half_horizontal: layout(summary(2), date, title),
    markup_half_vertical: layout(`${summary(2)}${sleep || metricStrip(details.slice(0, 2), true)}`, date, "Health"),
    markup_quadrant: layout(summary(2), date, "Health"),
  };
}
