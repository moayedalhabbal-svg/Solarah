-- ═══════════════════════════════════════════════════════════════════════════
-- REPAIR_LIVE.sql: brings the live database in line with supabase/migrations.
--
-- STOP. READ THIS BEFORE YOU RUN ANYTHING.
--   1. BACK UP FIRST. Follow "Back up" in HANDOVER.md. Do not go on without a backup file.
--   2. Run DIAGNOSE_LIVE.sql and have its output REVIEWED against this file.
--      This file was written without seeing the live database. If the output shows
--      a table, a rule or a trigger that nobody expected, change this file first.
--   3. Then run this whole file at once in the Supabase SQL editor.
--
-- What to expect
--   * Everything happens in one transaction. If any line fails, nothing is changed.
--   * It is safe to run twice.
--   * No row and no column is deleted. All access rules on the tables below are
--     replaced, and tables the site no longer uses are closed to visitors.
--   * Every engineer is hidden until an administrator ticks both boxes again.
--
-- Do not edit REPAIR_LIVE.sql by hand. It is made from supabase/repair and
-- supabase/migrations with: node scripts/build-repair.mjs
-- ═══════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '10s';

-- ── Old access rules ───────────────────────────────────────────────────────
-- Their names in the live database are not known, so all of them go. The new ones
-- are made further down, inside the same transaction.
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
     where schemaname = 'public' and tablename in (
       'profiles', 'reports', 'waitlist', 'review_requests', 'engineer_applications', 'engineers', 'affiliate_clicks',
       'error_logs', 'email_logs', 'health_checks', 'rate_limits',
       'engineer_profiles', 'engineer_slots', 'bookings', 'settings', 'email_templates')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- ── Columns that older tables lack ─────────────────────────────────────────
alter table if exists public.reports
  add column if not exists design_inputs jsonb,
  add column if not exists assumptions_version text,
  add column if not exists ai_analysis text,
  add column if not exists lifetime_savings numeric;
alter table if exists public.engineers
  add column if not exists languages text[],
  add column if not exists licence_body text,
  add column if not exists profile_url text,
  -- False for every existing row. This is what hides the sample people of older versions.
  add column if not exists verified boolean not null default false,
  add column if not exists consented_at timestamptz;

-- ── Older defaults ─────────────────────────────────────────────────────────
do $$
begin
  if to_regclass('public.profiles') is not null then
    -- The trigger is made again below with a known text. It must not stop the next line.
    drop trigger if exists trg_prevent_role_self_change on public.profiles;
    update public.profiles set role = 'user' where role is null;
    update public.profiles set created_at = now() where created_at is null;
    alter table public.profiles alter column role set default 'user', alter column role set not null,
      alter column created_at set default now(), alter column created_at set not null;
    alter table public.profiles drop constraint if exists profiles_role_check;
    alter table public.profiles add constraint profiles_role_check check (role in ('user', 'engineer', 'admin'));
  end if;

  if to_regclass('public.engineers') is not null then
    update public.engineers set active = false where active is null;
    alter table public.engineers alter column active set default false, alter column active set not null;
    -- Older versions gave every new engineer a rating of 5 without a single review.
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'engineers' and column_name = 'rating') then
      alter table public.engineers alter column rating drop default;
    end if;
  end if;

  if to_regclass('public.reports') is not null then
    alter table public.reports alter column sector drop default, alter column currency drop default;
  end if;
  if to_regclass('public.email_logs') is not null then
    update public.email_logs set status = 'unknown' where status is null;
    alter table public.email_logs alter column status drop default, alter column status set not null;
  end if;
  if to_regclass('public.rate_limits') is not null then
    alter table public.rate_limits alter column request_count drop default;
  end if;
end $$;

-- Dates that older tables allowed to be empty.
do $$
declare c record;
begin
  for c in
    select table_name, column_name from information_schema.columns
     where table_schema = 'public' and is_nullable = 'YES' and (table_name, column_name) in (
       ('reports', 'created_at'), ('waitlist', 'joined_at'), ('engineers', 'created_at'), ('affiliate_clicks', 'clicked_at'),
       ('error_logs', 'occurred_at'), ('email_logs', 'sent_at'), ('health_checks', 'created_at'))
  loop
    execute format('update public.%I set %I = now() where %I is null', c.table_name, c.column_name, c.column_name);
    execute format('alter table public.%I alter column %I set default now(), alter column %I set not null', c.table_name, c.column_name, c.column_name);
  end loop;
end $$;

-- An older version of a function may return another type, and then it cannot be replaced in place.
drop function if exists public.consume_rate_limit(text, text, timestamptz, integer, integer);
drop function if exists public.admin_update_profile_role(uuid, text);
-- Not used any more. Bookings of invented engineers were made through the first one.
drop function if exists public.book_slot(text, date, text);
drop function if exists public.get_waitlist_count();

-- ═══ From here to the next double line: supabase/migrations, unchanged ══════
