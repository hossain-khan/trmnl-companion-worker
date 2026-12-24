import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import {
  clampPct,
  renderBarChartSvg,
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
  const overBudget = totalMin > account.screen_goal_min;
  const categories = parseCategoriesJson(latest.categories_json);

  const chartData = rows.map((r) => ({
    label: shortDayLabel(r.date),
    value: r.total_minutes,
  }));

  const categoriesHtml =
    categories.length > 0
      ? categories
          .slice(0, 5)
          .map((cat) => {
            const pct = clampPct(cat.minutes, Math.max(totalMin, 1));
            return `<div class="flex flex--col gap--xxsmall" style="margin-bottom:6px">
              <div class="flex flex--between">
                <span class="label">${escapeHtml(cat.name)}</span>
                <span class="label">${escapeHtml(formatDurationMinutes(cat.minutes))} (${pct}%)</span>
              </div>
              ${renderProgressBarSvg(pct, 260, 8)}
            </div>`;
          })
          .join("")
      : `<span class="description">No category breakdown synced</span>`;

  const full = `<div class="layout layout--col gap--medium">
    <div class="grid grid--cols-2 gap--medium">
      <div class="item">
        <div class="meta"></div>
        <div class="content">
          <span class="label">Screen Time (${overBudget ? "Over" : "Within"} ${escapeHtml(budgetStr)} budget)</span>
          <span class="value value--xlarge">${escapeHtml(totalStr)}</span>
          <div style="margin-top:4px">${renderProgressBarSvg(budgetPct, 280, 12)}</div>
          <span class="description">${budgetPct}% of daily budget · Unlocks: ${latest.unlocks ?? "—"}</span>
        </div>
      </div>
      <div class="flex flex--col gap--xsmall">
        <span class="label">Top Categories</span>
        ${categoriesHtml}
      </div>
    </div>

    <div class="flex flex--col gap--xsmall">
      <span class="label">7-Day Screen Time Trend (dashed line = ${escapeHtml(budgetStr)} budget)</span>
      ${renderBarChartSvg({ data: chartData, goal: account.screen_goal_min, width: 520, height: 105 })}
    </div>
  </div>
  ${renderTitleBar("Screen Time", latest.date)}`;

  const halfHorizontal = `<div class="layout layout--row gap--medium flex--center-y">
    <div class="flex flex--col gap--xsmall" style="flex:1">
      <span class="label">Screen Time (${budgetPct}% budget)</span>
      <span class="value value--large">${escapeHtml(totalStr)}</span>
      ${renderProgressBarSvg(budgetPct, 180, 10)}
      <span class="description">Unlocks: ${latest.unlocks ?? "—"} · Goal: ${escapeHtml(budgetStr)}</span>
    </div>
    <div class="flex flex--col gap--xsmall">
      <span class="label">7-Day Trend</span>
      ${renderBarChartSvg({ data: chartData, goal: account.screen_goal_min, width: 220, height: 84 })}
    </div>
  </div>
  ${renderTitleBar("Screen Time", latest.date)}`;

  const halfVertical = `<div class="layout layout--col gap--small">
    <div class="flex flex--col gap--xsmall">
      <span class="label">Screen Time (${budgetPct}% budget)</span>
      <span class="value value--large">${escapeHtml(totalStr)}</span>
      ${renderProgressBarSvg(budgetPct, 240, 10)}
      <span class="description">Unlocks: ${latest.unlocks ?? "—"}</span>
    </div>
    ${renderBarChartSvg({ data: chartData, goal: account.screen_goal_min, width: 240, height: 86 })}
  </div>
  ${renderTitleBar("Screen Time", latest.date)}`;

  const quadrant = `<div class="layout layout--col gap--xsmall">
    <span class="label">Screen Time</span>
    <span class="value value--large">${escapeHtml(totalStr)}</span>
    ${renderProgressBarSvg(budgetPct, 160, 8)}
    <span class="description">${budgetPct}% budget · ${latest.unlocks ?? "—"} unlocks</span>
  </div>
  ${renderTitleBar("Screen Time", latest.date)}`;

  return {
    markup: full,
    markup_half_horizontal: halfHorizontal,
    markup_half_vertical: halfVertical,
    markup_quadrant: quadrant,
  };
}
