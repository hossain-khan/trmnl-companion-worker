ALTER TABLE accounts
  ADD COLUMN dashboard_style TEXT NOT NULL DEFAULT 'daily_goals'
  CHECK (dashboard_style IN ('daily_goals', 'screen_time_breakdown'));
