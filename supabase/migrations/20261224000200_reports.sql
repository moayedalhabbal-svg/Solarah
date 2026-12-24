-- Designs that signed-in users saved.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid constraint reports_user_id_fkey references public.profiles (id) on delete cascade,
  sector text,
  region text,
  city text,
  daily_kwh numeric,
  system_kw numeric,
  panel_count integer,
  inverter_kw numeric,
  battery_kwh numeric,
  system_cost numeric,
  annual_savings numeric,
  payback_years numeric,
  lifetime_savings numeric,  -- only in reports from before version 3
  co2_tonnes numeric,
  currency text,
  ai_analysis text,          -- only in reports from before version 3
  -- A year of hourly meter readings takes about 150 kB.
  design_inputs jsonb constraint reports_design_inputs_size check (pg_column_size(design_inputs) <= 400000),
  assumptions_version text,
  created_at timestamptz not null default now()
);
create index if not exists reports_user_id_idx on public.reports (user_id);
alter table public.reports enable row level security;

create policy "Users read their own reports" on public.reports
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users save their own reports" on public.reports
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users delete their own reports" on public.reports
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "Admins read all reports" on public.reports
  for select to authenticated using ((select public.is_admin()));

revoke all on table public.reports from public, anon, authenticated;
grant select, insert, delete on table public.reports to authenticated;
grant select, insert, update, delete on table public.reports to service_role;
