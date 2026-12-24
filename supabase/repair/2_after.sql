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
