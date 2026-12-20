# Deployment Readiness

Project: `MY PORTFOLIO` / Supabase ref `eehxmhdegzygkethsfsy`

## Current status update — 2026-12-20

- The CMS schema was provisioned separately from the numbered migration
  sequence. The remote migration ledger is still absent, so the migration
  history remains unreconciled; do not run `db push` or migration repair.
- The insert-only static-content seed was applied and verified: 69 CMS content
  records and 345 translations. The source seed does not write feedback rows.
- A read-only count before the import showed four pending and one approved
  feedback record. A later read-only count showed three pending and one
  approved. The CMS activity log also contains a `Deleted approved feedback`
  entry at 2026-12-20 07:44 UTC. The discrepancy's cause is unresolved.
- No feedback record was restored, deleted, approved, or otherwise changed to
  resolve the discrepancy. Investigate it separately before making any
  feedback changes.

The consolidated read-only preflight is stored at
`supabase/preflight-production.sql`.

## 1. Current decision

**NO-GO for production migration.**

The existing feedback system is functional, but the CMS migration baseline and remote migration-tracking state are not verified. Do not run `db push`, migration repair, or migration SQL yet.

## 2. Confirmed remote state

Read-only inspection of the linked project confirmed:

- `public.portfolio_feedback`
- `public.portfolio_feedback_rate_limits`
- `public.approved_portfolio_feedback`
- `public.portfolio_feedback_public`
- `public.submit_portfolio_feedback(text, text, text, smallint, text)`
- `public.consume_feedback_rate_limit(text, integer, integer)`
- Row-level security is enabled on both feedback tables.
- The feedback table's public SELECT policy is restricted to `approval_status = 'approved'`.
- Both public views select only `id`, `name`, `message`, `rating`, and `created_at`, and filter to approved records. They do not expose email.
- Both feedback RPCs are `SECURITY DEFINER` with `search_path=public, pg_temp`.
- The original read-only inspection counted four pending and one approved
  feedback record. The later discrepancy is documented in the current status
  update above; no feedback rows or moderation statuses were changed during
  that original inspection.

At the time of this original inspection, 22 CMS relations were missing from
`public`: projects and translations; media assets and translations; project
media and translations; journey entries and translations; services and
translations; skills and translations; page sections and translations; site
settings and translations; contact messages; admin activity; content versions;
admin notifications; career gallery items and translations. The CMS schema and
notification routines have since been provisioned separately; this did not
reconcile the migration ledger.

The two CMS buckets, `portfolio-media-staging` and `portfolio-media-public`, are absent. No policies are configured on `storage.objects`.

The `supabase_migrations` schema and `schema_migrations` relation are absent.
The CMS relations now exist from separate provisioning, but their existence
does not identify which numbered migrations ran or establish a migration
baseline.

## 3. Migration tracking

Installed CLI: Supabase CLI `2.122.1`.

Verified read-only state:

- `npx supabase migration list --linked` lists the ten local migrations.
- Every local migration's remote column is empty.
- The remote `supabase_migrations` schema and ledger relation do not exist.
- The existing feedback objects and records prove the database is not empty, but do not prove which historical migrations were applied.

**Do not run `supabase db push`.** With an absent ledger, all ten local files appear pending. The historical `20261217090000_publish_feedback_immediately.sql` deletes rejected feedback, removes `approval_status`, and changes public reads to include every remaining row. The following `20261218000000_restore_pending_feedback.sql` can then set existing rows to `approved` while restoring the status column. Replaying this history could destroy records and change moderation states.

Do not run `supabase migration repair`, reset the database, or manually create/alter the remote ledger during this task. A future migration baseline requires an authorized, separately reviewed reconciliation using evidence of the exact schema history; current catalog state alone is insufficient to identify every migration that ran.

The CMS migration sequence below is a **local review plan only**, not authorization to apply it. It remains blocked until the historical migration chain is reconciled without replaying feedback migrations.

## 4. Local migration review and corrections

The local CMS migration files were inspected in dependency order. The preflight's migration-schema check was corrected to use `to_regnamespace`, and no remote migration was run.

### `20261218100000_create_portfolio_cms.sql`

- Added `notify pgrst, 'reload schema';` after RLS policy creation.
- No feedback object is altered.

### `20261218110000_add_project_technologies.sql`

- Added an idempotent constraint replacement:
  - drops `cms_projects_technologies_nonblank` if it exists
  - recreates it only after the column exists
- Added `notify pgrst, 'reload schema';`.

### `20261218120000_create_admin_notifications.sql`

- Corrected `status_change_version` to remain nullable with a default of `0`.
- Removed the `UPDATE` and `SET NOT NULL` statements that would have modified existing feedback rows.
- The status-change trigger starts a null legacy counter at `1`; the nonnegative check remains valid for null values.
- Its pending-feedback backfill inserts notification rows into the new CMS notifications table only. It does not update, delete, or change the approval status of feedback records.
- It still adds a nullable metadata column and feedback triggers, so those statements require explicit review before any future application.

### `20261218130000_create_career_gallery_and_cms_notifications.sql`

- No correction is required for the migration's gallery table or trigger contracts.
- It intentionally grants CMS gallery access only to `service_role`.
- It does not create public gallery policies.
- The application currently reads the gallery through `SUPABASE_SECRET_KEY` server-side.

### `20261218140000_complete_cms_workflows.sql`

- Contact and notification constraints are replaced on CMS-owned tables; review the target constraint definitions before application.
- Adds the contact submission key/index and notification workflow triggers. It does not alter feedback.

## 5. Historical CMS migration sequence (not reconciled)

The verified local order is:

1. `20261218100000_create_portfolio_cms.sql` — core CMS tables, relationships, grants, RLS policies; no feedback dependency.
2. `20261218110000_add_project_technologies.sql` — requires `cms_projects`.
3. `20261218120000_create_admin_notifications.sql` — requires the CMS notification table and existing `portfolio_feedback`; reviewed correction avoids feedback-row updates.
4. `20261218130000_create_career_gallery_and_cms_notifications.sql` — requires CMS media and notification tables; adds gallery relations and `SECURITY DEFINER` notification triggers.
5. `20261218140000_complete_cms_workflows.sql` — requires CMS contact and notification tables; replaces CMS-owned constraints and adds workflow triggers/indexes.

The numbered migration sequence has not been reconciled with the remote
migration ledger. The CMS schema was provisioned separately, so its existence
does not establish which numbered migrations ran. Do not start or replay the
sequence until migration history has an approved, non-replaying baseline and a
fresh preflight has been reviewed.

Manual review must specifically confirm: stage 1's `CREATE TABLE IF NOT EXISTS` assumptions and service-role-only writes; stage 2's constraint drop/recreate; stage 3's feedback column, feedback triggers, and notification backfill; stage 4's function `search_path`, revoked execute grants, and trigger targets; and stage 5's constraint replacements and unique index. Verify all target names and dependencies immediately before any separately approved migration.

## 6. Read-only migration preflight

The authoritative preflight is `supabase/preflight-production.sql`. It contains catalog and information-schema `SELECT` statements only. The optional SQL checks below are also read-only; they do not initialize or repair migration history. Run them only when separately authorized to inspect the remote project.

```sql
do $$
declare
  conflicting_object text;
begin
  if to_regclass('public.portfolio_feedback') is null then
    raise exception 'Missing public.portfolio_feedback';
  end if;

  if to_regclass('public.portfolio_feedback_rate_limits') is null then
    raise exception 'Missing public.portfolio_feedback_rate_limits';
  end if;

  if to_regclass('public.portfolio_feedback_public') is null then
    raise exception 'Missing public.portfolio_feedback_public';
  end if;

  if not exists (
    select 1
    from pg_attribute
    where attrelid = 'public.portfolio_feedback'::regclass
      and attname = 'approval_status'
      and not attisdropped
  ) then
    raise exception 'Missing portfolio_feedback.approval_status';
  end if;

  select table_name
  into conflicting_object
  from (
    values
      ('cms_projects'),
      ('cms_project_translations'),
      ('cms_media_assets'),
      ('cms_media_asset_translations'),
      ('cms_project_media'),
      ('cms_project_media_translations'),
      ('cms_journey_entries'),
      ('cms_journey_entry_translations'),
      ('cms_services'),
      ('cms_service_translations'),
      ('cms_skills'),
      ('cms_skill_translations'),
      ('cms_page_sections'),
      ('cms_page_section_translations'),
      ('cms_site_settings'),
      ('cms_site_setting_translations'),
      ('cms_contact_messages'),
      ('cms_admin_activity'),
      ('cms_content_versions'),
      ('cms_admin_notifications'),
      ('cms_career_gallery_items'),
      ('cms_career_gallery_translations')
  ) expected(table_name)
  where to_regclass('public.' || table_name) is not null
  limit 1;

  if conflicting_object is not null then
    raise exception 'Unexpected existing CMS object: %', conflicting_object;
  end if;
end;
$$;
```

Read-only feedback and migration-tracking checks:

```sql
select
  attname,
  format_type(atttypid, atttypmod) as data_type,
  attnotnull,
  pg_get_expr(adbin, adrelid) as default_expression
from pg_attribute
left join pg_attrdef
  on pg_attrdef.adrelid = pg_attribute.attrelid
  and pg_attrdef.adnum = pg_attribute.attnum
where pg_attribute.attrelid = 'public.portfolio_feedback'::regclass
  and pg_attribute.attnum > 0
  and not pg_attribute.attisdropped
order by pg_attribute.attnum;

select approval_status, count(*)
from public.portfolio_feedback
group by approval_status
order by approval_status;

select n.nspname as schema_name, c.relname as relation_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p')
  and (
    c.relname = 'schema_migrations'
    or c.relname like '%migration%'
  )
order by n.nspname, c.relname;

select routine_name, data_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'submit_portfolio_feedback',
    'consume_feedback_rate_limit'
  );

select viewname
from pg_views
where schemaname = 'public'
  and viewname in (
    'approved_portfolio_feedback',
    'portfolio_feedback_public'
  );
```

Read-only foreign-key and constraint check:

```sql
select
  conname,
  conrelid::regclass as table_name,
  confrelid::regclass as referenced_table,
  pg_get_constraintdef(oid) as definition
from pg_constraint
where contype = 'f'
  and connamespace = 'public'::regnamespace
  and conrelid::regclass::text like 'public.cms_%'
order by conrelid::regclass::text, conname;
```

Read-only RLS and grant check:

```sql
select
  n.nspname as schema_name,
  c.relname,
  c.relrowsecurity,
  c.relforcerowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind in ('r', 'p')
  and (
    c.relname = 'portfolio_feedback'
    or c.relname = 'portfolio_feedback_rate_limits'
    or c.relname like 'cms_%'
  )
order by c.relname;

select
  grantee,
  table_name,
  privilege_type
from information_schema.table_privileges
where table_schema = 'public'
  and (
    table_name = 'portfolio_feedback'
    or table_name = 'portfolio_feedback_rate_limits'
    or table_name like 'cms_%'
  )
  and grantee in ('anon', 'authenticated', 'service_role', 'postgres')
order by table_name, grantee, privilege_type;
```

Read-only policy, trigger, function, and Storage check:

```sql
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check
from pg_policies
where schemaname = 'public'
  and (
    tablename = 'portfolio_feedback'
    or tablename like 'cms_%'
  )
order by tablename, policyname;

select
  tgname,
  tgrelid::regclass as table_name,
  tgenabled,
  pg_get_triggerdef(oid) as trigger_definition
from pg_trigger
where not tgisinternal
  and (
    tgrelid = 'public.portfolio_feedback'::regclass
    or tgrelid::regclass::text like 'public.cms_%'
  )
order by tgname;

select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as arguments,
  p.prosecdef as security_definer,
  p.proconfig as search_path_settings,
  pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and (
    p.proname like 'notify_%'
    or p.proname like 'track_%'
    or p.proname in (
      'submit_portfolio_feedback',
      'consume_feedback_rate_limit'
    )
  )
order by p.proname;

select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
where name in (
  'portfolio-media-staging',
  'portfolio-media-public'
)
order by name;

select
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;
```

## 7. Post-migration verification

Run only after an eventual, separately approved migration. Repeat
`supabase/preflight-production.sql` and compare feedback state counts with a
fresh pre-application snapshot. The original pre-import observation of four
pending and one approved is not a verified current baseline; the later
three-pending/one-approved observation and unresolved activity entry are
documented above.

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name like 'cms_%'
order by table_name;

select indexname, tablename, indexdef
from pg_indexes
where schemaname = 'public'
  and (
    indexname like 'cms_%'
    or indexname like 'portfolio_feedback_%'
  )
order by tablename, indexname;

select approval_status, count(*)
from public.portfolio_feedback
group by approval_status
order by approval_status;

select count(*) as approved_portfolio_count
from public.approved_portfolio_feedback;

select count(*) as public_feedback_count
from public.portfolio_feedback_public;

select
  grantee,
  table_name,
  privilege_type
from information_schema.table_privileges
where table_schema = 'public'
  and table_name in (
    'portfolio_feedback',
    'approved_portfolio_feedback',
    'portfolio_feedback_public'
  )
order by table_name, grantee, privilege_type;
```

## 8. Storage configuration

Read-only inspection confirmed that both named buckets are currently absent
and that `storage.objects` has no policies. The CMS SQL migrations do not
create buckets. Media workflows remain unavailable until bucket configuration
is separately approved and verified.

Required staging bucket:

- Name: `portfolio-media-staging`
- Public: `false`
- File size limit: 8 MiB
- Allowed MIME types:
  - `image/jpeg`
  - `image/png`
  - `image/webp`

No browser upload policy is required. Upload and delete operations must remain server-side through `SUPABASE_SECRET_KEY`.

Optional public bucket:

- Name: `portfolio-media-public`
- Public: `true` only if public CMS assets are to use direct public URLs.
- File size limit: 8 MiB
- Allowed MIME types:
  - `image/jpeg`
  - `image/png`
  - `image/webp`

Do not add public write policies. Public read access is separate and only for the public bucket.

## 9. Production environment variables

Required server configuration:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `FEEDBACK_RATE_LIMIT_SECRET`
- `ADMIN_PASSWORD`
- `ADMIN_SESSION_SECRET`

Contact email:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`
- `CONTACT_TO_EMAIL`
- `CONTACT_SEND_CONFIRMATION`

Optional:

- `NEXT_PUBLIC_SITE_URL` (defaults to the production origin in `siteConfig.siteUrl`; set only when overriding it with the exact HTTPS production origin)

## 10. Rollback and recovery

- Do not delete existing feedback or CMS-adjacent user content.
- Keep a database backup immediately before deployment.
- If a stage fails, stop and record the failing SQL statement and PostgreSQL error.
- Do not rerun destructive feedback migrations.
- Rollback CMS stages in reverse order only after confirming no data loss and no unexpected CMS data.
- Restore Storage buckets/objects separately if a migration stage has not changed them.
- Rebuild and redeploy only after database verification passes.

## 11. Deployment outcome

No deployment or numbered schema migration was performed during this recovery.
The insert-only static-content seed was applied as documented above. Although
the seed does not target feedback, a later read-only count showed three pending
and one approved rather than the earlier four pending and one approved; the
activity log contains a `Deleted approved feedback` entry at 2026-12-20 07:44
UTC. The cause remains unresolved, and no corrective feedback write was made.
The corrected stage-three file avoids updating existing feedback rows, but it
has not been run remotely.

Only after migration history, the five stages, Storage configuration, and
post-migration checks are separately approved and verified:

- CMS CRUD routes become usable.
- The private contact inbox becomes available.
- Admin notifications become available.
- Career gallery CMS becomes available.
- Public CMS reads remain publication-filtered.
- Public CMS data will still require application-side public integration for all static routes.

## 12. Local notification failure behavior

The authenticated notification stream sends a typed failure event and closes
when its initial query or a later poll fails. It does not keep polling a table
that has already been reported unavailable. The admin interface distinguishes
schema, permission, authentication, and network failures, offers an immediate
manual retry, and retries recoverable schema/network failures automatically
with jittered backoff from about 30 seconds up to five minutes. These retries
do not make the notification table available; the CMS migrations still require
separate reconciliation and approval.
