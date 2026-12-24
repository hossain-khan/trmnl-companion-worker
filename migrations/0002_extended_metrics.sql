-- Additive, backward-compatible extended Health Connect and Screen Time columns
-- All columns are nullable so existing rows and older Android clients remain unaffected.

ALTER TABLE health_daily ADD COLUMN hr_min_bpm INTEGER;
ALTER TABLE health_daily ADD COLUMN hr_max_bpm INTEGER;
ALTER TABLE health_daily ADD COLUMN hr_avg_bpm INTEGER;
ALTER TABLE health_daily ADD COLUMN distance_meters INTEGER;
ALTER TABLE health_daily ADD COLUMN total_calories_kcal INTEGER;
ALTER TABLE health_daily ADD COLUMN floors_climbed INTEGER;
ALTER TABLE health_daily ADD COLUMN spo2_percent REAL;
ALTER TABLE health_daily ADD COLUMN respiratory_rate_bpm REAL;

ALTER TABLE screen_time_daily ADD COLUMN notifications_count INTEGER;
ALTER TABLE screen_time_daily ADD COLUMN first_unlock_at TEXT;
ALTER TABLE screen_time_daily ADD COLUMN last_active_at TEXT;
