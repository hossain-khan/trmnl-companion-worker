-- TRMNL Companion Worker initial D1 schema
-- Foreign keys are enforced by D1; ON DELETE CASCADE ensures instant full wipe on /webhook/uninstalled.

CREATE TABLE IF NOT EXISTS accounts (
  id                TEXT PRIMARY KEY,              -- internal UUID (never exposed to Android)
  trmnl_user_uuid   TEXT UNIQUE,                   -- populated on POST /webhook/installed
  plugin_setting_id INTEGER,                       -- TRMNL plugin_setting_id for return redirect
  access_token_hash TEXT UNIQUE NOT NULL,          -- SHA-256 hex digest of TRMNL OAuth access_token (O(1) lookup)
  access_token_enc  TEXT NOT NULL,                 -- AES-256-GCM encrypted token (v1:<iv_b64>:<ct_b64>)
  display_mode      TEXT NOT NULL DEFAULT 'combined' CHECK (display_mode IN ('health', 'screen_time', 'combined')),
  step_goal         INTEGER NOT NULL DEFAULT 10000 CHECK (step_goal >= 500 AND step_goal <= 100000),
  sleep_goal_min    INTEGER NOT NULL DEFAULT 480 CHECK (sleep_goal_min >= 180 AND sleep_goal_min <= 960),
  screen_goal_min   INTEGER NOT NULL DEFAULT 180 CHECK (screen_goal_min >= 15 AND screen_goal_min <= 1440),
  timezone          TEXT NOT NULL DEFAULT 'UTC',
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pairing_codes (
  code_hash         TEXT PRIMARY KEY,              -- SHA-256 hex digest of normalized 8-char code
  account_id        TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at        INTEGER NOT NULL,              -- unix epoch seconds
  used_at           INTEGER                        -- unix epoch seconds, set atomically on exchange
);

CREATE INDEX IF NOT EXISTS idx_pairing_codes_account_id ON pairing_codes(account_id);
CREATE INDEX IF NOT EXISTS idx_pairing_codes_expires_at ON pairing_codes(expires_at);

CREATE TABLE IF NOT EXISTS devices (
  id                TEXT PRIMARY KEY,              -- device UUID
  account_id        TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  device_name       TEXT NOT NULL,                 -- e.g. "Pixel 9"
  token_hash        TEXT UNIQUE NOT NULL,          -- SHA-256 hex digest of opaque Bearer token
  last_sync_at      TEXT,
  last_sync_src     TEXT,
  created_at        TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_devices_account_id ON devices(account_id);

CREATE TABLE IF NOT EXISTS health_daily (
  account_id           TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  date                 TEXT NOT NULL,              -- YYYY-MM-DD in user's local timezone
  steps                INTEGER,
  active_calories_kcal INTEGER,
  sleep_total_min      INTEGER,
  sleep_awake_min      INTEGER,
  sleep_light_min      INTEGER,
  sleep_deep_min       INTEGER,
  sleep_rem_min        INTEGER,
  hr_resting_bpm       INTEGER,
  hr_peak_bpm          INTEGER,
  hrv_rmssd_ms         REAL,
  workouts_json        TEXT,                       -- compact JSON array
  updated_at           TEXT NOT NULL,
  PRIMARY KEY (account_id, date)
);

CREATE INDEX IF NOT EXISTS idx_health_daily_date ON health_daily(date);

CREATE TABLE IF NOT EXISTS screen_time_daily (
  account_id       TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  date             TEXT NOT NULL,                  -- YYYY-MM-DD in user's local timezone
  total_minutes    INTEGER NOT NULL,
  unlocks          INTEGER,
  categories_json  TEXT,                           -- [{"name":"Social","minutes":48},...]
  updated_at       TEXT NOT NULL,
  PRIMARY KEY (account_id, date)
);

CREATE INDEX IF NOT EXISTS idx_screen_time_daily_date ON screen_time_daily(date);

-- Fixed-window rate limit counters (supports both 60s IP windows and 3600s device windows)
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key       TEXT PRIMARY KEY,               -- e.g. "pair:<ip_hash>:<window>" or "sync:<device_id>:<window>"
  count            INTEGER NOT NULL,
  reset_at         INTEGER NOT NULL                -- unix epoch seconds
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits(reset_at);
