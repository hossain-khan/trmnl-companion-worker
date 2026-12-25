import { formatDurationMinutes, formatShortDate } from "../lib/date.js";
import { escapeHtml } from "../lib/http.js";
import type { AccountRow } from "../repositories/accounts.js";
import { parseCategoriesJson, type ScreenTimeDailyRow } from "../repositories/screen-time.js";
import { budgetStatus, categoryPanel, layout, value, weeklyTrend } from "./dashboard-components.js";
import { renderEmptyViews } from "./empty.js";
import { clampPct, formatNumber, formatShortTime, renderProgressBar, type TrmnlMarkupBundle } from "./layout.js";

export function renderScreenTimeViews(account: AccountRow, rows: ScreenTimeDailyRow[]): TrmnlMarkupBundle {
  const latest = rows.at(-1);
  if (!latest) return renderEmptyViews();

  const date = formatShortDate(latest.date);
  const title = "Screen Time";
  const total = formatDurationMinutes(latest.total_minutes);
  const budget = formatDurationMinutes(account.screen_goal_min);
  const remaining = account.screen_goal_min - latest.total_minutes;
  const status = budgetStatus(remaining);
  const budgetLabel = status.charAt(0).toUpperCase() + status.slice(1);
  const categories = parseCategoriesJson(latest.categories_json)
    .filter((entry) => entry && typeof entry.name === "string" && Number.isFinite(entry.minutes) && entry.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  const noCategories = '<span class="description">No category breakdown synced</span>';
  const trend = weeklyTrend("7-day screen time", rows.map((row) => ({
    date: row.date, amount: row.total_minutes,
  })), formatDurationMinutes);

  const firstUnlock = formatShortTime(latest.first_unlock_at);
  const lastActive = formatShortTime(latest.last_active_at);
  const facts = [
    latest.unlocks != null ? `${formatNumber(latest.unlocks)} unlocks` : "",
    latest.notifications_count != null ? `${formatNumber(latest.notifications_count)} notifications` : "",
    firstUnlock && lastActive ? `${firstUnlock}-${lastActive}` : "",
  ].filter(Boolean);
  const context = facts.join(" · ");
  const contextLabel = context ? `<span class="label label--small" data-clamp="1">${escapeHtml(context)}</span>` : "";

  const totalCard = (compact: boolean) => `<div class="inverse p--2 flex flex--col flex--center-x gap--xsmall">
    <span class="label">Screen time</span>
    ${value(total, compact ? "value--base" : "value--xlarge portrait:value--large")}
    <span class="label label--small">${escapeHtml(budgetLabel)}</span>
    ${compact ? "" : `<span class="label label--small">${escapeHtml(budget)} daily budget</span>
      ${renderProgressBar(clampPct(latest.total_minutes, account.screen_goal_min))}`}
  </div>`;

  return {
    markup: layout(`<div class="grid ${categories.length ? "grid--cols-2" : "grid--cols-1"} gap--small w--full">
        ${totalCard(false)}${categories.length ? categoryPanel(categories, false) : noCategories}
      </div>${contextLabel}${trend}`, date, title),
    markup_half_horizontal: layout(`<div class="grid grid--cols-2 gap--small w--full">
      ${totalCard(true)}<div class="flex flex--col flex--center-y gap--xsmall">
        ${(facts.length ? facts : [`${budget} daily budget`]).map((fact) =>
          `<span class="label label--small">${escapeHtml(fact)}</span>`).join("")}
      </div></div>`, date, title),
    markup_half_vertical: layout(`${totalCard(true)}${categories.length ? categoryPanel(categories, true) : noCategories}`, date, title),
    markup_quadrant: layout(totalCard(true), date, title),
  };
}
