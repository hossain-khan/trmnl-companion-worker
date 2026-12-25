import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import {
  clampPct,
  formatNumber,
  formatShortTime,
  rawPct,
  renderAreaChartInit,
  renderChartsScript,
  renderColumnChartInit,
  renderDonutChartInit,
  renderHorizontalTrend,
  renderProgressBar,
  renderProgressBarSvg,
  renderTitleBar,
  shortDayLabel,
  type TrmnlMarkupBundle,
} from "./layout.js";

export function renderScreenTimeViews(
  account: AccountRow,
  rows: ScreenTimeDailyRow[],
): TrmnlMarkupBundle {
  const latest = rows[rows.length - 1]!;
  const totalMin = latest.total_minutes;
  const totalStr = formatDurationMinutes(totalMin);
  const budgetStr = formatDurationMinutes(account.screen_goal_min);
  const budgetPct = clampPct(totalMin, account.screen_goal_min);
  const budgetLabelPct = rawPct(totalMin, account.screen_goal_min);
  const overBudget = totalMin > account.screen_goal_min;
  const badgeClass = overBudget ? "label--error" : "label--success";

  const categories = parseCategoriesJson(latest.categories_json).slice(0, 5);
  const dayLabels = rows.map((r) => shortDayLabel(r.date));
  const minuteValues = rows.map((r) => r.total_minutes);
  const minuteMax = Math.ceil(Math.max(account.screen_goal_min * 1.15, ...minuteValues, 60) / 60) * 60;
  const unlockValues = rows.map((r) => r.unlocks ?? 0);
  const hasUnlocksTrend = unlockValues.some((v) => v > 0);

  const firstUnlock = formatShortTime(latest.first_unlock_at);
  const lastActive = formatShortTime(latest.last_active_at);
  const rhythmStr = firstUnlock && lastActive ? `${firstUnlock}-${lastActive}` : "-";

  const screenChartInit =
    rows.length > 1
      ? renderAreaChartInit({
          elementId: "chart-st-minutes-full",
          categories: dayLabels,
          seriesName: "Minutes",
          data: minuteValues,
          height: 185,
          goal: account.screen_goal_min,
          min: 0,
          max: minuteMax,
          tickInterval: 60,
        })
      : "";

  let rightPanelHtml: string;
  let rightChartInit = "";
  if (categories.length > 0) {
    const legendItems = categories
      .slice(0, 4)
      .map(
        (cat, i) =>
          `<div class="flex gap--xsmall flex--center-y"><span class="w--3 h--3 rounded--full" data-chart-series="${i}"></span><span class="label">${escapeHtml(cat.name)} ${escapeHtml(formatDurationMinutes(cat.minutes))}</span></div>`,
      )
      .join("");
    rightPanelHtml = `<span class="label">Top Categories</span>
      <div id="chart-st-donut-full" class="w--full"></div>
      <div class="grid grid--cols-2 gap--xsmall w--full">${legendItems}</div>`;
    rightChartInit = renderDonutChartInit({
      elementId: "chart-st-donut-full",
      centerText: totalStr,
      slices: categories.slice(0, 4).map((c) => ({ name: c.name, value: c.minutes })),
      height: 150,
      centerFontSize: 15,
    });
  } else if (hasUnlocksTrend && rows.length > 1) {
    rightPanelHtml = `<span class="label">7-Day Unlocks</span>
      <div id="chart-st-unlocks-full" class="w--full"></div>
      <span class="description">No category breakdown synced</span>`;
    rightChartInit = renderColumnChartInit({
      elementId: "chart-st-unlocks-full",
      categories: dayLabels,
      seriesName: "Unlocks",
      data: unlockValues,
      height: 155,
    });
  } else {
    rightPanelHtml = `<span class="label">Top Categories</span>
      <span class="description">No category breakdown synced</span>`;
  }

  const fullScripts =
    screenChartInit || rightChartInit
      ? renderChartsScript(`${screenChartInit}\n${rightChartInit}`)
      : "";

  const full = `<div class="layout layout--col gap--medium">
  <div class="grid grid--cols-3 gap--medium pb--2 border--b">
    <div class="flex flex--col gap--xsmall">
      <div class="flex flex--between flex--center-y">
        <span class="label">Screen Time</span>
        <span class="label ${badgeClass}">${overBudget ? "Over" : "Within"} ${budgetLabelPct}%</span>
      </div>
      <span class="value value--large" data-fit-value="true">${escapeHtml(totalStr)}</span>
      <span class="description">Daily budget: ${escapeHtml(budgetStr)}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <span class="label">Unlocks</span>
      <span class="value value--large" data-fit-value="true">${latest.unlocks ?? "-"}</span>
      <span class="description">${latest.notifications_count != null ? `${latest.notifications_count} notifications` : "Phone pickups today"}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <span class="label">Daily Rhythm</span>
      <span class="value value--large" data-fit-value="true">${escapeHtml(rhythmStr)}</span>
      <span class="description">${firstUnlock && lastActive ? "First unlock to last active" : "No rhythm markers"}</span>
    </div>
  </div>

  <div class="flex flex--row portrait:flex--col gap--medium w--full">
    <div class="flex flex--col gap--xsmall stretch portrait:w--full">
      ${
        rows.length > 1
          ? `<span class="label">7-Day Screen Time Trend (dashed = ${escapeHtml(budgetStr)} budget)</span>
            <div id="chart-st-minutes-full" class="w--full"></div>`
          : `<span class="label">Daily Budget Usage</span>
            <div class="mt--1">${renderProgressBarSvg(budgetPct, 360, 12)}</div>`
      }
    </div>
    <div class="flex flex--col gap--xsmall flex--center-x w--72 portrait:w--full">
      ${rightPanelHtml}
    </div>
  </div>
</div>
${renderTitleBar("Screen Time", latest.date)}
${fullScripts}`;

  const halfHorizontalScripts =
    rows.length > 1
      ? renderChartsScript(
          renderAreaChartInit({
            elementId: "chart-st-minutes-hh",
            categories: dayLabels,
            seriesName: "Minutes",
            data: minuteValues,
            height: 110,
            goal: account.screen_goal_min,
            min: 0,
            max: minuteMax,
            tickInterval: 60,
            showMarkers: false,
          }),
        )
      : "";

  const horizontalMetric = `<div class="flex flex--col flex--center-x gap--xsmall w--full">
    <span class="label">Screen Time</span>
    <span class="value value--large portrait:value--base" data-fit-value="true">${escapeHtml(totalStr)}</span>
    ${renderProgressBar(budgetPct, "xsmall")}
    <span class="description text--center">${budgetLabelPct}% of ${escapeHtml(budgetStr)} budget</span>
    ${latest.unlocks == null ? "" : `<span class="description">${formatNumber(latest.unlocks)} unlocks</span>`}
  </div>`;

  const halfHorizontal = `${renderHorizontalTrend(
    horizontalMetric,
    rows.length > 1 ? { id: "chart-st-minutes-hh", label: "7-Day Trend" } : undefined,
  )}
${renderTitleBar("Screen Time", latest.date)}
${halfHorizontalScripts}`;

  const halfVerticalScripts =
    rows.length > 1
      ? renderChartsScript(
          renderAreaChartInit({
            elementId: "chart-st-minutes-hv",
            categories: dayLabels,
            seriesName: "Minutes",
            data: minuteValues,
            height: 135,
            goal: account.screen_goal_min,
            min: 0,
            max: minuteMax,
            tickInterval: 60,
            showMarkers: false,
          }),
        )
      : "";

  const halfVertical = `<div class="layout layout--col layout--center-y gap--small">
  <div class="flex flex--col gap--xsmall w--full w--max-60">
    <span class="label">Screen Time</span>
    <span class="value value--large portrait:value--base" data-fit-value="true">${escapeHtml(totalStr)}</span>
    ${renderProgressBar(budgetPct)}
    <span class="description text--center">${budgetLabelPct}% budget · ${latest.unlocks ?? "-"} unlocks</span>
  </div>
  ${rows.length > 1 ? `<div id="chart-st-minutes-hv" class="w--full"></div>` : ""}
</div>
${renderTitleBar("Screen Time", latest.date)}
${halfVerticalScripts}`;

  const quadrant = `<div class="layout layout--col gap--xsmall">
  <span class="label">Screen Time</span>
  <span class="value value--large">${escapeHtml(totalStr)}</span>
  ${renderProgressBarSvg(budgetPct, 160, 8)}
  <span class="description">${budgetLabelPct}% budget · ${latest.unlocks ?? "-"} unlocks</span>
</div>
${renderTitleBar("Screen Time", latest.date)}`;

  return {
    markup: full,
    markup_half_horizontal: halfHorizontal,
    markup_half_vertical: halfVertical,
    markup_quadrant: quadrant,
  };
}
