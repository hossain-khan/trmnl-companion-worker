import type { AccountRow } from "../repositories/accounts.js";
import type { HealthDailyRow } from "../repositories/health.js";
import type { ScreenTimeDailyRow } from "../repositories/screen-time.js";
import type { DashboardStyle } from "../schemas/portal.js";
import { renderCombinedViews } from "./combined.js";
import { renderEmptyViews } from "./empty.js";
import { renderHealthViews } from "./health.js";
import type { TrmnlMarkupBundle } from "./layout.js";
import { renderScreenTimeViews } from "./screen-time.js";

export type PreviewScenarioId =
  | "empty"
  | "health"
  | "health_no_sleep_stages"
  | "screen_time"
  | "screen_time_no_categories"
  | "over_budget"
  | "combined"
  | "combined_screen_only"
  | "combined_health_only"
  | "combined_no_categories"
  | "sparse";

const SAMPLE_ACCOUNT: AccountRow = {
  id: "dev-preview-account",
  trmnl_user_uuid: "00000000-0000-4000-8000-000000000000",
  plugin_setting_id: 0,
  access_token_hash: "dev",
  access_token_enc: "dev",
  display_mode: "combined",
  dashboard_style: "daily_goals",
  step_goal: 10000,
  sleep_goal_min: 480,
  screen_goal_min: 180,
  timezone: "America/New_York",
  created_at: "2026-12-23T00:00:00Z",
  updated_at: "2026-12-23T21:00:00Z",
};

const EMPTY_HEALTH_EXT = {
  total_calories_kcal: null,
  distance_meters: null,
  floors_climbed: null,
  hr_min_bpm: null,
  hr_max_bpm: null,
  hr_avg_bpm: null,
  spo2_percent: null,
  respiratory_rate_bpm: null,
} as const;

const EMPTY_SCREEN_EXT = {
  notifications_count: null,
  first_unlock_at: null,
  last_active_at: null,
} as const;

const SAMPLE_HEALTH_ROWS: HealthDailyRow[] = [
  { ...EMPTY_HEALTH_EXT, account_id: "dev", date: "2026-12-17", steps: 9100, active_calories_kcal: 420, sleep_total_min: 445, sleep_awake_min: 20, sleep_light_min: 215, sleep_deep_min: 100, sleep_rem_min: 110, hr_resting_bpm: 59, hr_peak_bpm: 142, hrv_rmssd_ms: 50, workouts_json: null, updated_at: "2026-12-17T22:00:00Z" },
  { ...EMPTY_HEALTH_EXT, account_id: "dev", date: "2026-12-18", steps: 10250, active_calories_kcal: 510, sleep_total_min: 460, sleep_awake_min: 18, sleep_light_min: 220, sleep_deep_min: 112, sleep_rem_min: 110, hr_resting_bpm: 57, hr_peak_bpm: 155, hrv_rmssd_ms: 54, workouts_json: null, updated_at: "2026-12-18T22:00:00Z" },
  { ...EMPTY_HEALTH_EXT, account_id: "dev", date: "2026-12-19", steps: 7400, active_calories_kcal: 360, sleep_total_min: 410, sleep_awake_min: 30, sleep_light_min: 200, sleep_deep_min: 85, sleep_rem_min: 95, hr_resting_bpm: 60, hr_peak_bpm: 130, hrv_rmssd_ms: 48, workouts_json: null, updated_at: "2026-12-19T22:00:00Z" },
  { ...EMPTY_HEALTH_EXT, account_id: "dev", date: "2026-12-20", steps: 11020, active_calories_kcal: 540, sleep_total_min: 485, sleep_awake_min: 15, sleep_light_min: 230, sleep_deep_min: 120, sleep_rem_min: 120, hr_resting_bpm: 56, hr_peak_bpm: 162, hrv_rmssd_ms: 58, workouts_json: null, updated_at: "2026-12-20T22:00:00Z" },
  { ...EMPTY_HEALTH_EXT, account_id: "dev", date: "2026-12-21", steps: 6800, active_calories_kcal: 330, sleep_total_min: 430, sleep_awake_min: 22, sleep_light_min: 210, sleep_deep_min: 98, sleep_rem_min: 100, hr_resting_bpm: 59, hr_peak_bpm: 128, hrv_rmssd_ms: 51, workouts_json: null, updated_at: "2026-12-21T22:00:00Z" },
  { ...EMPTY_HEALTH_EXT, account_id: "dev", date: "2026-12-22", steps: 9540, active_calories_kcal: 470, sleep_total_min: 452, sleep_awake_min: 21, sleep_light_min: 218, sleep_deep_min: 105, sleep_rem_min: 108, hr_resting_bpm: 58, hr_peak_bpm: 149, hrv_rmssd_ms: 53, workouts_json: null, updated_at: "2026-12-22T22:00:00Z" },
  {
    account_id: "dev",
    date: "2026-12-23",
    steps: 8420,
    active_calories_kcal: 465,
    total_calories_kcal: 2180,
    distance_meters: 6420,
    floors_climbed: 14,
    sleep_total_min: 438,
    sleep_awake_min: 24,
    sleep_light_min: 212,
    sleep_deep_min: 96,
    sleep_rem_min: 106,
    hr_resting_bpm: 58,
    hr_min_bpm: 51,
    hr_max_bpm: 146,
    hr_avg_bpm: 68,
    hr_peak_bpm: 146,
    hrv_rmssd_ms: 52,
    spo2_percent: 97.2,
    respiratory_rate_bpm: 14.5,
    workouts_json: JSON.stringify([
      { type: "running", durationMinutes: 35, caloriesKcal: 340, distanceMeters: 5200 },
      { type: "strength", durationMinutes: 25, caloriesKcal: 160 },
    ]),
    updated_at: "2026-12-23T21:00:00Z",
  },
];

const SAMPLE_SCREEN_ROWS: ScreenTimeDailyRow[] = [
  { ...EMPTY_SCREEN_EXT, account_id: "dev", date: "2026-12-17", total_minutes: 185, unlocks: 42, categories_json: null, updated_at: "2026-12-17T22:00:00Z" },
  { ...EMPTY_SCREEN_EXT, account_id: "dev", date: "2026-12-18", total_minutes: 160, unlocks: 38, categories_json: null, updated_at: "2026-12-18T22:00:00Z" },
  { ...EMPTY_SCREEN_EXT, account_id: "dev", date: "2026-12-19", total_minutes: 128, unlocks: 29, categories_json: null, updated_at: "2026-12-19T22:00:00Z" },
  { ...EMPTY_SCREEN_EXT, account_id: "dev", date: "2026-12-20", total_minutes: 210, unlocks: 51, categories_json: null, updated_at: "2026-12-20T22:00:00Z" },
  { ...EMPTY_SCREEN_EXT, account_id: "dev", date: "2026-12-21", total_minutes: 149, unlocks: 36, categories_json: null, updated_at: "2026-12-21T22:00:00Z" },
  { ...EMPTY_SCREEN_EXT, account_id: "dev", date: "2026-12-22", total_minutes: 133, unlocks: 31, categories_json: null, updated_at: "2026-12-22T22:00:00Z" },
  {
    account_id: "dev",
    date: "2026-12-23",
    total_minutes: 142,
    unlocks: 34,
    notifications_count: 68,
    first_unlock_at: "2026-12-23T07:12:00-05:00",
    last_active_at: "2026-12-23T21:44:00-05:00",
    categories_json: JSON.stringify([
      { name: "Social", minutes: 48 },
      { name: "Video", minutes: 36 },
      { name: "Productivity", minutes: 31 },
      { name: "Other", minutes: 27 },
    ]),
    updated_at: "2026-12-23T21:00:00Z",
  },
];

const SPARSE_HEALTH_ROWS: HealthDailyRow[] = [
  {
    ...EMPTY_HEALTH_EXT,
    account_id: "dev",
    date: "2026-12-23",
    steps: 11250,
    active_calories_kcal: null,
    sleep_total_min: null,
    sleep_awake_min: null,
    sleep_light_min: null,
    sleep_deep_min: null,
    sleep_rem_min: null,
    hr_resting_bpm: null,
    hr_peak_bpm: null,
    hrv_rmssd_ms: null,
    workouts_json: null,
    updated_at: "2026-12-23T21:00:00Z",
  },
];

const SPARSE_SCREEN_ROWS: ScreenTimeDailyRow[] = [
  {
    ...EMPTY_SCREEN_EXT,
    account_id: "dev",
    date: "2026-12-23",
    total_minutes: 225,
    unlocks: null,
    categories_json: null,
    updated_at: "2026-12-23T21:00:00Z",
  },
];

const SAMPLE_HEALTH_NO_STAGES_ROWS: HealthDailyRow[] = SAMPLE_HEALTH_ROWS.map((row) => ({
  ...row,
  sleep_awake_min: null,
  sleep_light_min: null,
  sleep_deep_min: null,
  sleep_rem_min: null,
}));

const SAMPLE_SCREEN_NO_CATS_ROWS: ScreenTimeDailyRow[] = SAMPLE_SCREEN_ROWS.map((row) => ({
  ...row,
  categories_json: null,
}));

const SAMPLE_OVER_BUDGET_SCREEN_ROWS: ScreenTimeDailyRow[] = SAMPLE_SCREEN_ROWS.map((row, idx) =>
  idx === SAMPLE_SCREEN_ROWS.length - 1
    ? {
        ...row,
        total_minutes: 235,
        unlocks: 54,
        notifications_count: 112,
        categories_json: JSON.stringify([
          { name: "Social", minutes: 92 },
          { name: "Video", minutes: 68 },
          { name: "Productivity", minutes: 43 },
          { name: "Other", minutes: 32 },
        ]),
      }
    : { ...row, total_minutes: row.total_minutes + 45 },
);

export function renderPreviewScenario(
  scenario: PreviewScenarioId = "combined",
  dashboardStyle: DashboardStyle = "daily_goals",
): TrmnlMarkupBundle {
  const combinedAccount = { ...SAMPLE_ACCOUNT, dashboard_style: dashboardStyle };
  switch (scenario) {
    case "empty":
      return renderEmptyViews();
    case "health":
      return renderHealthViews({ ...SAMPLE_ACCOUNT, display_mode: "health" }, SAMPLE_HEALTH_ROWS);
    case "health_no_sleep_stages":
      return renderHealthViews(
        { ...SAMPLE_ACCOUNT, display_mode: "health" },
        SAMPLE_HEALTH_NO_STAGES_ROWS,
      );
    case "screen_time":
      return renderScreenTimeViews(
        { ...SAMPLE_ACCOUNT, display_mode: "screen_time" },
        SAMPLE_SCREEN_ROWS,
      );
    case "screen_time_no_categories":
      return renderScreenTimeViews(
        { ...SAMPLE_ACCOUNT, display_mode: "screen_time" },
        SAMPLE_SCREEN_NO_CATS_ROWS,
      );
    case "over_budget":
      return renderCombinedViews(
        combinedAccount,
        SAMPLE_HEALTH_ROWS,
        SAMPLE_OVER_BUDGET_SCREEN_ROWS,
      );
    case "sparse":
      return renderCombinedViews(combinedAccount, SPARSE_HEALTH_ROWS, SPARSE_SCREEN_ROWS);
    case "combined_screen_only":
      return renderCombinedViews(combinedAccount, [], SAMPLE_SCREEN_ROWS);
    case "combined_health_only":
      return renderCombinedViews(combinedAccount, SAMPLE_HEALTH_ROWS, []);
    case "combined_no_categories":
      return renderCombinedViews(combinedAccount, SAMPLE_HEALTH_ROWS, SAMPLE_SCREEN_NO_CATS_ROWS);
    case "combined":
    default:
      return renderCombinedViews(combinedAccount, SAMPLE_HEALTH_ROWS, SAMPLE_SCREEN_ROWS);
  }
}
