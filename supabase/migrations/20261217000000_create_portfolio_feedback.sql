create table if not exists public.portfolio_feedback (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text,
  message text not null check (char_length(message) between 10 and 2000),
  rating smallint check (rating between 1 and 5),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.portfolio_feedback enable row level security;

drop policy if exists "Anyone can read approved portfolio feedback"
  on public.portfolio_feedback;
create policy "Anyone can read approved portfolio feedback"
  on public.portfolio_feedback
  for select
  to anon, authenticated
  using (approval_status = 'approved');

revoke all on public.portfolio_feedback from anon, authenticated;

create or replace view public.approved_portfolio_feedback
  with (security_barrier = true)
as
select id, name, message, rating, created_at
from public.portfolio_feedback
where approval_status = 'approved';

revoke all on public.approved_portfolio_feedback from anon, authenticated;
grant select on public.approved_portfolio_feedback to anon, authenticated;

create table if not exists public.portfolio_feedback_rate_limits (
  subject_hash text primary key check (subject_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  attempts integer not null check (attempts > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_feedback_rate_limits_updated_at_idx
  on public.portfolio_feedback_rate_limits (updated_at);

alter table public.portfolio_feedback_rate_limits enable row level security;
revoke all on public.portfolio_feedback_rate_limits from anon, authenticated;

create or replace function public.consume_feedback_rate_limit(
  p_subject_hash text,
  p_max_requests integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_attempts integer;
  current_time timestamptz := clock_timestamp();
begin
  if p_subject_hash !~ '^[0-9a-f]{64}$'
    or p_max_requests < 1
    or p_max_requests > 100
    or p_window_seconds < 1
    or p_window_seconds > 86400
  then
    raise exception 'Invalid rate-limit parameters';
  end if;

  delete from public.portfolio_feedback_rate_limits
  where subject_hash in (
    select subject_hash
    from public.portfolio_feedback_rate_limits
    where updated_at < current_time - interval '24 hours'
    order by updated_at
    limit 100
  );

  insert into public.portfolio_feedback_rate_limits (
    subject_hash,
    window_started_at,
    attempts,
    created_at,
    updated_at
  )
  values (p_subject_hash, current_time, 1, current_time, current_time)
  on conflict (subject_hash) do update
  set
    window_started_at = case
      when public.portfolio_feedback_rate_limits.window_started_at
        <= current_time - make_interval(secs => p_window_seconds)
      then current_time
      else public.portfolio_feedback_rate_limits.window_started_at
    end,
    attempts = case
      when public.portfolio_feedback_rate_limits.window_started_at
        <= current_time - make_interval(secs => p_window_seconds)
      then 1
      else public.portfolio_feedback_rate_limits.attempts + 1
    end,
    updated_at = current_time
  returning attempts into current_attempts;

  return current_attempts <= p_max_requests;
end;
$$;

revoke all on function public.consume_feedback_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_feedback_rate_limit(text, integer, integer)
  to service_role;
