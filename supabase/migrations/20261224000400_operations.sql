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
