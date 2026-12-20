create table if not exists public.cms_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  project_type text not null check (
    project_type in (
      'website',
      'mobile_application',
      'software_system',
      'collaborative_project',
      'personal_collection'
    )
  ),
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  is_featured boolean not null default false,
  show_on_home boolean not null default false,
  sort_order integer not null default 0,
  category text,
  completion_date date,
  live_url text check (live_url is null or live_url ~ '^https?://'),
  repository_url text check (repository_url is null or repository_url ~ '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cms_projects_public_order_idx
  on public.cms_projects (sort_order, created_at desc)
  where publication_status = 'published';

create table if not exists public.cms_project_translations (
  project_id uuid not null references public.cms_projects(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  platform text not null default '',
  status_label text not null default '',
  description text not null default '',
  details text not null default '',
  challenges jsonb not null default '[]'::jsonb
    check (jsonb_typeof(challenges) = 'array'),
  solutions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(solutions) = 'array'),
  outcomes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(outcomes) = 'array'),
  primary key (project_id, locale)
);

create table if not exists public.cms_media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null check (
    bucket_id in ('portfolio-media-public', 'portfolio-media-staging')
  ),
  object_path text not null unique check (object_path !~ '(^/|\.\.)'),
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (bucket_id = 'portfolio-media-staging' and publication_status != 'published')
    or (
      bucket_id = 'portfolio-media-public'
      and publication_status in ('published', 'archived')
    )
  )
);

create table if not exists public.cms_media_asset_translations (
  media_asset_id uuid not null references public.cms_media_assets(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  alt_text text not null default '',
  primary key (media_asset_id, locale)
);

create table if not exists public.cms_project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.cms_projects(id) on delete cascade,
  media_asset_id uuid not null references public.cms_media_assets(id) on delete restrict,
  media_role text not null check (media_role in ('cover', 'screenshot')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (project_id, media_asset_id)
);

create unique index if not exists cms_project_one_cover_idx
  on public.cms_project_media (project_id)
  where media_role = 'cover';

create index if not exists cms_project_media_order_idx
  on public.cms_project_media (project_id, sort_order);

create table if not exists public.cms_project_media_translations (
  project_media_id uuid not null references public.cms_project_media(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  alt_text text not null default '',
  primary key (project_media_id, locale)
);

create table if not exists public.cms_journey_entries (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null check (
    entry_type in (
      'education',
      'experience',
      'internship',
      'achievement',
      'certification',
      'hackathon',
      'award',
      'milestone'
    )
  ),
  organization text,
  start_date date,
  end_date date,
  external_url text check (external_url is null or external_url ~ '^https?://'),
  media_asset_id uuid references public.cms_media_assets(id) on delete set null,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create index if not exists cms_journey_public_order_idx
  on public.cms_journey_entries (sort_order, start_date desc)
  where publication_status = 'published';

create table if not exists public.cms_journey_entry_translations (
  journey_entry_id uuid not null references public.cms_journey_entries(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '',
  date_label text not null default '',
  primary key (journey_entry_id, locale)
);

create table if not exists public.cms_services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  media_asset_id uuid references public.cms_media_assets(id) on delete set null,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_service_translations (
  service_id uuid not null references public.cms_services(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text not null default '',
  offerings jsonb not null default '[]'::jsonb
    check (jsonb_typeof(offerings) = 'array'),
  primary key (service_id, locale)
);

create index if not exists cms_services_public_order_idx
  on public.cms_services (sort_order, created_at)
  where publication_status = 'published';

create table if not exists public.cms_skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null,
  icon_key text,
  proficiency_label text,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_skill_translations (
  skill_id uuid not null references public.cms_skills(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null default '',
  primary key (skill_id, locale)
);

create index if not exists cms_skills_public_order_idx
  on public.cms_skills (category, sort_order)
  where publication_status = 'published';

create table if not exists public.cms_page_sections (
  id uuid primary key default gen_random_uuid(),
  page_key text not null check (
    page_key in ('home', 'about', 'projects', 'contact', 'feedback')
  ),
  section_key text not null check (char_length(btrim(section_key)) between 1 and 100),
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_key, section_key)
);

create table if not exists public.cms_page_section_translations (
  page_section_id uuid not null references public.cms_page_sections(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(content) = 'object'),
  primary key (page_section_id, locale)
);

create index if not exists cms_page_sections_public_order_idx
  on public.cms_page_sections (page_key, sort_order)
  where publication_status = 'published' and is_visible;

create table if not exists public.cms_site_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique check (char_length(btrim(setting_key)) between 1 and 120),
  value jsonb not null default '{}'::jsonb
    check (jsonb_typeof(value) = 'object'),
  is_public boolean not null default false,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_site_setting_translations (
  site_setting_id uuid not null references public.cms_site_settings(id) on delete cascade,
  locale text not null check (locale in ('en', 'fr', 'de', 'nl', 'es')),
  value jsonb not null default '{}'::jsonb
    check (jsonb_typeof(value) = 'object'),
  primary key (site_setting_id, locale)
);

create table if not exists public.cms_contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 120),
  sender_email text not null check (char_length(sender_email) between 3 and 254),
  inquiry_type text not null,
  message text not null check (char_length(btrim(message)) between 20 and 4000),
  inbox_status text not null default 'unread'
    check (inbox_status in ('unread', 'read', 'replied', 'archived')),
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending', 'accepted', 'failed')),
  delivery_error_code text,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cms_contact_messages_inbox_order_idx
  on public.cms_contact_messages (inbox_status, created_at desc);

create table if not exists public.cms_admin_activity (
  id uuid primary key default gen_random_uuid(),
  actor text not null default 'admin',
  action text not null check (char_length(btrim(action)) between 1 and 100),
  entity_type text not null check (char_length(btrim(entity_type)) between 1 and 100),
  entity_id uuid,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists cms_admin_activity_recent_idx
  on public.cms_admin_activity (created_at desc);

create table if not exists public.cms_content_versions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (char_length(btrim(entity_type)) between 1 and 100),
  entity_id uuid not null,
  version_number integer not null check (version_number > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  created_at timestamptz not null default now(),
  unique (entity_type, entity_id, version_number)
);

create index if not exists cms_content_versions_recent_idx
  on public.cms_content_versions (entity_type, entity_id, version_number desc);

alter table public.cms_projects enable row level security;
alter table public.cms_project_translations enable row level security;
alter table public.cms_media_assets enable row level security;
alter table public.cms_media_asset_translations enable row level security;
alter table public.cms_project_media enable row level security;
alter table public.cms_project_media_translations enable row level security;
alter table public.cms_journey_entries enable row level security;
alter table public.cms_journey_entry_translations enable row level security;
alter table public.cms_services enable row level security;
alter table public.cms_service_translations enable row level security;
alter table public.cms_skills enable row level security;
alter table public.cms_skill_translations enable row level security;
alter table public.cms_page_sections enable row level security;
alter table public.cms_page_section_translations enable row level security;
alter table public.cms_site_settings enable row level security;
alter table public.cms_site_setting_translations enable row level security;
alter table public.cms_contact_messages enable row level security;
alter table public.cms_admin_activity enable row level security;
alter table public.cms_content_versions enable row level security;

revoke all on table
  public.cms_projects,
  public.cms_project_translations,
  public.cms_media_assets,
  public.cms_media_asset_translations,
  public.cms_project_media,
  public.cms_project_media_translations,
  public.cms_journey_entries,
  public.cms_journey_entry_translations,
  public.cms_services,
  public.cms_service_translations,
  public.cms_skills,
  public.cms_skill_translations,
  public.cms_page_sections,
  public.cms_page_section_translations,
  public.cms_site_settings,
  public.cms_site_setting_translations,
  public.cms_contact_messages,
  public.cms_admin_activity,
  public.cms_content_versions
from public, anon, authenticated;

grant select on table
  public.cms_projects,
  public.cms_project_translations,
  public.cms_media_assets,
  public.cms_media_asset_translations,
  public.cms_project_media,
  public.cms_project_media_translations,
  public.cms_journey_entries,
  public.cms_journey_entry_translations,
  public.cms_services,
  public.cms_service_translations,
  public.cms_skills,
  public.cms_skill_translations,
  public.cms_page_sections,
  public.cms_page_section_translations,
  public.cms_site_settings,
  public.cms_site_setting_translations
to anon, authenticated;

grant all on table
  public.cms_projects,
  public.cms_project_translations,
  public.cms_media_assets,
  public.cms_media_asset_translations,
  public.cms_project_media,
  public.cms_project_media_translations,
  public.cms_journey_entries,
  public.cms_journey_entry_translations,
  public.cms_services,
  public.cms_service_translations,
  public.cms_skills,
  public.cms_skill_translations,
  public.cms_page_sections,
  public.cms_page_section_translations,
  public.cms_site_settings,
  public.cms_site_setting_translations,
  public.cms_contact_messages,
  public.cms_admin_activity,
  public.cms_content_versions
to service_role;

drop policy if exists "Public can read published CMS projects" on public.cms_projects;
create policy "Public can read published CMS projects"
  on public.cms_projects for select to anon, authenticated
  using (publication_status = 'published');

drop policy if exists "Public can read published project translations" on public.cms_project_translations;
create policy "Public can read published project translations"
  on public.cms_project_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_projects p
    where p.id = project_id and p.publication_status = 'published'
  ));

drop policy if exists "Public can read published CMS media" on public.cms_media_assets;
create policy "Public can read published CMS media"
  on public.cms_media_assets for select to anon, authenticated
  using (publication_status = 'published' and bucket_id = 'portfolio-media-public');

drop policy if exists "Public can read published media descriptions" on public.cms_media_asset_translations;
create policy "Public can read published media descriptions"
  on public.cms_media_asset_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_media_assets m
    where m.id = media_asset_id
      and m.publication_status = 'published'
      and m.bucket_id = 'portfolio-media-public'
  ));

drop policy if exists "Public can read media for published projects" on public.cms_project_media;
create policy "Public can read media for published projects"
  on public.cms_project_media for select to anon, authenticated
  using (exists (
    select 1
    from public.cms_projects p
    join public.cms_media_assets m on m.id = media_asset_id
    where p.id = project_id
      and p.publication_status = 'published'
      and m.publication_status = 'published'
      and m.bucket_id = 'portfolio-media-public'
  ));

drop policy if exists "Public can read descriptions for published project media" on public.cms_project_media_translations;
create policy "Public can read descriptions for published project media"
  on public.cms_project_media_translations for select to anon, authenticated
  using (exists (
    select 1
    from public.cms_project_media pm
    join public.cms_projects p on p.id = pm.project_id
    join public.cms_media_assets m on m.id = pm.media_asset_id
    where pm.id = project_media_id
      and p.publication_status = 'published'
      and m.publication_status = 'published'
      and m.bucket_id = 'portfolio-media-public'
  ));

drop policy if exists "Public can read published journey entries" on public.cms_journey_entries;
create policy "Public can read published journey entries"
  on public.cms_journey_entries for select to anon, authenticated
  using (publication_status = 'published');

drop policy if exists "Public can read published journey translations" on public.cms_journey_entry_translations;
create policy "Public can read published journey translations"
  on public.cms_journey_entry_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_journey_entries e
    where e.id = journey_entry_id and e.publication_status = 'published'
  ));

drop policy if exists "Public can read published CMS services" on public.cms_services;
create policy "Public can read published CMS services"
  on public.cms_services for select to anon, authenticated
  using (publication_status = 'published');

drop policy if exists "Public can read published service translations" on public.cms_service_translations;
create policy "Public can read published service translations"
  on public.cms_service_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_services s
    where s.id = service_id and s.publication_status = 'published'
  ));

drop policy if exists "Public can read published CMS skills" on public.cms_skills;
create policy "Public can read published CMS skills"
  on public.cms_skills for select to anon, authenticated
  using (publication_status = 'published');

drop policy if exists "Public can read published skill translations" on public.cms_skill_translations;
create policy "Public can read published skill translations"
  on public.cms_skill_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_skills s
    where s.id = skill_id and s.publication_status = 'published'
  ));

drop policy if exists "Public can read visible published page sections" on public.cms_page_sections;
create policy "Public can read visible published page sections"
  on public.cms_page_sections for select to anon, authenticated
  using (publication_status = 'published' and is_visible);

drop policy if exists "Public can read published page section translations" on public.cms_page_section_translations;
create policy "Public can read published page section translations"
  on public.cms_page_section_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_page_sections s
    where s.id = page_section_id
      and s.publication_status = 'published'
      and s.is_visible
  ));

drop policy if exists "Public can read published public site settings" on public.cms_site_settings;
create policy "Public can read published public site settings"
  on public.cms_site_settings for select to anon, authenticated
  using (is_public and publication_status = 'published');

drop policy if exists "Public can read published site setting translations" on public.cms_site_setting_translations;
create policy "Public can read published site setting translations"
  on public.cms_site_setting_translations for select to anon, authenticated
  using (exists (
    select 1 from public.cms_site_settings s
    where s.id = site_setting_id
      and s.is_public
      and s.publication_status = 'published'
  ));

notify pgrst, 'reload schema';
