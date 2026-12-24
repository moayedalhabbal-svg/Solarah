-- Design review requests, reviewer applications, and honest engineer listings.
-- PREPARED, NOT RUN. Safe to run more than once. Requires public.is_admin().
begin;

-- ── 1. Requests for a design review ─────────────────────────────────────────
create table if not exists public.review_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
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

-- ── 2. Applications from people who want to review designs ──────────────────
create table if not exists public.engineer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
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

alter table public.review_requests enable row level security;
alter table public.engineer_applications enable row level security;

-- Anyone may send a form, but only as themselves and only with status "new".
drop policy if exists "Anyone can request a review" on public.review_requests;
create policy "Anyone can request a review" on public.review_requests
  for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));

drop policy if exists "Users can view own review requests" on public.review_requests;
create policy "Users can view own review requests" on public.review_requests
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Admins can manage review requests" on public.review_requests;
create policy "Admins can manage review requests" on public.review_requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Anyone can apply to review" on public.engineer_applications;
create policy "Anyone can apply to review" on public.engineer_applications
  for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));

drop policy if exists "Admins can manage applications" on public.engineer_applications;
create policy "Admins can manage applications" on public.engineer_applications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant insert on public.review_requests, public.engineer_applications to anon, authenticated;
grant select, update, delete on public.review_requests, public.engineer_applications to authenticated;

-- At most 5 forms per email address per day, in each table.
create or replace function public.limit_public_form() returns trigger
language plpgsql security definer set search_path = public as $$
declare recent integer;
begin
  execute format(
    'select count(*) from public.%I where lower(email) = lower($1) and created_at > now() - interval ''1 day''',
    tg_table_name
  ) into recent using new.email;
  if recent >= 5 then
    raise exception 'Too many requests from this email address today';
  end if;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function public.limit_public_form() from public, anon, authenticated;

drop trigger if exists limit_review_requests on public.review_requests;
create trigger limit_review_requests before insert on public.review_requests
  for each row execute function public.limit_public_form();
drop trigger if exists limit_engineer_applications on public.engineer_applications;
create trigger limit_engineer_applications before insert on public.engineer_applications
  for each row execute function public.limit_public_form();

-- ── 3. Engineers are public only when real, checked and consenting ──────────
alter table public.engineers add column if not exists verified boolean not null default false;
alter table public.engineers add column if not exists consented_at timestamptz;
alter table public.engineers add column if not exists licence_body text;
alter table public.engineers add column if not exists profile_url text;
alter table public.engineers add column if not exists languages text[];
alter table public.engineers alter column rating drop default;
alter table public.engineers alter column active set default false;

drop policy if exists "Anyone can view active engineers" on public.engineers;
drop policy if exists "Anyone can view verified engineers" on public.engineers;
create policy "Anyone can view verified engineers" on public.engineers
  for select using (active and verified and consented_at is not null);

-- ── 4. Hide the sample people that earlier versions of the schema added ─────
-- They were never real. Rows are hidden, not deleted, because old bookings may
-- point at them.
update public.engineers
   set active = false, verified = false, rating = null, review_count = 0
 where (id, name) in (
   ('sara', 'Sara Mansour'), ('karim', 'Karim Nasser'), ('lena', 'Lena Vasquez'),
   ('david', 'David Owusu'), ('priya', 'Priya Kumar'), ('marco', 'Marco Bianchi')
 );

commit;
