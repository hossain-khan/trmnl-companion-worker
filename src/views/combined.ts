import { formatDurationMinutes } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import type { HealthDailyRow } from "../repositories/health.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import {
  clampPct,
  formatNumber,
  renderProgressBarSvg,
  renderTitleBar,
  type TrmnlMarkupBundle,
} from "./layout.js";

export function renderCombinedViews(
  account: AccountRow,
  healthRows: HealthDailyRow[],
  screenRows: ScreenTimeDailyRow[],
): TrmnlMarkupBundle {
  const health = healthRows[healthRows.length - 1];
  const screen = screenRows[screenRows.length - 1];
  const displayDate = health?.date ?? screen?.date ?? "Today";

  const steps = health?.steps ?? 0;
  const stepPct = health ? clampPct(steps, account.step_goal) : 0;
  const sleepStr = formatDurationMinutes(health?.sleep_total_min);
  const screenStr = formatDurationMinutes(screen?.total_minutes);
  const screenPct = screen ? clampPct(screen.total_minutes, account.screen_goal_min) : 0;
  const topCats = screen ? parseCategoriesJson(screen.categories_json).slice(0, 3) : [];

  const topCatsHtml =
    topCats.length > 0
      ? topCats
          .map(
            (c) =>
              `<span class="label label--outline">${escapeHtml(c.name)} ${escapeHtml(formatDurationMinutes(c.minutes))}</span>`,
          )
          .join(" ")
      : `<span class="description">No categories yet</span>`;

  const full = `<div class="layout layout--col gap--medium">
    <div class="grid grid--cols-2 gap--large">
      <div class="flex flex--col gap--small">
        <div class="title title--small">Health Connect</div>
        <div class="item">
          <div class="meta"></div>
          <div class="content">
            <span class="label">Steps (${stepPct}% of ${formatNumber(account.step_goal)})</span>
            <span class="value value--xlarge">${health ? formatNumber(steps) : "—"}</span>
            ${renderProgressBarSvg(stepPct, 260, 10)}
          </div>
        </div>
        <div class="grid grid--cols-2 gap--small">
          <div><span class="label">Sleep</span><div class="value value--medium">${escapeHtml(sleepStr)}</div></div>
          <div><span class="label">Resting HR</span><div class="value value--medium">${health?.hr_resting_bpm ?? "—"} <span class="label">bpm</span></div></div>
        </div>
      </div>

      <div class="flex flex--col gap--small">
        <div class="title title--small">Screen Time</div>
        <div class="item">
          <div class="meta"></div>
          <div class="content">
            <span class="label">Today (${screenPct}% of ${escapeHtml(formatDurationMinutes(account.screen_goal_min))})</span>
            <span class="value value--xlarge">${escapeHtml(screenStr)}</span>
            ${renderProgressBarSvg(screenPct, 260, 10)}
          </div>
        </div>
        <div class="flex flex--col gap--xsmall">
          <span class="label">Unlocks: ${screen?.unlocks ?? "—"}</span>
          <div class="flex flex--wrap gap--xsmall">${topCatsHtml}</div>
        </div>
      </div>
    </div>
  </div>
  ${renderTitleBar("Android Wellness", displayDate)}`;

  const halfHorizontal = `<div class="layout layout--row gap--medium flex--center-y">
    <div class="grid grid--cols-4 gap--small" style="width:100%">
      <div><span class="label">Steps</span><div class="value value--medium">${health ? formatNumber(steps) : "—"}</div><span class="description">${stepPct}% goal</span></div>
      <div><span class="label">Sleep</span><div class="value value--medium">${escapeHtml(sleepStr)}</div><span class="description">RHR ${health?.hr_resting_bpm ?? "—"}</span></div>
      <div><span class="label">Screen</span><div class="value value--medium">${escapeHtml(screenStr)}</div><span class="description">${screenPct}% budget</span></div>
      <div><span class="label">Unlocks</span><div class="value value--medium">${screen?.unlocks ?? "—"}</div><span class="description">Today</span></div>
    </div>
  </div>
  ${renderTitleBar("Android Wellness", displayDate)}`;

  const halfVertical = `<div class="layout layout--col gap--small">
    <div class="grid grid--cols-2 gap--small">
      <div><span class="label">Steps</span><div class="value value--medium">${health ? formatNumber(steps) : "—"}</div><span class="description">${stepPct}%</span></div>
      <div><span class="label">Sleep</span><div class="value value--medium">${escapeHtml(sleepStr)}</div><span class="description">RHR ${health?.hr_resting_bpm ?? "—"}</span></div>
      <div><span class="label">Screen</span><div class="value value--medium">${escapeHtml(screenStr)}</div><span class="description">${screenPct}%</span></div>
      <div><span class="label">Unlocks</span><div class="value value--medium">${screen?.unlocks ?? "—"}</div><span class="description">Today</span></div>
    </div>
  </div>
  ${renderTitleBar("Android Wellness", displayDate)}`;

  const quadrant = `<div class="layout layout--col gap--xsmall">
    <div class="grid grid--cols-2 gap--xsmall">
      <div><span class="label">Steps</span><div class="value value--small">${health ? formatNumber(steps) : "—"}</div></div>
      <div><span class="label">Sleep</span><div class="value value--small">${escapeHtml(sleepStr)}</div></div>
      <div><span class="label">Screen</span><div class="value value--small">${escapeHtml(screenStr)}</div></div>
      <div><span class="label">Unlocks</span><div class="value value--small">${screen?.unlocks ?? "—"}</div></div>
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
