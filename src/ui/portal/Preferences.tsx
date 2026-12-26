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
  return `${h}h ${m}m`;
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

        <div class="field-grid">
          <div class="field">
            <label htmlFor="step_goal">Daily Step Goal</label>
            <input
              id="step_goal"
              name="step_goal"
              type="number"
              inputmode="numeric"
              min="500"
              max="100000"
              value={account.step_goal}
              required
            />
          </div>
          <div class="field">
            <label htmlFor="sleep_goal_min">Sleep Goal (min)</label>
            <input
              id="sleep_goal_min"
              name="sleep_goal_min"
              type="number"
              inputmode="numeric"
              min="180"
              max="960"
              value={account.sleep_goal_min}
              aria-describedby="sleep-hint"
              required
            />
            <span id="sleep-hint" class="hint tnum">
              {account.sleep_goal_min} min ={" "}
              {formatHoursMinutes(account.sleep_goal_min)}
            </span>
          </div>
          <div class="field">
            <label htmlFor="screen_goal_min">Screen Budget (min)</label>
            <input
              id="screen_goal_min"
              name="screen_goal_min"
              type="number"
              inputmode="numeric"
              min="15"
              max="1440"
              value={account.screen_goal_min}
              aria-describedby="screen-hint"
              required
            />
            <span id="screen-hint" class="hint tnum">
              {account.screen_goal_min} min ={" "}
              {formatHoursMinutes(account.screen_goal_min)}
            </span>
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
