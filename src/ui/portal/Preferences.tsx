import type { AccountRow } from "../../repositories/accounts.js";
import { Icon } from "../components/Branding.js";

const DASHBOARD_OPTIONS = [
  {
    value: "daily_goals",
    title: "Daily Goals",
    description: "Steps, sleep, and screen budget at a glance.",
    preview: (
      <>
        {" "}
        <rect x="8" y="9" width="26" height="34" rx="3" fill="none" />
        <rect x="37" y="9" width="26" height="34" rx="3" fill="none" />
        <rect x="66" y="9" width="26" height="34" rx="3" fill="none" />
        <path
          d="M16 20h10m19 0h10m19 0h10M13 33h16m13 0h16m13 0h16"
          strokeWidth="2"
        />{" "}
      </>
    ),
  },
  {
    value: "screen_time_breakdown",
    title: "Screen Time Breakdown",
    description: "Screen time and app categories up front.",
    preview: (
      <>
        {" "}
        <rect x="8" y="9" width="39" height="34" rx="3" fill="currentColor" />
        <path
          class="dashboard-preview-cutout"
          d="M17 22h21m-16 9h11"
          strokeWidth="2"
        />
        <rect x="51" y="9" width="41" height="34" rx="3" fill="none" />
        <path d="M57 20h28m-28 7h23m-23 7h16" strokeWidth="2" />{" "}
      </>
    ),
  },
] as const;

function formatHoursMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatStepGoal(steps: number): string {
  return `${Math.round(steps).toLocaleString("en-US")} steps`;
}

export function Preferences({ account }: { account: AccountRow }) {
  // portal-preferences.js finds the feedback and form by ID and serializes the named fields.
  return (
    <section class="card" aria-labelledby="prefs-heading">
      <div class="preferences-header">
        <div class="card-head">
          <div class="icon-plate plate-sand">
            <Icon name="sliders" />
          </div>
          <div class="card-head-text">
            <h2 id="prefs-heading">Display Preferences &amp; Goals</h2>
            <p>Saved settings apply on the next TRMNL refresh.</p>
          </div>
        </div>
        <div id="preferences-feedback" class="preferences-feedback" hidden>
          {/* The script reveals feedback and hides the manual Save button once autosave is active. */}
          <div
            id="preferences-status"
            class="preferences-status"
            role="status"
            aria-atomic="true"
          >
            <span class="preferences-badge">
              <span class="preferences-icon" data-icon="neutral">
                <Icon name="sync" />
              </span>
              <span class="preferences-icon" data-icon="saved">
                <Icon name="checkCircle" />
              </span>
              <span class="preferences-icon" data-icon="error">
                <Icon name="alertCircle" />
              </span>
              <span id="preferences-status-label"></span>
            </span>
            <span id="preferences-status-detail" class="hint" hidden></span>
          </div>
          <button
            id="retry-preferences"
            type="submit"
            form="display-preferences"
            class="btn btn-outline btn-sm"
            hidden
          >
            Retry
          </button>
        </div>
      </div>
      <form
        id="display-preferences"
        method="post"
        action="/portal/settings"
        aria-labelledby="prefs-heading"
      >
        <div class="field">
          <label htmlFor="display_mode">Display Mode</label>
          <select id="display_mode" name="display_mode">
            <option
              value="combined"
              selected={account.display_mode === "combined"}
            >
              Combined Wellness (Health + Screen Time)
            </option>
            <option value="health" selected={account.display_mode === "health"}>
              Health Connect Only
            </option>
            <option
              value="screen_time"
              selected={account.display_mode === "screen_time"}
            >
              Screen Time Only
            </option>
          </select>
        </div>

        <fieldset
          class="dashboard-picker"
          aria-describedby="dashboard-style-hint"
        >
          <legend>Combined Dashboard Style</legend>
          <p id="dashboard-style-hint" class="hint">
            Applies to Combined Wellness. Your choice is saved when you switch
            display modes.
          </p>
          <div class="field-grid">
            {DASHBOARD_OPTIONS.map((option) => (
              <label class="dashboard-option">
                <input
                  type="radio"
                  name="dashboard_style"
                  value={option.value}
                  checked={account.dashboard_style === option.value}
                />
                <span class="dashboard-option-content">
                  <svg
                    viewBox="0 0 100 52"
                    fill="none"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    {option.preview}
                  </svg>
                  <strong>{option.title}</strong>
                  <span class="hint">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div class="goal-list">
          <div class="goal-slider">
            <div class="goal-slider-head">
              <label htmlFor="step_goal">Daily Step Goal</label>
              <output id="step-value" htmlFor="step_goal" class="goal-value tnum">
                {formatStepGoal(account.step_goal)}
              </output>
            </div>
            <input
              id="step_goal"
              name="step_goal"
              type="range"
              min={Math.min(1000, account.step_goal)}
              max={Math.max(25000, account.step_goal)}
              step={account.step_goal % 500 === 0 ? 500 : 1}
              value={account.step_goal}
              aria-describedby="step-bounds"
            />
            <div id="step-bounds" class="goal-bounds hint tnum" aria-hidden="true">
              <span>{Math.min(1000, account.step_goal).toLocaleString("en-US")}</span>
              <span>{Math.max(25000, account.step_goal).toLocaleString("en-US")}</span>
            </div>
          </div>

          <div class="goal-slider">
            <div class="goal-slider-head">
              <label htmlFor="sleep_goal_min">Sleep Goal</label>
              <output id="sleep-value" htmlFor="sleep_goal_min" class="goal-value tnum">
                {formatHoursMinutes(account.sleep_goal_min)}
              </output>
            </div>
            <input
              id="sleep_goal_min"
              name="sleep_goal_min"
              type="range"
              min={Math.min(240, account.sleep_goal_min)}
              max={Math.max(720, account.sleep_goal_min)}
              step={account.sleep_goal_min % 15 === 0 ? 15 : 1}
              value={account.sleep_goal_min}
              aria-describedby="sleep-bounds"
            />
            <div id="sleep-bounds" class="goal-bounds hint tnum" aria-hidden="true">
              <span>{formatHoursMinutes(Math.min(240, account.sleep_goal_min))}</span>
              <span>{formatHoursMinutes(Math.max(720, account.sleep_goal_min))}</span>
            </div>
          </div>

          <div class="goal-slider">
            <div class="goal-slider-head">
              <label htmlFor="screen_goal_min">Screen Budget</label>
              <output id="screen-value" htmlFor="screen_goal_min" class="goal-value tnum">
                {formatHoursMinutes(account.screen_goal_min)}
              </output>
            </div>
            <input
              id="screen_goal_min"
              name="screen_goal_min"
              type="range"
              min={Math.min(30, account.screen_goal_min)}
              max={Math.max(480, account.screen_goal_min)}
              step={account.screen_goal_min % 15 === 0 ? 15 : 1}
              value={account.screen_goal_min}
              aria-describedby="screen-bounds"
            />
            <div id="screen-bounds" class="goal-bounds hint tnum" aria-hidden="true">
              <span>{formatHoursMinutes(Math.min(30, account.screen_goal_min))}</span>
              <span>{formatHoursMinutes(Math.max(480, account.screen_goal_min))}</span>
            </div>
          </div>
        </div>

        <div class="actions">
          <button id="save-preferences" type="submit" class="btn btn-outline">
            Save Settings
          </button>
        </div>
      </form>
      <p class="hint">
        Saved account timezone: <code>{account.timezone}</code>
      </p>
    </section>
  );
}
