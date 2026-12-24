-- A test database only. Never run this on a real project.
-- The schema as it was before version 3, followed by faults that a database changed by hand can have.
create or replace function is_admin() returns boolean as $$
  select coalesce(
    (select role = 'admin' from profiles where id = auth.uid()),
    false
  );
$$ language sql security definer stable set search_path = public;
create or replace function check_is_admin() returns boolean as $$
  select coalesce(
    (select role = 'admin' from profiles where id = auth.uid()),
    false
  );
$$ language sql security definer stable set search_path = public;
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role text default 'user' check (role in ('user', 'engineer', 'admin')),
  country text,
  created_at timestamptz default now()
);
alter table profiles enable row level security;
create policy "Users can view own profile"
  on profiles for select
  using (auth.uid() = id);
create policy "Admins can view all profiles"
  on profiles for select
  using (is_admin());
create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url, country)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', ''),
    ''
  );
  return new;
end;
$$ language plpgsql security definer;
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
create table waitlist (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  country text,
  joined_at timestamptz default now()
);
alter table waitlist enable row level security;
create policy "Anyone can join waitlist"
  on waitlist for insert
  with check (true);
create policy "Users can view own waitlist entry"
  on waitlist for select
  using (email = (select email from auth.users where id = auth.uid()));
create policy "Admins can view all waitlist"
  on waitlist for select
  using (is_admin());
create or replace function public.get_waitlist_count()
returns bigint as $$
  select count(*) from waitlist;
$$ language sql security definer;
create table reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  sector text default 'residential',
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
  lifetime_savings numeric,
  co2_tonnes numeric,
  currency text default 'USD',
  ai_analysis text,
  design_inputs jsonb,
  assumptions_version text,
  created_at timestamptz default now()
);
alter table reports add column if not exists design_inputs jsonb;
alter table reports add column if not exists assumptions_version text;
alter table reports enable row level security;
create policy "Users can view own reports"
  on reports for select
  using (auth.uid() = user_id);
create policy "Users can insert own reports"
  on reports for insert
  with check (auth.uid() = user_id);
create policy "Users can update own reports"
  on reports for update
  using (auth.uid() = user_id);
create policy "Users can delete own reports"
  on reports for delete
  using (auth.uid() = user_id);
create policy "Admins can view all reports"
  on reports for select
  using (is_admin());
create table engineers (
  id text primary key,
  name text not null,
  role text,
  avatar_initials text,
  rating numeric default 5.0,
  review_count integer default 0,
  tags text[],
  region text,
  active boolean default true,
  created_at timestamptz default now()
);
alter table engineers enable row level security;
create policy "Anyone can view active engineers"
  on engineers for select
  using (active = true);
create policy "Admins can view all engineers"
  on engineers for select
  using (is_admin());
create policy "Admins can insert engineers"
  on engineers for insert
  with check (is_admin());
create policy "Admins can update engineers"
  on engineers for update
  using (is_admin());
create policy "Admins can delete engineers"
  on engineers for delete
  using (is_admin());
create table engineer_profiles (
  id uuid primary key references profiles(id),
  engineer_id text unique references engineers(id),
  specializations text[],
  languages text[],
  regions text[],
  rating numeric default 5.0,
  review_count integer default 0,
  bio text,
  calendly_url text,
  verified boolean default false
);
alter table engineer_profiles enable row level security;
create policy "Anyone can view verified engineer profiles"
  on engineer_profiles for select
  using (verified = true);
create policy "Engineers can update own profile"
  on engineer_profiles for update
  using (auth.uid() = id);
create policy "Admins can manage engineer profiles"
  on engineer_profiles for all
  using (is_admin());
create table engineer_slots (
  id uuid primary key default gen_random_uuid(),
  engineer_id text references engineers(id) on delete cascade,
  date date not null,
  time text not null,
  booked boolean default false,
  created_at timestamptz default now(),
  unique(engineer_id, date, time)
);
alter table engineer_slots enable row level security;
create policy "Anyone can view slots"
  on engineer_slots for select
  using (true);
create policy "Admins can manage slots"
  on engineer_slots for all
  using (is_admin());
create or replace function public.book_slot(
  p_engineer_id text,
  p_date date,
  p_time text
) returns boolean as $$
declare
  affected int;
begin
  update engineer_slots
    set booked = true
    where engineer_id = p_engineer_id
      and date = p_date
      and time = p_time
      and booked = false;
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$ language plpgsql security definer;
create table bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  engineer_id text references engineers(id),
  report_id uuid references reports(id),
  date date not null,
  time text not null,
  notes text,
  status text default 'confirmed' check (status in ('confirmed', 'completed', 'cancelled')),
  booking_ref text unique,
  created_at timestamptz default now()
);
alter table bookings enable row level security;
create policy "Users can view own bookings"
  on bookings for select
  using (auth.uid() = user_id);
create policy "Engineers can view assigned bookings"
  on bookings for select
  using (
    engineer_id = (select engineer_id from engineer_profiles where id = auth.uid())
  );
create policy "Users can create own bookings"
  on bookings for insert
  with check (auth.uid() = user_id);
create policy "Admins can manage all bookings"
  on bookings for all
  using (is_admin());
create table affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  product_id text not null,
  product_name text,
  supplier text,
  clicked_at timestamptz default now()
);
alter table affiliate_clicks enable row level security;
create policy "Anyone can log clicks"
  on affiliate_clicks for insert
  with check (true);
create policy "Admins can view all clicks"
  on affiliate_clicks for select
  using (is_admin());
alter publication supabase_realtime add table waitlist;
alter publication supabase_realtime add table bookings;
alter publication supabase_realtime add table engineer_slots;
create table email_logs (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  email_type text not null,
  subject text,
  status text default 'sent',
  sent_at timestamptz default now()
);
alter table email_logs enable row level security;
create policy "Admins can select email logs" on email_logs for select using (is_admin());
create table error_logs (
  id uuid primary key default gen_random_uuid(),
  error_type text,
  message text,
  user_id uuid references auth.users(id),
  occurred_at timestamptz default now()
);
alter table error_logs enable row level security;
create policy "Admins can view error logs" on error_logs for select using (is_admin());
create policy "Anyone can insert error logs" on error_logs for insert with check (true);
create table settings (
  key text primary key,
  value text,
  updated_at timestamptz default now(),
  updated_by uuid references auth.users(id)
);
alter table settings enable row level security;
create policy "Admins can manage settings" on settings for all using (is_admin());
create policy "Anyone can read settings" on settings for select using (true);
create table email_templates (
  id text primary key,
  subject text,
  body text,
  updated_at timestamptz default now(),
  updated_by uuid references auth.users(id)
);
alter table email_templates enable row level security;
create policy "Admins can manage email templates" on email_templates for all using (is_admin());
create table health_checks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now()
);
alter table health_checks enable row level security;
create policy "Admins can manage health checks" on health_checks for all using (is_admin());

-- Rules on profiles and engineers that never end, a rule that is too open, and a report table without its newest columns.
drop policy "Admins can view all profiles" on profiles;
create policy "Admins see everything" on profiles for select using ((select role from profiles where id = auth.uid()) = 'admin');
drop policy "Admins can view all engineers" on engineers;
create policy "Admins see engineers" on engineers for select using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "Everyone may do everything" on waitlist for all using (true);
alter table reports drop column design_inputs, drop column assumptions_version;

-- A role lock that somebody added by hand, under the same name as ours.
create function block_role_change() returns trigger language plpgsql security definer as $$
begin
  if new.role is distinct from old.role and not is_admin() then raise exception 'Not allowed'; end if;
  return new;
end $$;
create trigger trg_prevent_role_self_change before update on profiles for each row execute function block_role_change();
