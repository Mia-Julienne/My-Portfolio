alter table public.cms_projects
  add column if not exists technologies text[] not null default '{}';

alter table public.cms_projects
  drop constraint if exists cms_projects_technologies_nonblank;

alter table public.cms_projects
  add constraint cms_projects_technologies_nonblank
  check (
    technologies is not null
    and array_position(technologies, '') is null
  );

notify pgrst, 'reload schema';
