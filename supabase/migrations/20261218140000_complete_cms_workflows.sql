alter table public.cms_contact_messages
  drop constraint if exists cms_contact_messages_inbox_status_check;

alter table public.cms_contact_messages
  add constraint cms_contact_messages_inbox_status_check
  check (inbox_status in ('unread', 'read', 'replied', 'archived', 'spam'));

alter table public.cms_contact_messages
  add column if not exists submission_key uuid;

create unique index if not exists cms_contact_messages_submission_key_idx
  on public.cms_contact_messages (submission_key);

create index if not exists cms_contact_messages_status_order_idx
  on public.cms_contact_messages (created_at desc, id desc);

alter table public.cms_admin_notifications
  drop constraint if exists cms_admin_notifications_event_category_check;

alter table public.cms_admin_notifications
  add constraint cms_admin_notifications_event_category_check
  check (
    event_category in (
      'feedback',
      'contact',
      'projects',
      'gallery',
      'about',
      'services',
      'skills',
      'media',
      'settings',
      'translations',
      'seo'
    )
  );

create or replace function public.notify_cms_contact_message_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.inbox_status is not distinct from old.inbox_status then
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
    'contact-status:' || new.id::text || ':' || new.updated_at::text,
    'contact',
    'Contact message status changed',
    'A contact message was moved to a different inbox status.',
    '/admin/messages',
    'cms_contact_messages',
    new.id
  )
  on conflict (event_key) do nothing;

  return new;
end;
$$;

revoke all on function public.notify_cms_contact_message_status()
  from public, anon, authenticated;

drop trigger if exists cms_contact_message_status_notification
  on public.cms_contact_messages;
create trigger cms_contact_message_status_notification
after update of inbox_status on public.cms_contact_messages
for each row execute function public.notify_cms_contact_message_status();

create or replace function public.notify_cms_editor_setting_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  row_value jsonb;
  old_value jsonb;
  event_action text;
  event_category text;
  event_title text;
  event_href text;
  fingerprint text;
  entity_id uuid;
begin
  if tg_op = 'DELETE' then
    row_value := to_jsonb(old);
    event_action := 'deleted';
  else
    row_value := to_jsonb(new);
    event_action := case tg_op when 'INSERT' then 'created' else 'updated' end;
  end if;

  if tg_op = 'UPDATE' then
    old_value := to_jsonb(old);
    if (row_value - 'updated_at') = (old_value - 'updated_at') then
      return new;
    end if;
  end if;

  entity_id := (row_value ->> 'id')::uuid;
  if row_value ->> 'setting_key' like 'seo.%' then
    event_category := 'seo';
    event_title := 'SEO metadata changed';
    event_href := '/admin/seo';
  else
    event_category := 'translations';
    event_title := 'Translation draft changed';
    event_href := '/admin/translations';
  end if;

  fingerprint := md5((row_value - 'updated_at')::text);
  insert into public.cms_admin_notifications (
    event_key, event_category, title, description, href, entity_type, entity_id
  )
  values (
    'cms-editor-setting:' || entity_id::text || ':' || event_action || ':' ||
      coalesce(row_value ->> 'updated_at', '') || ':' || fingerprint,
    event_category,
    event_title,
    'A private content-management draft changed.',
    event_href,
    'cms_site_settings',
    entity_id
  )
  on conflict (event_key) do nothing;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function public.notify_cms_editor_setting_change()
  from public, anon, authenticated;

drop trigger if exists cms_site_settings_admin_notification
  on public.cms_site_settings;
drop trigger if exists cms_site_settings_admin_notification_insert
  on public.cms_site_settings;
drop trigger if exists cms_site_settings_admin_notification_update
  on public.cms_site_settings;
drop trigger if exists cms_site_settings_admin_notification_delete
  on public.cms_site_settings;
create trigger cms_site_settings_admin_notification_insert
after insert on public.cms_site_settings
for each row
when (
  new.setting_key not like 'seo.%' and
  new.setting_key not like 'ui.translations.%'
)
execute function public.notify_cms_admin_change();
create trigger cms_site_settings_admin_notification_update
after update on public.cms_site_settings
for each row
when (
  new.setting_key not like 'seo.%' and
  new.setting_key not like 'ui.translations.%'
)
execute function public.notify_cms_admin_change();
create trigger cms_site_settings_admin_notification_delete
after delete on public.cms_site_settings
for each row
when (
  old.setting_key not like 'seo.%' and
  old.setting_key not like 'ui.translations.%'
)
execute function public.notify_cms_admin_change();

drop trigger if exists cms_editor_settings_notification_insert
  on public.cms_site_settings;
create trigger cms_editor_settings_notification_insert
after insert on public.cms_site_settings
for each row
when (
  new.setting_key like 'seo.%' or
  new.setting_key like 'ui.translations.%'
)
execute function public.notify_cms_editor_setting_change();
drop trigger if exists cms_editor_settings_notification_update
  on public.cms_site_settings;
create trigger cms_editor_settings_notification_update
after update on public.cms_site_settings
for each row
when (
  new.setting_key like 'seo.%' or
  new.setting_key like 'ui.translations.%'
)
execute function public.notify_cms_editor_setting_change();
drop trigger if exists cms_editor_settings_notification_delete
  on public.cms_site_settings;
create trigger cms_editor_settings_notification_delete
after delete on public.cms_site_settings
for each row
when (
  old.setting_key like 'seo.%' or
  old.setting_key like 'ui.translations.%'
)
execute function public.notify_cms_editor_setting_change();

notify pgrst, 'reload schema';
