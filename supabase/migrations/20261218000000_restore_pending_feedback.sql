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

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'portfolio_feedback'
      and column_name = 'approval_status'
  ) then
    alter table public.portfolio_feedback
      add column approval_status text;

    update public.portfolio_feedback
    set approval_status = 'approved';

    alter table public.portfolio_feedback
      alter column approval_status set default 'pending';
    alter table public.portfolio_feedback
      alter column approval_status set not null;
    alter table public.portfolio_feedback
      add constraint portfolio_feedback_approval_status_check
      check (approval_status in ('pending', 'approved', 'rejected'));
  end if;
end;
$$;

alter table public.portfolio_feedback enable row level security;

drop policy if exists "Anyone can read public portfolio feedback"
  on public.portfolio_feedback;
drop policy if exists "Anyone can read approved portfolio feedback"
  on public.portfolio_feedback;
create policy "Anyone can read approved portfolio feedback"
  on public.portfolio_feedback
  for select
  to anon, authenticated
  using (approval_status = 'approved');

revoke all on public.portfolio_feedback from anon, authenticated;
grant select (id, name, message, rating, created_at)
  on public.portfolio_feedback to anon, authenticated;

create or replace view public.approved_portfolio_feedback
  with (security_barrier = true)
as
select id, name, message, rating, created_at
from public.portfolio_feedback
where approval_status = 'approved';

revoke all on public.approved_portfolio_feedback from anon, authenticated;
grant select on public.approved_portfolio_feedback to anon, authenticated;

drop view if exists public.portfolio_feedback_public;

create view public.portfolio_feedback_public
  with (security_barrier = true, security_invoker = false)
as
select id, name, message, rating, created_at
from public.portfolio_feedback
where approval_status = 'approved';

revoke all on public.portfolio_feedback_public from anon, authenticated;
grant select on public.portfolio_feedback_public to anon, authenticated;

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
  now_timestamp timestamptz := clock_timestamp();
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
    where updated_at < now_timestamp - interval '24 hours'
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
  values (p_subject_hash, now_timestamp, 1, now_timestamp, now_timestamp)
  on conflict (subject_hash) do update
  set
    window_started_at = case
      when public.portfolio_feedback_rate_limits.window_started_at
        <= now_timestamp - make_interval(secs => p_window_seconds)
      then now_timestamp
      else public.portfolio_feedback_rate_limits.window_started_at
    end,
    attempts = case
      when public.portfolio_feedback_rate_limits.window_started_at
        <= now_timestamp - make_interval(secs => p_window_seconds)
      then 1
      else public.portfolio_feedback_rate_limits.attempts + 1
    end,
    updated_at = now_timestamp
  returning attempts into current_attempts;

  return current_attempts <= p_max_requests;
end;
$$;

revoke all on function public.consume_feedback_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_feedback_rate_limit(text, integer, integer)
  to service_role;

create or replace function public.submit_portfolio_feedback(
  p_name text,
  p_email text,
  p_message text,
  p_rating smallint,
  p_subject_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  now_timestamp timestamptz := clock_timestamp();
  saved_feedback public.portfolio_feedback%rowtype;
begin
  if p_name is null
    or char_length(btrim(p_name)) not between 1 and 100
    or p_message is null
    or char_length(btrim(p_message)) not between 10 and 2000
    or (p_email is not null and char_length(p_email) > 254)
    or (p_rating is not null and p_rating not between 1 and 5)
    or p_subject_hash is null
    or p_subject_hash !~ '^[0-9a-f]{64}$'
  then
    raise exception 'Invalid feedback submission';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(
      lower(btrim(p_name)) || ':' || md5(lower(btrim(p_message))),
      0
    )
  );

  if not public.consume_feedback_rate_limit(p_subject_hash, 5, 3600) then
    return jsonb_build_object('status', 'throttled');
  end if;

  if exists (
    select 1
    from public.portfolio_feedback
    where lower(btrim(name)) = lower(btrim(p_name))
      and md5(lower(btrim(message))) = md5(lower(btrim(p_message)))
      and lower(btrim(message)) = lower(btrim(p_message))
      and created_at >= now_timestamp - interval '15 minutes'
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  insert into public.portfolio_feedback (
    name,
    email,
    message,
    rating,
    approval_status
  )
  values (
    btrim(p_name),
    nullif(btrim(p_email), ''),
    btrim(p_message),
    p_rating,
    'pending'
  )
  returning * into saved_feedback;

  return jsonb_build_object(
    'status', 'submitted',
    'approval_status', saved_feedback.approval_status,
    'feedback', jsonb_build_object(
      'id', saved_feedback.id,
      'author', saved_feedback.name,
      'quote', saved_feedback.message,
      'rating', saved_feedback.rating
    )
  );
end;
$$;

revoke all on function public.submit_portfolio_feedback(text, text, text, smallint, text)
  from public, anon, authenticated;
grant execute on function public.submit_portfolio_feedback(text, text, text, smallint, text)
  to service_role;

notify pgrst, 'reload schema';
