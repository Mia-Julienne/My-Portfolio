create table if not exists public.cms_career_gallery_items (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('image', 'video')),
  category text not null check (category ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  event_date date,
  location text check (location is null or char_length(location) <= 180),
  media_asset_id uuid references public.cms_media_assets(id) on delete restrict,
  video_provider text check (video_provider in ('youtube', 'vimeo')),
  video_id text,
  is_featured boolean not null default false,
  sort_order integer not null default 0 check (sort_order between 0 and 100000),
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (item_type = 'image' and media_asset_id is not null
      and video_provider is null and video_id is null)
    or
    (item_type = 'video' and video_provider is not null and video_id is not null
      and (
        (video_provider = 'youtube' and video_id ~ '^[A-Za-z0-9_-]{11}$')
        or (video_provider = 'vimeo' and video_id ~ '^[0-9]{1,12}$')
      ))
  )
);

create index if not exists cms_career_gallery_public_order_idx
  on public.cms_career_gallery_items (sort_order, event_date desc, created_at desc)
  where publication_status = 'published';

create index if not exists cms_career_gallery_filter_idx
  on public.cms_career_gallery_items (category, event_date desc)
  where publication_status = 'published';

create table if not exists public.cms_career_gallery_translations (
  gallery_item_id uuid not null
    references public.cms_career_gallery_items(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  caption text not null default '' check (char_length(caption) <= 500),
  description text not null default '' check (char_length(description) <= 3000),
  alt_text text not null default '' check (char_length(alt_text) <= 500),
  primary key (gallery_item_id, locale)
);

alter table public.cms_career_gallery_items enable row level security;
alter table public.cms_career_gallery_translations enable row level security;
revoke all on table
  public.cms_career_gallery_items,
  public.cms_career_gallery_translations
from public, anon, authenticated;
grant all on table
  public.cms_career_gallery_items,
  public.cms_career_gallery_translations
to service_role;

create or replace function public.notify_cms_admin_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  row_value jsonb;
  old_value jsonb;
  entity_id uuid;
  event_action text;
  event_category text;
  event_title text;
  event_description text;
  event_href text;
  fingerprint text;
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
  event_href := '/admin';

  case tg_table_name
    when 'cms_projects' then
      event_category := 'projects';
      event_href := '/admin/projects';
      if tg_op = 'INSERT' then
        event_title := case when row_value ->> 'publication_status' = 'published'
          then 'Project published' else 'Project created' end;
        event_description := 'A project was added to the CMS.';
      elsif tg_op = 'DELETE' then
        event_title := 'Project deleted';
        event_description := 'A project was removed from the CMS.';
      elsif old.publication_status is distinct from new.publication_status then
        event_title := case new.publication_status
          when 'published' then 'Project published'
          when 'draft' then 'Project unpublished'
          else 'Project archived'
        end;
        event_description := 'A project publication status changed.';
      else
        event_title := 'Project updated';
        event_description := 'A project was updated.';
      end if;
    when 'cms_career_gallery_items' then
      event_category := 'gallery';
      event_href := '/admin/gallery';
      if tg_op = 'INSERT' then
        event_title := case when row_value ->> 'publication_status' = 'published'
          then 'Gallery item published' else 'Gallery item created' end;
        event_description := 'A career gallery item was added.';
      elsif tg_op = 'DELETE' then
        event_title := 'Gallery item deleted';
        event_description := 'A career gallery item was removed.';
      elsif old.publication_status is distinct from new.publication_status then
        event_title := case new.publication_status
          when 'published' then 'Gallery item published'
          when 'draft' then 'Gallery item unpublished'
          else 'Gallery item archived'
        end;
        event_description := 'A gallery publication status changed.';
      else
        event_title := 'Gallery item updated';
        event_description := 'A career gallery item was updated.';
      end if;
    when 'cms_journey_entries' then
      event_category := 'about';
      event_href := '/admin/about';
      event_title := case event_action
        when 'created' then 'Career entry created'
        when 'deleted' then 'Career entry deleted'
        else 'Career entry updated'
      end;
      event_description := 'An About and career entry changed.';
    when 'cms_services' then
      event_category := 'services';
      event_href := '/admin/services';
      event_title := case event_action
        when 'created' then 'Service created'
        when 'deleted' then 'Service deleted'
        else 'Service updated'
      end;
      event_description := 'A service record changed.';
    when 'cms_skills' then
      event_category := 'skills';
      event_href := '/admin/skills';
      event_title := case event_action
        when 'created' then 'Skill created'
        when 'deleted' then 'Skill deleted'
        else 'Skill updated'
      end;
      event_description := 'A skill record changed.';
    when 'cms_site_settings' then
      event_category := case when row_value ->> 'setting_key' = 'about_profile'
        then 'about' else 'settings' end;
      event_href := case when event_category = 'about'
        then '/admin/about' else '/admin/settings' end;
      event_title := case
        when event_category = 'about' then 'About profile updated'
        when event_action = 'created' then 'Site setting created'
        when event_action = 'deleted' then 'Site setting deleted'
        else 'Site setting updated'
      end;
      event_description := 'A website setting changed.';
    when 'cms_page_sections' then
      event_category := 'settings';
      event_href := '/admin/homepage';
      event_title := case event_action
        when 'created' then 'Page content created'
        when 'deleted' then 'Page content deleted'
        else 'Page content updated'
      end;
      event_description := 'A managed page section changed.';
    when 'cms_media_assets' then
      event_category := 'media';
      event_href := '/admin/media';
      event_title := case event_action
        when 'created' then 'Media uploaded'
        when 'deleted' then 'Media deleted'
        else 'Media updated'
      end;
      event_description := 'A CMS media asset changed.';
    when 'cms_contact_messages' then
      event_category := 'contact';
      event_href := '/admin/messages';
      event_title := 'New contact message';
      event_description := 'A visitor sent a contact message.';
    else
      raise exception 'Unsupported CMS notification trigger table';
  end case;

  fingerprint := md5((row_value - 'updated_at' - 'created_at')::text);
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
    'cms:' || tg_table_name || ':' || entity_id::text || ':' ||
      event_action || ':' || fingerprint,
    event_category,
    event_title,
    event_description,
    event_href,
    tg_table_name,
    entity_id
  )
  on conflict (event_key) do nothing;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.notify_cms_admin_change()
  from public, anon, authenticated;

drop trigger if exists cms_projects_admin_notification on public.cms_projects;
create trigger cms_projects_admin_notification
after insert or update or delete on public.cms_projects
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_career_gallery_admin_notification
  on public.cms_career_gallery_items;
create trigger cms_career_gallery_admin_notification
after insert or update or delete on public.cms_career_gallery_items
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_journey_admin_notification on public.cms_journey_entries;
create trigger cms_journey_admin_notification
after insert or update or delete on public.cms_journey_entries
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_services_admin_notification on public.cms_services;
create trigger cms_services_admin_notification
after insert or update or delete on public.cms_services
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_skills_admin_notification on public.cms_skills;
create trigger cms_skills_admin_notification
after insert or update or delete on public.cms_skills
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_site_settings_admin_notification
  on public.cms_site_settings;
create trigger cms_site_settings_admin_notification
after insert or update or delete on public.cms_site_settings
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_page_sections_admin_notification
  on public.cms_page_sections;
create trigger cms_page_sections_admin_notification
after insert or update or delete on public.cms_page_sections
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_media_assets_admin_notification
  on public.cms_media_assets;
create trigger cms_media_assets_admin_notification
after insert or delete on public.cms_media_assets
for each row execute function public.notify_cms_admin_change();

drop trigger if exists cms_contact_messages_admin_notification
  on public.cms_contact_messages;
create trigger cms_contact_messages_admin_notification
after insert on public.cms_contact_messages
for each row execute function public.notify_cms_admin_change();

notify pgrst, 'reload schema';
