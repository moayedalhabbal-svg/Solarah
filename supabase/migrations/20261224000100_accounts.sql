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
