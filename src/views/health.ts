import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseWorkoutsJson, type HealthDailyRow } from "../repositories/health.js";
import {
  clampPct,
  formatNumber,
  renderBarChartSvg,
  renderProgressBarSvg,
  renderSleepStagesSvg,
  renderTitleBar,
  shortDayLabel,
  type TrmnlMarkupBundle,
} from "./layout.js";

function computeStepStreak(rows: HealthDailyRow[], stepGoal: number): number {
  let streak = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const steps = rows[i]?.steps ?? 0;
    if (steps >= stepGoal) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function renderHealthViews(
  account: AccountRow,
  rows: HealthDailyRow[],
): TrmnlMarkupBundle {
  const latest = rows[rows.length - 1]!;
  const steps = latest.steps ?? 0;
  const stepPct = clampPct(steps, account.step_goal);
  const streak = computeStepStreak(rows, account.step_goal);
  const sleepStr = formatDurationMinutes(latest.sleep_total_min);
  const sleepGoalStr = formatDurationMinutes(account.sleep_goal_min);
  const workouts = parseWorkoutsJson(latest.workouts_json);

  const chartData = rows.map((r) => ({
    label: shortDayLabel(r.date),
    value: r.steps ?? 0,
  }));

  const hasSleepStages =
    (latest.sleep_deep_min ?? 0) +
      (latest.sleep_rem_min ?? 0) +
      (latest.sleep_light_min ?? 0) +
      (latest.sleep_awake_min ?? 0) >
    0;

  const workoutsHtml =
    workouts.length > 0
      ? workouts
          .slice(0, 3)
          .map(
            (w) =>
              `<span class="label label--outline">${escapeHtml(w.type)} · ${w.durationMinutes}m${w.caloriesKcal ? ` · ${w.caloriesKcal} kcal` : ""}</span>`,
          )
          .join(" ")
      : `<span class="description">No workouts logged today</span>`;

  const full = `<div class="layout layout--col gap--medium">
    <div class="grid grid--cols-3 gap--medium">
      <div class="item">
        <div class="meta"></div>
        <div class="content">
          <span class="label">Steps (${stepPct}% of ${formatNumber(account.step_goal)})</span>
          <span class="value value--xlarge">${formatNumber(steps)}</span>
          <div style="margin-top:4px">${renderProgressBarSvg(stepPct, 210, 10)}</div>
          <span class="description">${streak > 0 ? `${streak}d goal streak` : `Active: ${formatNumber(latest.active_calories_kcal)} kcal`}</span>
        </div>
      </div>
      <div class="item">
        <div class="meta"></div>
        <div class="content">
          <span class="label">Sleep (goal ${escapeHtml(sleepGoalStr)})</span>
          <span class="value value--xlarge">${escapeHtml(sleepStr)}</span>
          ${
            hasSleepStages
              ? `<div style="margin-top:4px">${renderSleepStagesSvg({
                  awake: latest.sleep_awake_min ?? 0,
                  light: latest.sleep_light_min ?? 0,
                  deep: latest.sleep_deep_min ?? 0,
                  rem: latest.sleep_rem_min ?? 0,
                  width: 210,
                  height: 12,
                })}</div>
                <span class="description">Deep ${latest.sleep_deep_min ?? 0}m · REM ${latest.sleep_rem_min ?? 0}m · Light ${latest.sleep_light_min ?? 0}m</span>`
              : `<span class="description">Stages unavailable</span>`
          }
        </div>
      </div>
      <div class="item">
        <div class="meta"></div>
        <div class="content">
          <span class="label">Heart &amp; Recovery</span>
          <span class="value value--large">${latest.hr_resting_bpm ?? "—"} <span class="label">bpm rest</span></span>
          <span class="description">Peak: ${latest.hr_peak_bpm ?? "—"} bpm · HRV: ${latest.hrv_rmssd_ms != null ? `${Math.round(latest.hrv_rmssd_ms)} ms` : "—"}</span>
        </div>
      </div>
    </div>

    <div class="grid grid--cols-2 gap--medium">
      <div class="flex flex--col gap--xsmall">
        <span class="label">7-Day Steps Trend</span>
        ${renderBarChartSvg({ data: chartData, goal: account.step_goal, width: 340, height: 105 })}
      </div>
      <div class="flex flex--col gap--xsmall">
        <span class="label">Today's Workouts</span>
        <div class="flex flex--wrap gap--xsmall">${workoutsHtml}</div>
      </div>
    </div>
  </div>
  ${renderTitleBar("Health Connect", latest.date)}`;

  const halfHorizontal = `<div class="layout layout--row gap--medium flex--center-y">
    <div class="flex flex--col gap--xsmall" style="flex:1">
      <span class="label">Steps (${stepPct}%)</span>
      <span class="value value--large">${formatNumber(steps)}</span>
      ${renderProgressBarSvg(stepPct, 180, 10)}
      <span class="description">Sleep: ${escapeHtml(sleepStr)} · RHR: ${latest.hr_resting_bpm ?? "—"} bpm</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <span class="label">7-Day Steps</span>
      ${renderBarChartSvg({ data: chartData, goal: account.step_goal, width: 220, height: 84 })}
    </div>
  </div>
  ${renderTitleBar("Health Connect", latest.date)}`;

  const halfVertical = `<div class="layout layout--col gap--small">
    <div class="flex flex--col gap--xsmall">
      <span class="label">Steps (${stepPct}%)</span>
      <span class="value value--large">${formatNumber(steps)}</span>
      ${renderProgressBarSvg(stepPct, 240, 10)}
    </div>
    ${renderBarChartSvg({ data: chartData, goal: account.step_goal, width: 240, height: 86 })}
    <div class="grid grid--cols-2 gap--small">
      <div><span class="label">Sleep</span><div class="value value--small">${escapeHtml(sleepStr)}</div></div>
      <div><span class="label">Resting HR</span><div class="value value--small">${latest.hr_resting_bpm ?? "—"} bpm</div></div>
    </div>
  </div>
  ${renderTitleBar("Health Connect", latest.date)}`;

  const quadrant = `<div class="layout layout--col gap--xsmall">
    <span class="label">Steps (${stepPct}%)</span>
    <span class="value value--large">${formatNumber(steps)}</span>
    ${renderProgressBarSvg(stepPct, 160, 8)}
    <span class="description">Sleep: ${escapeHtml(sleepStr)} · RHR: ${latest.hr_resting_bpm ?? "—"}</span>
  </div>
  ${renderTitleBar("Health", latest.date)}`;

  return {
    markup: full,
    markup_half_horizontal: halfHorizontal,
    markup_half_vertical: halfVertical,
    markup_quadrant: quadrant,
  };
}
