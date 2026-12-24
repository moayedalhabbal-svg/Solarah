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
