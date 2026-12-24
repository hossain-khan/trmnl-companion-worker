import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseWorkoutsJson, type HealthDailyRow } from "../repositories/health.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import { renderHealthViews } from "./health.js";
import {
  clampPct,
  formatNumber,
  formatShortTime,
  rawPct,
  renderAreaChartInit,
  renderChartsScript,
  renderColumnChartInit,
  renderDonutChartInit,
  renderProgressBarSvg,
  renderTitleBar,
  shortDayLabel,
  type TrmnlMarkupBundle,
} from "./layout.js";
import { renderScreenTimeViews } from "./screen-time.js";

function renderRhythmSummary(screen: ScreenTimeDailyRow | undefined): string {
  if (!screen) return "No sync yet";
  const parts: string[] = [];
  if (screen.unlocks != null) parts.push(`${screen.unlocks} unlocks`);
  if (screen.notifications_count != null) parts.push(`${screen.notifications_count} alerts`);
  const start = formatShortTime(screen.first_unlock_at);
  const end = formatShortTime(screen.last_active_at);
  if (start && end) parts.push(`${start}-${end}`);
  return parts.length > 0 ? parts.join(" · ") : "Today";
}

function renderHealthMeta(health: HealthDailyRow | undefined): string {
  if (!health) return "No sync yet";
  const parts: string[] = [];
  if (health.distance_meters != null) {
    parts.push(`${(health.distance_meters / 1000).toFixed(1)} km`);
  }
  if (health.active_calories_kcal != null) {
    parts.push(`${formatNumber(health.active_calories_kcal)} kcal`);
  }
  if (health.floors_climbed != null) {
    parts.push(`${health.floors_climbed} floors`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Today";
}

function renderVitalsMeta(health: HealthDailyRow | undefined): string {
  if (!health) return "-";
  const parts: string[] = [];
  if (health.hr_resting_bpm != null) parts.push(`RHR ${health.hr_resting_bpm}`);
  if (health.hrv_rmssd_ms != null) parts.push(`HRV ${Math.round(health.hrv_rmssd_ms)}`);
  if (health.spo2_percent != null) parts.push(`SpO2 ${health.spo2_percent.toFixed(1)}%`);
  return parts.length > 0 ? parts.join(" · ") : "Heart & recovery";
}

export function renderCombinedViews(
  account: AccountRow,
  healthRows: HealthDailyRow[],
  screenRows: ScreenTimeDailyRow[],
): TrmnlMarkupBundle {
  // Adaptively expand to the full single-source layout when only one dataset is synced.
  if (healthRows.length === 0 && screenRows.length > 0) {
    return renderScreenTimeViews(account, screenRows);
  }
  if (screenRows.length === 0 && healthRows.length > 0) {
    return renderHealthViews(account, healthRows);
  }

  const health = healthRows[healthRows.length - 1];
  const screen = screenRows[screenRows.length - 1];
  const displayDate = health?.date ?? screen?.date ?? "Today";

  const steps = health?.steps ?? 0;
  const stepPct = health ? clampPct(steps, account.step_goal) : 0;
  const stepLabelPct = health ? rawPct(steps, account.step_goal) : 0;
  const sleepStr = formatDurationMinutes(health?.sleep_total_min);
  const sleepPct = health?.sleep_total_min ? rawPct(health.sleep_total_min, account.sleep_goal_min) : 0;
  const screenStr = formatDurationMinutes(screen?.total_minutes);
  const screenPct = screen ? clampPct(screen.total_minutes, account.screen_goal_min) : 0;
  const screenLabelPct = screen ? rawPct(screen.total_minutes, account.screen_goal_min) : 0;
  const overBudget = screen ? screen.total_minutes > account.screen_goal_min : false;
  const screenBadgeClass = overBudget ? "label--error" : "label--success";

  const categories = screen ? parseCategoriesJson(screen.categories_json).slice(0, 4) : [];
  const workouts = health ? parseWorkoutsJson(health.workouts_json).slice(0, 2) : [];

  const stepsCategories = healthRows.map((r) => shortDayLabel(r.date));
  const stepsValues = healthRows.map((r) => r.steps ?? 0);
  const stepsMin = stepsValues.length > 0 ? Math.max(0, Math.min(...stepsValues) - 2000) : 0;
  const stepsMax = Math.max(account.step_goal * 1.2, ...stepsValues, 1000);

  const unlocksCategories = screenRows.map((r) => shortDayLabel(r.date));
  const unlocksValues = screenRows.map((r) => r.unlocks ?? 0);
  const hasUnlocksTrend = unlocksValues.some((v) => v > 0);

  const workoutsHtml =
    workouts.length > 0
      ? workouts
          .map(
            (w) =>
              `<span class="label label--outline">${escapeHtml(w.type)} · ${w.durationMinutes}m${w.caloriesKcal ? ` · ${w.caloriesKcal} kcal` : ""}</span>`,
          )
          .join(" ")
      : "";

  const leftPanelHtml =
    healthRows.length > 1
      ? `<span class="label">7-Day Steps Trend (dashed = ${formatNumber(account.step_goal)} goal)</span>
        <div id="chart-comb-steps-full" class="w--full"></div>
        ${workoutsHtml ? `<div class="flex gap--xsmall flex--wrap pt--1">${workoutsHtml}</div>` : ""}`
      : `<div class="flex flex--col gap--small">
          <span class="label">Daily Progress</span>
          <div>
            <div class="flex flex--between"><span class="label">Steps</span><span class="label">${stepPct}% of ${formatNumber(account.step_goal)}</span></div>
            <div class="mt--1">${renderProgressBarSvg(stepPct, 360, 10)}</div>
          </div>
          <div>
            <div class="flex flex--between"><span class="label">Screen Time</span><span class="label">${screenPct}% of ${escapeHtml(formatDurationMinutes(account.screen_goal_min))}</span></div>
            <div class="mt--1">${renderProgressBarSvg(screenPct, 360, 10)}</div>
          </div>
          ${workoutsHtml ? `<div class="flex gap--xsmall flex--wrap pt--1">${workoutsHtml}</div>` : ""}
        </div>`;

  let rightPanelHtml: string;
  let rightChartInit = "";
  if (categories.length > 0) {
    const legendItems = categories
      .map(
        (c, i) =>
          `<div class="flex gap--xsmall flex--center-y"><span class="w--3 h--3 rounded--full" data-chart-series="${i}"></span><span class="label">${escapeHtml(c.name)} ${escapeHtml(formatDurationMinutes(c.minutes))}</span></div>`,
      )
      .join("");
    rightPanelHtml = `<span class="label">Screen Categories</span>
      <div id="chart-comb-donut-full" class="w--full"></div>
      <div class="grid grid--cols-2 gap--xsmall w--full">${legendItems}</div>`;
    rightChartInit = renderDonutChartInit({
      elementId: "chart-comb-donut-full",
      centerText: screenStr,
      slices: categories.map((c) => ({ name: c.name, value: c.minutes })),
      height: 150,
      centerFontSize: 15,
    });
  } else if (hasUnlocksTrend && screenRows.length > 1) {
    rightPanelHtml = `<span class="label">7-Day Unlocks</span>
      <div id="chart-comb-unlocks-full" class="w--full"></div>
      <span class="description">No categories yet</span>`;
    rightChartInit = renderColumnChartInit({
      elementId: "chart-comb-unlocks-full",
      categories: unlocksCategories,
      seriesName: "Unlocks",
      data: unlocksValues,
      height: 155,
    });
  } else {
    rightPanelHtml = `<span class="label">Screen Categories</span>
      <span class="description">No categories yet</span>`;
  }

  const leftChartInit =
    healthRows.length > 1
      ? renderAreaChartInit({
          elementId: "chart-comb-steps-full",
          categories: stepsCategories,
          seriesName: "Steps",
          data: stepsValues,
          height: 185,
          goal: account.step_goal,
          min: stepsMin,
          max: stepsMax,
        })
      : "";

  const fullScripts =
    leftChartInit || rightChartInit ? renderChartsScript(`${leftChartInit}\n${rightChartInit}`) : "";

  const full = `<div class="layout layout--col gap--medium">
  <div class="grid grid--cols-3 gap--medium pb--2 border--b">
    <div class="flex flex--col gap--xsmall">
      <div class="flex flex--between flex--center-y">
        <span class="label">Steps</span>
        <span class="label ${stepLabelPct >= 100 ? "label--success" : "label--outline"}">${stepLabelPct}%</span>
      </div>
      <span class="value value--large" data-fit-value="true">${health ? formatNumber(steps) : "-"}</span>
      <span class="description">${escapeHtml(renderHealthMeta(health))}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <div class="flex flex--between flex--center-y">
        <span class="label">Sleep &amp; Vitals</span>
        <span class="label ${sleepPct >= 90 ? "label--success" : "label--outline"}">${sleepPct > 0 ? `${sleepPct}%` : "-"}</span>
      </div>
      <span class="value value--large" data-fit-value="true">${escapeHtml(sleepStr)}</span>
      <span class="description">${escapeHtml(renderVitalsMeta(health))}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <div class="flex flex--between flex--center-y">
        <span class="label">Screen Time</span>
        <span class="label ${screen ? screenBadgeClass : "label--outline"}">${screen ? `${screenLabelPct}%` : "-"}</span>
      </div>
      <span class="value value--large" data-fit-value="true">${escapeHtml(screenStr)}</span>
      <span class="description">${escapeHtml(renderRhythmSummary(screen))}</span>
    </div>
  </div>

  <div class="flex flex--row portrait:flex--col gap--medium w--full">
    <div class="flex flex--col gap--xsmall stretch portrait:w--full">
      ${leftPanelHtml}
    </div>
    <div class="flex flex--col gap--xsmall flex--center-x w--72 portrait:w--full">
      ${rightPanelHtml}
    </div>
  </div>
</div>
${renderTitleBar("Android Wellness", displayDate)}
${fullScripts}`;

  const halfHorizontalScripts =
    healthRows.length > 1
      ? renderChartsScript(
          renderAreaChartInit({
            elementId: "chart-comb-steps-hh",
            categories: stepsCategories,
            seriesName: "Steps",
            data: stepsValues,
            height: 110,
            goal: account.step_goal,
            min: stepsMin,
            max: stepsMax,
            showMarkers: false,
          }),
        )
      : "";

  const halfHorizontal = `<div class="layout layout--row gap--medium flex--center-y">
  <div class="grid grid--cols-2 gap--small stretch">
    <div><span class="label">Steps</span><div class="value value--medium">${health ? formatNumber(steps) : "-"}</div><span class="description">${stepPct}% goal</span></div>
    <div><span class="label">Sleep</span><div class="value value--medium">${escapeHtml(sleepStr)}</div><span class="description">RHR ${health?.hr_resting_bpm ?? "-"}</span></div>
    <div><span class="label">Screen</span><div class="value value--medium">${escapeHtml(screenStr)}</div><span class="description">${screenPct}% budget</span></div>
    <div><span class="label">Unlocks</span><div class="value value--medium">${screen?.unlocks ?? "-"}</div><span class="description">Today</span></div>
  </div>
  ${
    healthRows.length > 1
      ? `<div class="flex flex--col gap--xsmall w--60">
          <span class="label">7-Day Steps</span>
          <div id="chart-comb-steps-hh" class="w--full"></div>
        </div>`
      : ""
  }
</div>
${renderTitleBar("Android Wellness", displayDate)}
${halfHorizontalScripts}`;

  const halfVerticalScripts =
    healthRows.length > 1
      ? renderChartsScript(
          renderAreaChartInit({
            elementId: "chart-comb-steps-hv",
            categories: stepsCategories,
            seriesName: "Steps",
            data: stepsValues,
            height: 135,
            goal: account.step_goal,
            min: stepsMin,
            max: stepsMax,
            showMarkers: false,
          }),
        )
      : "";

  const halfVertical = `<div class="layout layout--col gap--small">
  <div class="grid grid--cols-2 gap--small w--full">
    <div><span class="label">Steps</span><div class="value value--medium">${health ? formatNumber(steps) : "-"}</div><span class="description">${stepPct}%</span></div>
    <div><span class="label">Sleep</span><div class="value value--medium">${escapeHtml(sleepStr)}</div><span class="description">RHR ${health?.hr_resting_bpm ?? "-"}</span></div>
    <div><span class="label">Screen</span><div class="value value--medium">${escapeHtml(screenStr)}</div><span class="description">${screenPct}%</span></div>
    <div><span class="label">Unlocks</span><div class="value value--medium">${screen?.unlocks ?? "-"}</div><span class="description">Today</span></div>
  </div>
  ${
    healthRows.length > 1
      ? `<div class="flex flex--col gap--xsmall w--full pt--1 border--t">
          <span class="label">7-Day Steps</span>
          <div id="chart-comb-steps-hv" class="w--full"></div>
        </div>`
      : ""
  }
</div>
${renderTitleBar("Android Wellness", displayDate)}
${halfVerticalScripts}`;

  const quadrant = `<div class="layout layout--col gap--xsmall">
  <div class="grid grid--cols-2 gap--xsmall">
    <div><span class="label">Steps</span><div class="value value--small">${health ? formatNumber(steps) : "-"}</div></div>
    <div><span class="label">Sleep</span><div class="value value--small">${escapeHtml(sleepStr)}</div></div>
    <div><span class="label">Screen</span><div class="value value--small">${escapeHtml(screenStr)}</div></div>
    <div><span class="label">Unlocks</span><div class="value value--small">${screen?.unlocks ?? "-"}</div></div>
  </div>
</div>
${renderTitleBar("Wellness", displayDate)}`;

  return {
    markup: full,
    markup_half_horizontal: halfHorizontal,
    markup_half_vertical: halfVertical,
    markup_quadrant: quadrant,
  };
}
