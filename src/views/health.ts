import { formatDurationMinutes, formatShortDate } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseWorkoutsJson, type HealthDailyRow } from "../repositories/health.js";
import {
  clampPct,
  formatNumber,
  rawPct,
  renderAreaChartInit,
  renderChartsScript,
  renderDonutChartInit,
  renderHorizontalTrend,
  renderProgressBar,
  renderProgressBarSvg,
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
  const stepLabelPct = rawPct(steps, account.step_goal);
  const streak = computeStepStreak(rows, account.step_goal);
  const sleepStr = formatDurationMinutes(latest.sleep_total_min);
  const sleepGoalStr = formatDurationMinutes(account.sleep_goal_min);
  const sleepPct = latest.sleep_total_min
    ? rawPct(latest.sleep_total_min, account.sleep_goal_min)
    : 0;
  const workouts = parseWorkoutsJson(latest.workouts_json);

  const categories = rows.map((r) => shortDayLabel(r.date));
  const stepValues = rows.map((r) => r.steps ?? 0);
  const stepsMin = stepValues.length > 0 ? Math.max(0, Math.min(...stepValues) - 2000) : 0;
  const stepsMax = Math.max(account.step_goal * 1.2, ...stepValues, 1000);

  const sleepSlices = [
    { name: "Deep", value: latest.sleep_deep_min ?? 0 },
    { name: "REM", value: latest.sleep_rem_min ?? 0 },
    { name: "Light", value: latest.sleep_light_min ?? 0 },
    { name: "Awake", value: latest.sleep_awake_min ?? 0 },
  ].filter((s) => s.value > 0);

  const activityMeta: string[] = [];
  if (streak > 0) activityMeta.push(`${streak}d goal streak`);
  if (latest.distance_meters != null) {
    activityMeta.push(`${(latest.distance_meters / 1000).toFixed(1)} km`);
  }
  if (latest.active_calories_kcal != null) {
    activityMeta.push(`${formatNumber(latest.active_calories_kcal)} kcal`);
  }
  if (latest.floors_climbed != null) activityMeta.push(`${latest.floors_climbed} fl`);

  const heartMeta: string[] = [];
  const minHr = latest.hr_min_bpm;
  const maxHr = latest.hr_max_bpm ?? latest.hr_peak_bpm;
  if (minHr != null && maxHr != null) {
    heartMeta.push(`${minHr}-${maxHr} bpm`);
  } else if (maxHr != null) {
    heartMeta.push(`Peak ${maxHr}`);
  }
  if (latest.hrv_rmssd_ms != null) heartMeta.push(`HRV ${Math.round(latest.hrv_rmssd_ms)} ms`);
  if (latest.spo2_percent != null) heartMeta.push(`SpO2 ${latest.spo2_percent.toFixed(1)}%`);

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

  const stepsChartInit =
    rows.length > 1
      ? renderAreaChartInit({
          elementId: "chart-health-steps-full",
          categories,
          seriesName: "Steps",
          data: stepValues,
          height: 185,
          goal: account.step_goal,
          min: stepsMin,
          max: stepsMax,
        })
      : "";

  const sleepChartInit =
    sleepSlices.length > 0
      ? renderDonutChartInit({
          elementId: "chart-health-sleep-full",
          centerText: sleepStr,
          slices: sleepSlices,
          height: 150,
          centerFontSize: 15,
        })
      : "";

  const fullScripts =
    stepsChartInit || sleepChartInit
      ? renderChartsScript(`${stepsChartInit}\n${sleepChartInit}`)
      : "";

  const sleepLegendHtml = sleepSlices
    .map(
      (s, i) =>
        `<div class="flex gap--xsmall flex--center-y"><span class="w--3 h--3 rounded--full" data-chart-series="${i}"></span><span class="label">${escapeHtml(s.name)} ${s.value}m</span></div>`,
    )
    .join("");

  const full = `<div class="layout layout--col gap--medium">
  <div class="grid grid--cols-3 gap--medium pb--2 border--b">
    <div class="flex flex--col gap--xsmall">
      <div class="flex flex--between flex--center-y">
        <span class="label">Steps</span>
        <span class="label ${stepLabelPct >= 100 ? "label--success" : "label--outline"}">${stepLabelPct}%</span>
      </div>
      <span class="value value--large" data-fit-value="true">${formatNumber(steps)}</span>
      <span class="description">${escapeHtml(activityMeta.length > 0 ? activityMeta.join(" · ") : `Goal ${formatNumber(account.step_goal)}`)}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <div class="flex flex--between flex--center-y">
        <span class="label">Sleep</span>
        <span class="label ${sleepPct >= 90 ? "label--success" : "label--outline"}">${sleepPct > 0 ? `${sleepPct}%` : "-"}</span>
      </div>
      <span class="value value--large" data-fit-value="true">${escapeHtml(sleepStr)}</span>
      <span class="description">Goal ${escapeHtml(sleepGoalStr)}${latest.respiratory_rate_bpm != null ? ` · ${latest.respiratory_rate_bpm} rpm` : ""}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <span class="label">Heart &amp; Recovery</span>
      <span class="value value--large" data-fit-value="true">${latest.hr_resting_bpm ?? "-"} <span class="label">bpm</span></span>
      <span class="description">${escapeHtml(heartMeta.length > 0 ? heartMeta.join(" · ") : "Resting HR")}</span>
    </div>
  </div>

  <div class="flex flex--row portrait:flex--col gap--medium w--full">
    <div class="flex flex--col gap--xsmall stretch portrait:w--full">
      ${
        rows.length > 1
          ? `<span class="label">7-Day Steps Trend (dashed = ${formatNumber(account.step_goal)} goal)</span>
            <div id="chart-health-steps-full" class="w--full"></div>`
          : `<span class="label">Daily Step Progress</span>
            <div class="mt--1">${renderProgressBarSvg(stepPct, 360, 12)}</div>`
      }
      <div class="flex flex--wrap gap--xsmall pt--1">${workoutsHtml}</div>
    </div>
    <div class="flex flex--col gap--xsmall flex--center-x w--72 portrait:w--full">
      <span class="label">Sleep Stages</span>
      ${
        sleepSlices.length > 0
          ? `<div id="chart-health-sleep-full" class="w--full"></div>
            <div class="grid grid--cols-2 gap--xsmall w--full">${sleepLegendHtml}</div>`
          : `<span class="description">Stages unavailable</span>`
      }
    </div>
  </div>
</div>
${renderTitleBar("Health Connect", latest.date)}
${fullScripts}`;

  const halfHorizontalScripts =
    rows.length > 1
      ? renderChartsScript(
          renderAreaChartInit({
            elementId: "chart-health-steps-hh",
            categories,
            seriesName: "Steps",
            data: stepValues,
            height: 110,
            goal: account.step_goal,
            min: stepsMin,
            max: stepsMax,
            showMarkers: false,
          }),
        )
      : "";

  const horizontalMetric = `<div class="flex flex--col flex--center-x gap--xsmall w--full">
    <span class="label">Steps (${stepLabelPct}%)</span>
    <span class="value value--large portrait:value--base" data-fit-value="true">${formatNumber(steps)}</span>
    ${renderProgressBar(stepPct, "xsmall")}
    <span class="description text--center">Sleep: ${escapeHtml(sleepStr)} · RHR: ${latest.hr_resting_bpm ?? "-"} bpm</span>
  </div>`;

  const halfHorizontal = `${renderHorizontalTrend(
    horizontalMetric,
    rows.length > 1 ? { id: "chart-health-steps-hh", label: "7-Day Steps" } : undefined,
  )}
${renderTitleBar("Health Connect", latest.date)}
${halfHorizontalScripts}`;

  const halfVerticalScripts =
    rows.length > 1
      ? renderChartsScript(
          renderAreaChartInit({
            elementId: "chart-health-steps-hv",
            categories,
            seriesName: "Steps",
            data: stepValues,
            height: 135,
            goal: account.step_goal,
            min: stepsMin,
            max: stepsMax,
            showMarkers: false,
          }),
        )
      : "";

  const halfVertical = `<div class="layout layout--col layout--center-y gap--small">
  <div class="flex flex--col gap--xsmall w--full w--max-60">
    <span class="label">Steps (${stepLabelPct}%)</span>
    <span class="value value--large portrait:value--base" data-fit-value="true">${formatNumber(steps)}</span>
    ${renderProgressBar(stepPct)}
  </div>
  ${rows.length > 1 ? `<div id="chart-health-steps-hv" class="w--full"></div>` : ""}
  <div class="grid grid--cols-2 gap--small w--full">
    <div><span class="label">Sleep</span><div class="value value--small">${escapeHtml(sleepStr)}</div></div>
    <div><span class="label">Resting HR</span><div class="value value--small">${latest.hr_resting_bpm ?? "-"} bpm</div></div>
  </div>
</div>
${renderTitleBar("Health", formatShortDate(latest.date))}
${halfVerticalScripts}`;

  const quadrant = `<div class="layout layout--col gap--xsmall">
  <span class="label">Steps (${stepPct}%)</span>
  <span class="value value--large">${formatNumber(steps)}</span>
  ${renderProgressBarSvg(stepPct, 160, 8)}
  <span class="description">Sleep: ${escapeHtml(sleepStr)} · RHR: ${latest.hr_resting_bpm ?? "-"}</span>
</div>
${renderTitleBar("Health", latest.date)}`;

  return {
    markup: full,
    markup_half_horizontal: halfHorizontal,
    markup_half_vertical: halfVertical,
    markup_quadrant: quadrant,
  };
}
