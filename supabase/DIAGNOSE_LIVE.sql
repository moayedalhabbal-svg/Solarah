-- ═══════════════════════════════════════════════════════════════════════════
-- DIAGNOSE_LIVE.sql: shows how the live database is set up. It only reads.
--
-- How to use it
--   1. Open the Supabase SQL editor and paste this file.
--   2. Select ONE block with the mouse and press Run. The editor shows only the
--      last result, so running everything at once would hide the other blocks.
--   3. Save each result (Export, CSV) as block-1.csv, block-2.csv and so on.
--   4. Compare it with the "Expected" text above the block.
--
-- Do this before REPAIR_LIVE.sql, and once more after it.
-- The results can show how the site is protected. Do not post them in public.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── BLOCK 1: overall answer ────────────────────────────────────────────────
-- Expected after the repair: "ok" in every line.
-- Before the repair: every line that is not ok is something the repair has to fix.
with wanted(kind, name) as (values
  ('table', 'profiles'), ('table', 'reports'), ('table', 'waitlist'), ('table', 'review_requests'),
  ('table', 'engineer_applications'), ('table', 'engineers'), ('table', 'affiliate_clicks'),
  ('table', 'error_logs'), ('table', 'email_logs'), ('table', 'health_checks'), ('table', 'rate_limits'),
  ('function', 'is_admin'), ('function', 'check_is_admin'), ('function', 'handle_new_user'),
  ('function', 'prevent_role_self_change'), ('function', 'admin_update_profile_role'),
  ('function', 'limit_public_form'), ('function', 'consume_rate_limit'),
  ('trigger', 'on_auth_user_created'), ('trigger', 'trg_prevent_role_self_change'),
  ('trigger', 'limit_review_requests'), ('trigger', 'limit_engineer_applications'))
select w.kind, w.name, case
    when w.kind = 'table' and c.oid is null then 'MISSING'
    when w.kind = 'table' and not c.relrowsecurity then 'PROBLEM: access rules are switched off'
    when w.kind = 'function' and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = w.name) then 'MISSING'
    when w.kind = 'function' and exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = w.name
      and p.prosecdef and not coalesce(array_to_string(p.proconfig, ',') like '%search_path=%', false)) then 'PROBLEM: search_path is not fixed'
    when w.kind = 'trigger' and not exists (select 1 from pg_trigger t where t.tgname = w.name and t.tgenabled <> 'D') then 'MISSING'
    else 'ok' end as state
  from wanted w left join pg_class c on w.kind = 'table' and c.relnamespace = 'public'::regnamespace and c.relname = w.name and c.relkind = 'r'
union all
select 'rule', p.tablename || ': ' || p.policyname, 'PROBLEM: a rule on profiles reads profiles, which never ends'
  from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles' and coalesce(p.qual, '') || coalesce(p.with_check, '') ~* 'from\s+\(*(public\.)?profiles'
union all
select 'rule', p.tablename || ': ' || p.policyname, 'PROBLEM: reads auth.users, which visitors may not'
  from pg_policies p where p.schemaname = 'public' and coalesce(p.qual, '') || coalesce(p.with_check, '') ~* 'auth\.users'
union all
select 'grant', 'profiles.role', case when has_column_privilege('authenticated', c.oid, 'role', 'UPDATE') then 'PROBLEM: a user may write their own role' else 'ok' end
  from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname = 'profiles'
union all
select 'data', 'accounts without a profile', case when count(*) = 0 then 'ok' else 'PROBLEM: ' || count(*) end
  from auth.users u where not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname = 'profiles')
     or u.id::text not in (select x.id::text from public.profiles x)
order by 3 desc, 1, 2;


-- ── BLOCK 2: tables ────────────────────────────────────────────────────────
-- Expected: the 11 tables of block 1, each with rls_on = true.
-- These five may exist too. The site no longer uses them, and the repair closes them:
-- engineer_profiles, engineer_slots, bookings, settings, email_templates.
-- Any other table: find out what it is for before the repair. The repair does not touch it.
select c.relname as table_name, c.relrowsecurity as rls_on, c.reltuples::bigint as rows_about,
       (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as rules
  from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm') order by 1;


-- ── BLOCK 3: columns ───────────────────────────────────────────────────────
-- Expected: as in supabase/migrations. Older tables may have extra columns, and that is fine.
-- Look for: a column that is NOT NULL, has no default and is not in the migrations.
-- It would stop new rows from being saved.
select table_name, column_name, data_type, is_nullable, column_default
  from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position;


-- ── BLOCK 4: access rules ──────────────────────────────────────────────────
-- Expected after the repair: 26 rules on the 11 tables, none on the five old ones.
-- rate_limits has none on purpose: only the server may use it.
-- Before the repair, a rule on profiles whose text contains "FROM profiles" explains error 42P17.
select tablename, policyname, cmd, roles, qual as may_see, with_check as may_write
  from pg_policies where schemaname = 'public' order by tablename, policyname;


-- ── BLOCK 5: functions ─────────────────────────────────────────────────────
-- Expected after the repair: 7 functions. runs_as_owner is true for all except
-- check_is_admin and prevent_role_self_change. settings says search_path="" for all.
-- Before the repair, book_slot and get_waitlist_count may be here. The repair removes them.
-- Any other function: read its text before the repair, above all if runs_as_owner is true.
select p.proname as function_name, pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as runs_as_owner, array_to_string(p.proconfig, ', ') as settings,
       has_function_privilege('anon', p.oid, 'EXECUTE') as visitor_may_run,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as user_may_run,
       p.prosrc as text
  from pg_proc p where p.pronamespace = 'public'::regnamespace order by 1;


-- ── BLOCK 6: triggers ──────────────────────────────────────────────────────
-- Expected after the repair: 4 triggers, on auth.users, profiles, review_requests and
-- engineer_applications. Only ONE may be on auth.users. A second one there can stop every sign-up.
-- trg_prevent_role_self_change may already exist. The repair replaces it with a known version.
select t.tgrelid::regclass::text as table_name, t.tgname as trigger_name, t.tgfoid::regproc::text as runs, t.tgenabled <> 'D' as is_on
  from pg_trigger t join pg_class c on c.oid = t.tgrelid
 where not t.tgisinternal and (c.relnamespace = 'public'::regnamespace or t.tgrelid::regclass::text = 'auth.users') order by 1, 2;


-- ── BLOCK 7: what the API may do, by table ─────────────────────────────────
-- Expected after the repair:
--   anon           only SELECT on engineers
--   authenticated  engineers all four, reports SELECT INSERT DELETE, health_checks SELECT INSERT DELETE,
--                  waitlist and affiliate_clicks SELECT DELETE, all others SELECT, rate_limits nothing
--   service_role   all four on every table of block 1
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as may
  from information_schema.role_table_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated', 'service_role', 'PUBLIC')
 group by 1, 2 order by 1, 2;


-- ── BLOCK 8: what the API may write, by column ─────────────────────────────
-- Expected after the repair: anon may INSERT only the fields of the public forms, and
-- authenticated may UPDATE on profiles only avatar_url, country and full_name.
-- "role" must never be in an UPDATE line for authenticated.
select table_name, grantee, privilege_type, string_agg(column_name, ', ' order by column_name) as columns
  from information_schema.role_column_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type in ('INSERT', 'UPDATE')
 group by 1, 2, 3 order by 1, 2, 3;


-- ── BLOCK 9: links between tables ──────────────────────────────────────────
-- Expected after the repair: reports and error_logs point to profiles.
select k.conrelid::regclass::text as table_name, k.conname as name, pg_get_constraintdef(k.oid) as text
  from pg_constraint k join pg_class c on c.oid = k.conrelid
 where c.relnamespace = 'public'::regnamespace and k.contype in ('f', 'c', 'u') order by 1, 2;


-- ── BLOCK 10: accounts by role ─────────────────────────────────────────────
-- Expected: one admin, and that is you. If there is an admin you do not know,
-- change that role back before anything else.
select role, count(*) as accounts from public.profiles group by role order by role;
