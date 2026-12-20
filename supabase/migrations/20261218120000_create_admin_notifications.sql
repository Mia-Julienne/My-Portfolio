create table if not exists public.cms_admin_notifications (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique
    check (char_length(btrim(event_key)) between 1 and 200),
  event_category text not null check (
    event_category in (
      'feedback',
      'contact',
      'projects',
      'gallery',
      'about',
      'services',
      'skills',
      'media',
      'settings'
    )
  ),
  title text not null check (char_length(btrim(title)) between 1 and 140),
  description text not null default ''
    check (char_length(description) <= 500),
  href text not null check (
    href = '/admin'
    or left(href, 7) = '/admin/'
    or left(href, 7) = '/admin?'
  ),
  entity_type text not null check (char_length(btrim(entity_type)) between 1 and 100),
  entity_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists cms_admin_notifications_recent_idx
  on public.cms_admin_notifications (created_at desc, id desc);

create index if not exists cms_admin_notifications_unread_idx
  on public.cms_admin_notifications (created_at desc)
  where read_at is null;

alter table public.cms_admin_notifications enable row level security;
revoke all on public.cms_admin_notifications from public, anon, authenticated;
grant select, insert, update, delete
  on public.cms_admin_notifications to service_role;

alter table public.portfolio_feedback
  add column if not exists status_change_version bigint;

alter table public.portfolio_feedback
  alter column status_change_version set default 0;

alter table public.portfolio_feedback
  drop constraint if exists portfolio_feedback_status_change_version_check;

alter table public.portfolio_feedback
  add constraint portfolio_feedback_status_change_version_check
  check (status_change_version >= 0);

create or replace function public.track_portfolio_feedback_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.approval_status is distinct from new.approval_status then
    new.status_change_version := coalesce(old.status_change_version, 0) + 1;
  end if;
  return new;
end;
$$;

revoke all on function public.track_portfolio_feedback_status_change()
  from public, anon, authenticated;

drop trigger if exists portfolio_feedback_status_change_version
  on public.portfolio_feedback;
create trigger portfolio_feedback_status_change_version
before update of approval_status on public.portfolio_feedback
for each row
execute function public.track_portfolio_feedback_status_change();

create or replace function public.notify_portfolio_feedback_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.approval_status is distinct from 'pending' then
    return new;
  end if;

  insert into public.cms_admin_notifications (
    event_key,
    event_category,
    title,
    description,
    href,
    entity_type,
    entity_id
  )
  values (
    'feedback:new:' || new.id::text,
    'feedback',
    'New feedback received',
    'A visitor submitted feedback for review.',
    '/admin/feedback?status=pending',
    'feedback',
    new.id
  )
  on conflict (event_key) do nothing;
  return new;
end;
$$;

revoke all on function public.notify_portfolio_feedback_insert()
  from public, anon, authenticated;

drop trigger if exists portfolio_feedback_admin_notification
  on public.portfolio_feedback;
create trigger portfolio_feedback_admin_notification
after insert on public.portfolio_feedback
for each row
execute function public.notify_portfolio_feedback_insert();

create or replace function public.notify_portfolio_feedback_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  status_label text;
begin
  if old.approval_status is not distinct from new.approval_status then
    return new;
  end if;

  status_label := case new.approval_status
    when 'approved' then 'approved'
    when 'rejected' then 'rejected'
    else 'returned to pending review'
  end;

  insert into public.cms_admin_notifications (
    event_key,
    event_category,
    title,
    description,
    href,
    entity_type,
    entity_id
  )
  values (
    'feedback:status:' || new.id::text || ':' || new.status_change_version::text,
    'feedback',
    'Feedback status updated',
    'A feedback submission was ' || status_label || '.',
    '/admin/feedback?status=' || new.approval_status,
    'feedback',
    new.id
  )
  on conflict (event_key) do nothing;
  return new;
end;
$$;

revoke all on function public.notify_portfolio_feedback_status_change()
  from public, anon, authenticated;

drop trigger if exists portfolio_feedback_status_admin_notification
  on public.portfolio_feedback;
create trigger portfolio_feedback_status_admin_notification
after update of approval_status on public.portfolio_feedback
for each row
execute function public.notify_portfolio_feedback_status_change();

insert into public.cms_admin_notifications (
  event_key,
  event_category,
  title,
  description,
  href,
  entity_type,
  entity_id,
  created_at
)
select
  'feedback:new:' || feedback.id::text,
  'feedback',
  'New feedback received',
  'A visitor submitted feedback for review.',
  '/admin/feedback?status=pending',
  'feedback',
  feedback.id,
  feedback.created_at
from public.portfolio_feedback as feedback
where feedback.approval_status = 'pending'
on conflict (event_key) do nothing;

notify pgrst, 'reload schema';
