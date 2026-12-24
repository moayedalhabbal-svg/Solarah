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

-- ──────── 20261224000100_accounts.sql ────────
-- Accounts: who a person is, who is an administrator, and how a role changes.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  role text not null default 'user' constraint profiles_role_check check (role in ('user', 'engineer', 'admin')),
  country text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- The one administrator check. It runs with its owner's rights, so reading
-- `profiles` here does not start the rules on `profiles` again. Without that,
-- a rule on `profiles` that asks `profiles` never ends (Postgres error 42P17).
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

-- The website asks through this name.
create or replace function public.check_is_admin() returns boolean
language sql stable set search_path = '' as $$ select public.is_admin(); $$;

-- Every new account gets a profile. The role always starts as 'user', whatever the sign-up form sent.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, left(new.raw_user_meta_data ->> 'full_name', 200), left(new.raw_user_meta_data ->> 'avatar_url', 1000))
  on conflict (id) do nothing;
  return new;
end;
$$;
create or replace trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Second lock on roles. The first is the list of columns a user may update, below.
-- Without a signed-in user the change comes from the SQL editor or the server key.
create or replace function public.prevent_role_self_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an administrator can change a role' using errcode = '42501';
  end if;
  return new;
end;
$$;
create or replace trigger trg_prevent_role_self_change before update on public.profiles
  for each row execute function public.prevent_role_self_change();

create or replace function public.admin_update_profile_role(p_user_id uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can change a role' using errcode = '42501';
  end if;
  update public.profiles set role = p_role where id = p_user_id;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;
end;
$$;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Admins read all profiles" on public.profiles
  for select to authenticated using ((select public.is_admin()));
create policy "Users update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke all on table public.profiles from public, anon, authenticated;
grant select, update (full_name, avatar_url, country) on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

revoke all on function public.is_admin(), public.check_is_admin(), public.handle_new_user(),
  public.prevent_role_self_change(), public.admin_update_profile_role(uuid, text) from public, anon, authenticated;
grant execute on function public.is_admin(), public.check_is_admin(),
  public.admin_update_profile_role(uuid, text) to authenticated;

-- ──────── 20261224000200_reports.sql ────────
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

-- ──────── 20261224000300_public_forms.sql ────────
-- What visitors may send without an account, and the engineers shown to them.

-- People who asked for an email about major changes. The table kept its first name.
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  name text not null constraint waitlist_name_length check (char_length(name) between 1 and 100),
  email text not null unique constraint waitlist_email_shape check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  country text constraint waitlist_country_length check (char_length(country) <= 80),
  joined_at timestamptz not null default now()
);

create table if not exists public.review_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  country text check (char_length(country) <= 80),
  project_type text not null check (project_type in ('home', 'business', 'factory', 'offgrid', 'other')),
  message text not null check (char_length(message) between 1 and 2000),
  design_inputs jsonb check (pg_column_size(design_inputs) <= 20000),
  consented_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'assigned', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.engineer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  country text not null check (char_length(country) between 1 and 80),
  qualification text not null check (char_length(qualification) between 1 and 300),
  licence text check (char_length(licence) <= 200),
  profile_url text check (char_length(profile_url) <= 300 and profile_url ~ '^https?://'),
  message text check (char_length(message) <= 2000),
  consented_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

-- A person is public only when an administrator checked them and they agreed to be listed.
create table if not exists public.engineers (
  id text primary key,
  name text not null,
  role text,
  region text,
  tags text[],
  languages text[],
  licence_body text,
  profile_url text constraint engineers_profile_url_shape check (profile_url ~ '^https?://'),
  active boolean not null default false,
  verified boolean not null default false,
  consented_at timestamptz,
  created_at timestamptz not null default now()
);

-- Which manufacturer links are opened. Nothing about the visitor is stored.
create table if not exists public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  product_id text not null constraint affiliate_clicks_product_id_length check (char_length(product_id) <= 200),
  product_name text constraint affiliate_clicks_product_name_length check (char_length(product_name) <= 200),
  supplier text constraint affiliate_clicks_supplier_length check (char_length(supplier) <= 200),
  clicked_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;
alter table public.review_requests enable row level security;
alter table public.engineer_applications enable row level security;
alter table public.engineers enable row level security;
alter table public.affiliate_clicks enable row level security;

-- At most 5 forms per email address per day, in each table.
create or replace function public.limit_public_form() returns trigger
language plpgsql security definer set search_path = '' as $$
declare recent integer;
begin
  execute format(
    'select count(*) from public.%I where lower(email) = lower($1) and created_at > now() - interval ''1 day''',
    tg_table_name
  ) into recent using new.email;
  if recent >= 5 then
    raise exception 'Too many requests from this email address today';
  end if;
  return new;
end;
$$;
create or replace trigger limit_review_requests before insert on public.review_requests
  for each row execute function public.limit_public_form();
create or replace trigger limit_engineer_applications before insert on public.engineer_applications
  for each row execute function public.limit_public_form();
revoke all on function public.limit_public_form() from public, anon, authenticated;

create policy "Anyone can ask for updates" on public.waitlist
  for insert to anon, authenticated with check (true);
create policy "Admins read the updates list" on public.waitlist
  for select to authenticated using ((select public.is_admin()));
create policy "Admins delete from the updates list" on public.waitlist
  for delete to authenticated using ((select public.is_admin()));

-- A form is sent as oneself or without a name attached, never as somebody else.
create policy "Anyone can ask for a review" on public.review_requests
  for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));
create policy "Users read their own requests" on public.review_requests
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins read all requests" on public.review_requests
  for select to authenticated using ((select public.is_admin()));
create policy "Admins update requests" on public.review_requests
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can apply as a reviewer" on public.engineer_applications
  for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));
create policy "Admins read applications" on public.engineer_applications
  for select to authenticated using ((select public.is_admin()));
create policy "Admins update applications" on public.engineer_applications
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can see checked engineers who agreed" on public.engineers
  for select to anon, authenticated using (active and verified and consented_at is not null);
create policy "Admins manage engineers" on public.engineers
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can count a click" on public.affiliate_clicks
  for insert to anon, authenticated with check (true);
create policy "Admins read clicks" on public.affiliate_clicks
  for select to authenticated using ((select public.is_admin()));
create policy "Admins delete clicks" on public.affiliate_clicks
  for delete to authenticated using ((select public.is_admin()));

-- Visitors may fill in only the form's own columns, so the date and the status cannot be forged.
revoke all on table public.waitlist, public.review_requests, public.engineer_applications,
  public.engineers, public.affiliate_clicks from public, anon, authenticated;
grant insert (name, email, country) on table public.waitlist to anon, authenticated;
grant insert (id, user_id, name, email, country, project_type, message, design_inputs, consented_at)
  on table public.review_requests to anon, authenticated;
grant insert (id, user_id, name, email, country, qualification, licence, profile_url, message, consented_at)
  on table public.engineer_applications to anon, authenticated;
grant insert (product_id, product_name, supplier) on table public.affiliate_clicks to anon, authenticated;
grant select on table public.engineers to anon;
grant select, insert, update, delete on table public.engineers to authenticated;
grant select, delete on table public.waitlist, public.affiliate_clicks to authenticated;
grant select, update (status) on table public.review_requests, public.engineer_applications to authenticated;
grant select, insert, update, delete on table public.waitlist, public.review_requests, public.engineer_applications,
  public.engineers, public.affiliate_clicks to service_role;

-- ──────── 20261224000400_operations.sql ────────
-- What the server and the administrator need to run the site.

create table if not exists public.error_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid constraint error_logs_user_id_fkey references public.profiles (id) on delete set null,
  error_type text constraint error_logs_type_length check (char_length(error_type) <= 200),
  message text constraint error_logs_message_length check (char_length(message) <= 2000),
  occurred_at timestamptz not null default now()
);

-- Written only by the send-email function.
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  email_type text not null,
  subject text,
  status text not null,
  sent_at timestamptz not null default now()
);

-- The admin health page writes one row here and deletes it again.
create table if not exists public.health_checks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- How often each visitor used a server function. Visitors are stored only as a hash.
create table if not exists public.rate_limits (
  scope text not null,
  subject_hash text not null,
  window_start timestamptz not null,
  request_count integer not null constraint rate_limits_request_count_check check (request_count > 0),
  primary key (scope, subject_hash, window_start)
);

alter table public.error_logs enable row level security;
alter table public.email_logs enable row level security;
alter table public.health_checks enable row level security;
alter table public.rate_limits enable row level security;  -- no rule: only the server reads it

-- Counts one request and says whether it is allowed.
create or replace function public.consume_rate_limit(
  p_scope text, p_subject_hash text, p_window_start timestamptz, p_window_seconds integer, p_limit integer
) returns table (allowed boolean, retry_after integer)
language plpgsql security definer set search_path = '' as $$
declare used integer;
begin
  if p_window_seconds < 1 or p_limit < 1 then
    raise exception 'Invalid rate limit';
  end if;
  insert into public.rate_limits as r (scope, subject_hash, window_start, request_count)
  values (p_scope, p_subject_hash, p_window_start, 1)
  on conflict (scope, subject_hash, window_start) do update set request_count = r.request_count + 1
  returning r.request_count into used;
  -- The longest window is a day, so older rows are of no use.
  if used = 1 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return query select used <= p_limit,
    greatest(1, ceil(extract(epoch from p_window_start + make_interval(secs => p_window_seconds) - clock_timestamp()))::integer);
end;
$$;
revoke all on function public.consume_rate_limit(text, text, timestamptz, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, timestamptz, integer, integer) to service_role;

create policy "Users log their own errors" on public.error_logs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Admins read errors" on public.error_logs
  for select to authenticated using ((select public.is_admin()));
create policy "Admins read the email log" on public.email_logs
  for select to authenticated using ((select public.is_admin()));
create policy "Admins run health checks" on public.health_checks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on table public.error_logs, public.email_logs, public.health_checks, public.rate_limits from public, anon, authenticated;
grant select, insert (user_id, error_type, message) on table public.error_logs to authenticated;
grant select on table public.email_logs to authenticated;
grant select, insert, delete on table public.health_checks to authenticated;
grant select, insert, update, delete on table public.error_logs, public.email_logs, public.health_checks, public.rate_limits to service_role;

-- ═══ End of supabase/migrations ═════════════════════════════════════════════

-- ── Accounts made while the sign-up trigger was missing ────────────────────
insert into public.profiles (id, full_name)
select id, left(raw_user_meta_data ->> 'full_name', 200) from auth.users
on conflict (id) do nothing;

-- ── Links and limits that older tables lack ────────────────────────────────
-- The admin pages show a report together with its owner's name. That needs a link
-- from the report to the profile. Older tables point to auth.users instead.
do $$
declare c record;
begin
  for c in
    select k.conname, k.conrelid::regclass as tab from pg_constraint k
      join pg_attribute a on a.attrelid = k.conrelid and k.conkey = array[a.attnum]
     where k.contype = 'f' and a.attname = 'user_id'
       and k.conrelid in ('public.reports'::regclass, 'public.error_logs'::regclass)
  loop
    execute format('alter table %s drop constraint %I', c.tab, c.conname);
  end loop;
end $$;
-- An error log of a deleted account stays, without the name.
update public.error_logs l set user_id = null
 where user_id is not null and not exists (select 1 from public.profiles p where p.id = l.user_id);
alter table public.error_logs add constraint error_logs_user_id_fkey foreign key (user_id) references public.profiles (id) on delete set null;
-- NOT VALID: old rows are left as they are, new rows must follow the rule.
alter table public.reports add constraint reports_user_id_fkey foreign key (user_id) references public.profiles (id) on delete cascade not valid;

do $$
declare c record;
begin
  for c in select * from (values
    ('reports', 'reports_design_inputs_size', 'pg_column_size(design_inputs) <= 400000'),
    ('waitlist', 'waitlist_name_length', 'char_length(name) between 1 and 100'),
    ('waitlist', 'waitlist_email_shape', 'char_length(email) <= 254 and email ~ ''^[^\s@]+@[^\s@]+\.[^\s@]+$'''),
    ('waitlist', 'waitlist_country_length', 'char_length(country) <= 80'),
    ('engineers', 'engineers_profile_url_shape', 'profile_url ~ ''^https?://'''),
    ('affiliate_clicks', 'affiliate_clicks_product_id_length', 'char_length(product_id) <= 200'),
    ('affiliate_clicks', 'affiliate_clicks_product_name_length', 'char_length(product_name) <= 200'),
    ('affiliate_clicks', 'affiliate_clicks_supplier_length', 'char_length(supplier) <= 200'),
    ('error_logs', 'error_logs_type_length', 'char_length(error_type) <= 200'),
    ('error_logs', 'error_logs_message_length', 'char_length(message) <= 2000')
  ) as rules (tab, rule, body)
  loop
    if not exists (select 1 from pg_constraint where conname = c.rule and conrelid = format('public.%I', c.tab)::regclass) then
      execute format('alter table public.%I add constraint %I check (%s) not valid', c.tab, c.rule, c.body);
    end if;
  end loop;
end $$;

-- ── Tables the site no longer uses ─────────────────────────────────────────
-- The rows stay, and you can still see them in the Supabase dashboard. The website cannot.
do $$
declare t text;
begin
  foreach t in array array['engineer_profiles', 'engineer_slots', 'bookings', 'settings', 'email_templates'] loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('revoke all on table public.%I from public, anon, authenticated', t);
    end if;
  end loop;
end $$;

-- ── Last check before anything is kept ─────────────────────────────────────
-- Reads every table as a signed-in stranger. An endless rule or an open table
-- stops the script here, and then nothing has changed.
do $$
declare t text; seen bigint;
begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}', true);
  foreach t in array array['profiles', 'reports', 'waitlist', 'review_requests', 'engineer_applications', 'engineers',
    'affiliate_clicks', 'error_logs', 'email_logs', 'health_checks'] loop
    set local role authenticated;
    execute format('select count(*) from public.%I', t) into seen;
    reset role;
    if seen > 0 and t <> 'engineers' then
      raise exception 'Stopped: a stranger could read % rows of %. Nothing was changed.', seen, t;
    end if;
  end loop;
  perform set_config('request.jwt.claims', '', true);
end $$;

commit;

-- The API keeps a copy of the table list. This tells it to look again.
notify pgrst, 'reload schema';

select 'REPAIR FINISHED. Now run DIAGNOSE_LIVE.sql again: every line of block 1 should say ok.' as result;
