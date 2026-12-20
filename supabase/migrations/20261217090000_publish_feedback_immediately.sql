drop view if exists public.approved_portfolio_feedback;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.portfolio_feedback_legacy_rejected
  (like public.portfolio_feedback including all);

insert into private.portfolio_feedback_legacy_rejected
select *
from public.portfolio_feedback
where approval_status = 'rejected'
on conflict do nothing;

revoke all on table private.portfolio_feedback_legacy_rejected
  from public, anon, authenticated;

delete from public.portfolio_feedback
where approval_status = 'rejected';

drop policy if exists "Anyone can read approved portfolio feedback"
  on public.portfolio_feedback;

alter table public.portfolio_feedback
  drop column if exists approval_status;

create policy "Anyone can read public portfolio feedback"
  on public.portfolio_feedback
  for select
  to anon, authenticated
  using (true);

revoke all on public.portfolio_feedback from anon, authenticated;
grant select (id, name, message, rating, created_at)
  on public.portfolio_feedback to anon, authenticated;

create or replace view public.portfolio_feedback_public
  with (security_barrier = true, security_invoker = true)
as
select id, name, message, rating, created_at
from public.portfolio_feedback;

revoke all on public.portfolio_feedback_public from anon, authenticated;
grant select on public.portfolio_feedback_public to anon, authenticated;

create index if not exists portfolio_feedback_duplicate_check_idx
  on public.portfolio_feedback (
    lower(btrim(name)),
    md5(lower(btrim(message))),
    created_at desc
  );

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
  current_time timestamptz := clock_timestamp();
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
      and created_at >= current_time - interval '15 minutes'
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  insert into public.portfolio_feedback (name, email, message, rating)
  values (btrim(p_name), nullif(btrim(p_email), ''), btrim(p_message), p_rating)
  returning * into saved_feedback;

  return jsonb_build_object(
    'status', 'submitted',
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
