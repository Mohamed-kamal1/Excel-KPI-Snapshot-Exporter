/*
# Create dashboard templates and report schedules tables

This migration sets up persistence for the Visual Excel Chart & KPI Snapshot Exporter.
The app is single-tenant (no sign-in), so all policies allow anon + authenticated
access since the data is intentionally shared/public.

1. New Tables
- `dashboard_templates`: saved chart configurations and KPI card layouts.
  - `id` (uuid, primary key)
  - `name` (text, not null) — user-given template name
  - `description` (text) — optional description
  - `config` (jsonb, not null) — full dashboard config (kpis, charts, column mappings, theme)
  - `is_favorite` (boolean, default false) — marks favorite templates
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now)
- `report_schedules`: recurring email export schedules.
  - `id` (uuid, primary key)
  - `name` (text, not null) — schedule name
  - `frequency` (text, not null) — 'daily' | 'weekly' | 'monthly'
  - `recipient_email` (text, not null) — destination email
  - `day_of_week` (integer) — 0-6 for weekly schedules
  - `day_of_month` (integer) — 1-31 for monthly schedules
  - `time_of_day` (text, not null) — HH:MM 24h format
  - `template_id` (uuid) — optional reference to a saved template
  - `is_active` (boolean, default true)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())
- `schedule_runs`: status history log for scheduled report runs.
  - `id` (uuid, primary key)
  - `schedule_id` (uuid, references report_schedules on delete cascade)
  - `status` (text, not null) — 'success' | 'failed' | 'pending'
  - `run_at` (timestamptz, not null) — when the run executed
  - `message` (text) — optional status message / error detail
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on all three tables.
- Allow anon + authenticated full CRUD because this is a single-tenant shared app.
- `USING (true)` is intentional and documented: the data is public/shared with no sign-in.

3. Indexes
- Index on report_schedules.is_active for filtering active schedules.
- Index on schedule_runs.schedule_id for joining run history.
- Index on dashboard_templates.is_favorite for filtering favorites.
*/

CREATE TABLE IF NOT EXISTS dashboard_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  config jsonb NOT NULL,
  is_favorite boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE dashboard_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_templates" ON dashboard_templates;
CREATE POLICY "anon_select_templates" ON dashboard_templates FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_templates" ON dashboard_templates;
CREATE POLICY "anon_insert_templates" ON dashboard_templates FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_templates" ON dashboard_templates;
CREATE POLICY "anon_update_templates" ON dashboard_templates FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_templates" ON dashboard_templates;
CREATE POLICY "anon_delete_templates" ON dashboard_templates FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_dashboard_templates_favorite ON dashboard_templates(is_favorite);

CREATE TABLE IF NOT EXISTS report_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  recipient_email text NOT NULL,
  day_of_week integer,
  day_of_month integer,
  time_of_day text NOT NULL,
  template_id uuid REFERENCES dashboard_templates(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE report_schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_schedules" ON report_schedules;
CREATE POLICY "anon_select_schedules" ON report_schedules FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_schedules" ON report_schedules;
CREATE POLICY "anon_insert_schedules" ON report_schedules FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_schedules" ON report_schedules;
CREATE POLICY "anon_update_schedules" ON report_schedules FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_schedules" ON report_schedules;
CREATE POLICY "anon_delete_schedules" ON report_schedules FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_report_schedules_active ON report_schedules(is_active);

CREATE TABLE IF NOT EXISTS schedule_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL REFERENCES report_schedules(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('success', 'failed', 'pending')),
  run_at timestamptz NOT NULL,
  message text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE schedule_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_runs" ON schedule_runs;
CREATE POLICY "anon_select_runs" ON schedule_runs FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_runs" ON schedule_runs;
CREATE POLICY "anon_insert_runs" ON schedule_runs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_runs" ON schedule_runs;
CREATE POLICY "anon_delete_runs" ON schedule_runs FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_schedule_runs_schedule_id ON schedule_runs(schedule_id);
