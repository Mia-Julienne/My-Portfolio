-- Supabase production CMS migration preflight
-- Project reference: eehxmhdegzygkethsfsy
-- READ-ONLY: every statement below is a SELECT against catalog or information-schema views.
-- Do not use this script to create, update, delete, apply migrations, repair history, or access secrets.
-- It intentionally excludes 20261217090000_publish_feedback_immediately.sql.

-- 01. Migration-tracking infrastructure
SELECT
  'migration_tracking' AS section,
  n.nspname AS schema_name,
  c.relname AS relation_name,
  c.relkind,
  CASE
    WHEN c.relname = 'schema_migrations' AND n.nspname = 'supabase_migrations'
      THEN 'The CLI migration ledger relation is present'
    ELSE 'Migration-like relation present; verify ownership and meaning'
  END AS meaning
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind IN ('r', 'p')
  AND (
    c.relname = 'schema_migrations'
    OR c.relname LIKE '%migration%'
  )
ORDER BY n.nspname, c.relname;

-- 01B. Explicit migration-ledger presence summary
SELECT
  'migration_tracking_summary' AS section,
  to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS schema_migrations_exists,
  to_regnamespace('supabase_migrations') IS NOT NULL AS supabase_migrations_schema_exists;

-- 01C. Migration-ledger columns, if the Supabase migration relation exists
SELECT
  'migration_tracking_columns' AS section,
  table_schema,
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'supabase_migrations'
  AND table_name = 'schema_migrations'
ORDER BY ordinal_position;

-- 02. Existing feedback tables
SELECT
  'feedback_tables' AS section,
  table_schema,
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'portfolio_feedback',
    'portfolio_feedback_rate_limits'
  )
ORDER BY table_name;

-- 03. Feedback table columns and defaults
SELECT
  'feedback_columns' AS section,
  c.table_name,
  c.ordinal_position,
  c.column_name,
  c.data_type,
  c.udt_name,
  c.is_nullable,
  c.column_default
FROM information_schema.columns c
WHERE c.table_schema = 'public'
  AND c.table_name IN (
    'portfolio_feedback',
    'portfolio_feedback_rate_limits'
  )
ORDER BY c.table_name, c.ordinal_position;

-- 04. Feedback approval constraint and all feedback table constraints
SELECT
  'feedback_constraints' AS section,
  conrelid::regclass::text AS table_name,
  conname AS constraint_name,
  contype AS constraint_type,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
  AND conrelid IN (
    'public.portfolio_feedback'::regclass,
    'public.portfolio_feedback_rate_limits'::regclass
  )
ORDER BY table_name, conname;

-- 05. Feedback views
SELECT
  'feedback_views' AS section,
  schemaname,
  viewname,
  definition
FROM pg_views
WHERE schemaname = 'public'
  AND viewname IN (
    'approved_portfolio_feedback',
    'portfolio_feedback_public'
  )
ORDER BY viewname;

-- 06. Feedback functions and SQL definitions
SELECT
  'feedback_functions' AS section,
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.prosecdef AS security_definer,
  p.proconfig AS search_path_settings,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'submit_portfolio_feedback',
    'consume_feedback_rate_limit'
  )
ORDER BY p.proname, pg_get_function_identity_arguments(p.oid);

-- 07. Feedback RLS status
SELECT
  'feedback_rls' AS section,
  n.nspname AS schema_name,
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND c.relname IN (
    'portfolio_feedback',
    'portfolio_feedback_rate_limits'
  )
ORDER BY c.relname;

-- 08. Feedback RLS policies
SELECT
  'feedback_policies' AS section,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'portfolio_feedback',
    'portfolio_feedback_rate_limits'
  )
ORDER BY tablename, policyname;

-- 09. Feedback approval state counts
SELECT
  'feedback_status_counts' AS section,
  approval_status,
  count(*) AS record_count
FROM public.portfolio_feedback
GROUP BY approval_status
ORDER BY approval_status;

-- 10. Feedback indexes
SELECT
  'feedback_indexes' AS section,
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'portfolio_feedback',
    'portfolio_feedback_rate_limits'
  )
ORDER BY tablename, indexname;

-- 11. Feedback and CMS migration objects
SELECT
  'cms_expected_objects' AS section,
  expected.object_name,
  to_regclass('public.' || expected.object_name) IS NOT NULL AS object_exists
FROM (
  VALUES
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
) AS expected(object_name)
ORDER BY expected.object_name;

-- 12. Existing CMS tables
SELECT
  'cms_tables' AS section,
  table_schema,
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND (
    table_name LIKE 'cms_%'
  )
ORDER BY table_name;

-- 13. Existing CMS columns
SELECT
  'cms_columns' AS section,
  c.table_name,
  c.ordinal_position,
  c.column_name,
  c.data_type,
  c.udt_name,
  c.is_nullable,
  c.column_default
FROM information_schema.columns c
WHERE c.table_schema = 'public'
  AND c.table_name LIKE 'cms_%'
ORDER BY c.table_name, c.ordinal_position;

-- 14. Key CMS columns required by the repositories
SELECT
  'cms_required_columns' AS section,
  required.table_name,
  required.column_name,
  EXISTS (
    SELECT 1
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = required.table_name
      AND c.column_name = required.column_name
  ) AS column_exists
FROM (
  VALUES
    ('cms_projects', 'technologies'),
    ('cms_projects', 'publication_status'),
    ('cms_project_translations', 'project_id'),
    ('cms_project_translations', 'locale'),
    ('cms_media_assets', 'bucket_id'),
    ('cms_media_assets', 'publication_status'),
    ('cms_project_media', 'project_id'),
    ('cms_project_media', 'media_asset_id'),
    ('cms_project_media', 'media_role'),
    ('cms_journey_entries', 'entry_type'),
    ('cms_journey_entries', 'publication_status'),
    ('cms_journey_entry_translations', 'journey_entry_id'),
    ('cms_services', 'slug'),
    ('cms_services', 'media_asset_id'),
    ('cms_services', 'publication_status'),
    ('cms_service_translations', 'service_id'),
    ('cms_skills', 'category'),
    ('cms_skills', 'icon_key'),
    ('cms_skills', 'publication_status'),
    ('cms_skill_translations', 'skill_id'),
    ('cms_page_sections', 'page_key'),
    ('cms_page_sections', 'section_key'),
    ('cms_page_sections', 'publication_status'),
    ('cms_site_settings', 'setting_key'),
    ('cms_site_settings', 'value'),
    ('cms_contact_messages', 'submission_key'),
    ('cms_contact_messages', 'inbox_status'),
    ('cms_contact_messages', 'delivery_status'),
    ('cms_admin_notifications', 'event_key'),
    ('cms_admin_notifications', 'event_category'),
    ('cms_career_gallery_items', 'item_type'),
    ('cms_career_gallery_items', 'category'),
    ('cms_career_gallery_items', 'media_asset_id'),
    ('cms_career_gallery_items', 'video_provider'),
    ('cms_career_gallery_items', 'video_id'),
    ('cms_career_gallery_items', 'publication_status'),
    ('cms_career_gallery_translations', 'gallery_item_id'),
    ('cms_career_gallery_translations', 'locale')
) AS required(table_name, column_name)
ORDER BY required.table_name, required.column_name;

-- 15. Foreign keys and CMS dependencies
SELECT
  'cms_foreign_keys' AS section,
  conname AS constraint_name,
  conrelid::regclass::text AS table_name,
  confrelid::regclass::text AS referenced_table,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
  AND contype = 'f'
  AND (
    conrelid::regclass::text LIKE 'public.cms_%'
    OR confrelid::regclass::text LIKE 'public.cms_%'
  )
ORDER BY conrelid::regclass::text, conname;



-- 16. CMS constraints
SELECT
  'cms_constraints' AS section,
  conrelid::regclass::text AS table_name,
  conname AS constraint_name,
  contype AS constraint_type,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
  AND conrelid::regclass::text LIKE 'public.cms_%'
ORDER BY conrelid::regclass::text, conname;

-- 17. CMS indexes
SELECT
  'cms_indexes' AS section,
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename LIKE 'cms_%'
ORDER BY tablename, indexname;

-- 18. CMS RLS status
SELECT
  'cms_rls' AS section,
  n.nspname AS schema_name,
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND c.relname LIKE 'cms_%'
ORDER BY c.relname;

-- 19. Every public CMS policy
SELECT
  'cms_policies' AS section,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename LIKE 'cms_%'
ORDER BY tablename, policyname;

-- 20. Table privileges, including PUBLIC grants
SELECT
  'table_privileges' AS section,
  n.nspname AS schema_name,
  c.relname AS table_name,
  COALESCE(r.rolname, 'PUBLIC') AS grantee,
  a.privilege_type
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN LATERAL aclexplode(
  COALESCE(c.relacl, acldefault('r', c.relowner))
) a
LEFT JOIN pg_roles r ON r.oid = a.grantee
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND (
    c.relname = 'portfolio_feedback'
    OR c.relname = 'portfolio_feedback_rate_limits'
    OR c.relname = 'approved_portfolio_feedback'
    OR c.relname = 'portfolio_feedback_public'
    OR c.relname LIKE 'cms_%'
  )
ORDER BY c.relname, grantee, a.privilege_type;

-- 21. Effective table access for privileged API roles
SELECT
  'effective_table_access' AS section,
  r.rolname,
  c.relname AS table_name,
  has_table_privilege(r.rolname, c.oid, 'SELECT') AS can_select,
  has_table_privilege(r.rolname, c.oid, 'INSERT') AS can_insert,
  has_table_privilege(r.rolname, c.oid, 'UPDATE') AS can_update,
  has_table_privilege(r.rolname, c.oid, 'DELETE') AS can_delete,
  has_table_privilege(r.rolname, c.oid, 'TRUNCATE') AS can_truncate
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN pg_roles r
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND r.rolname IN ('anon', 'authenticated', 'service_role', 'postgres')
  AND (
    c.relname = 'portfolio_feedback'
    OR c.relname = 'portfolio_feedback_rate_limits'
    OR c.relname = 'approved_portfolio_feedback'
    OR c.relname = 'portfolio_feedback_public'
    OR c.relname LIKE 'cms_%'
  )
ORDER BY c.relname, r.rolname;

-- 22. CMS and feedback function privileges
SELECT
  'function_privileges' AS section,
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  COALESCE(r.rolname, 'PUBLIC') AS grantee,
  a.privilege_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
CROSS JOIN LATERAL aclexplode(
  COALESCE(p.proacl, acldefault('f', p.proowner))
) a
LEFT JOIN pg_roles r ON r.oid = a.grantee
WHERE n.nspname = 'public'
  AND (
    p.proname LIKE 'notify_%'
    OR p.proname LIKE 'track_%'
    OR p.proname IN (
      'submit_portfolio_feedback',
      'consume_feedback_rate_limit'
    )
  )
ORDER BY p.proname, pg_get_function_identity_arguments(p.oid), grantee;

-- 22B. Effective function execution for API roles
SELECT
  'effective_function_access' AS section,
  r.rolname,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  has_function_privilege(
    r.rolname,
    p.oid,
    'EXECUTE'
  ) AS can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
CROSS JOIN pg_roles r
WHERE n.nspname = 'public'
  AND r.rolname IN ('anon', 'authenticated', 'service_role', 'postgres')
  AND (
    p.proname LIKE 'notify_%'
    OR p.proname LIKE 'track_%'
    OR p.proname IN (
      'submit_portfolio_feedback',
      'consume_feedback_rate_limit'
    )
  )
ORDER BY p.proname, r.rolname;

-- 23. CMS and feedback function definitions
SELECT
  'function_definitions' AS section,
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.prosecdef AS security_definer,
  p.proconfig AS search_path_settings,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND (
    p.proname LIKE 'notify_%'
    OR p.proname LIKE 'track_%'
    OR p.proname IN (
      'submit_portfolio_feedback',
      'consume_feedback_rate_limit'
    )
  )
ORDER BY p.proname, pg_get_function_identity_arguments(p.oid);

-- 24. Notification triggers and feedback triggers
SELECT
  'notification_triggers' AS section,
  t.tgname AS trigger_name,
  c.relname AS table_name,
  t.tgenabled AS enabled,
  pg_get_triggerdef(t.oid) AS trigger_definition
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND NOT t.tgisinternal
  AND (
    c.relname = 'portfolio_feedback'
    OR c.relname LIKE 'cms_%'
  )
ORDER BY c.relname, t.tgname;

-- 25. CMS and feedback triggers grouped by function target
SELECT
  'trigger_function_targets' AS section,
  c.relname AS table_name,
  t.tgname AS trigger_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_proc p ON p.oid = t.tgfoid
WHERE n.nspname = 'public'
  AND NOT t.tgisinternal
  AND (
    c.relname = 'portfolio_feedback'
    OR c.relname LIKE 'cms_%'
  )
ORDER BY c.relname, t.tgname;

-- 26. Storage buckets
SELECT
  'storage_buckets' AS section,
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types,
  created_at,
  updated_at
FROM storage.buckets
WHERE name IN (
  'portfolio-media-staging',
  'portfolio-media-public'
)
ORDER BY name;

-- 28. Storage object policies
SELECT
  'storage_object_policies' AS section,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;

-- 29. Storage object table effective privileges
SELECT
  'storage_object_privileges' AS section,
  r.rolname,
  has_table_privilege(r.rolname, 'storage.objects'::regclass, 'SELECT') AS can_select,
  has_table_privilege(r.rolname, 'storage.objects'::regclass, 'INSERT') AS can_insert,
  has_table_privilege(r.rolname, 'storage.objects'::regclass, 'UPDATE') AS can_update,
  has_table_privilege(r.rolname, 'storage.objects'::regclass, 'DELETE') AS can_delete
FROM pg_roles r
WHERE r.rolname IN ('anon', 'authenticated', 'service_role', 'postgres')
ORDER BY r.rolname;

-- 30. Migration-stage conflict summary
SELECT
  'migration_stage_summary' AS section,
  stage_number,
  migration_name,
  dependencies,
  conflict_risk
FROM (
  VALUES
    (
      1,
      '20261218100000_create_portfolio_cms.sql',
      'Requires existing feedback objects and public/ extensions only',
      'No confirmed existing CMS tables is required before this stage'
    ),
    (
      2,
      '20261218110000_add_project_technologies.sql',
      'Requires cms_projects from Stage 1',
      'Verify cms_projects.technologies and cms_projects_technologies_nonblank do not conflict'
    ),
    (
      3,
      '20261218120000_create_admin_notifications.sql',
      'Requires Stage 1 CMS foundation and existing portfolio_feedback',
      'Verify status_change_version, feedback triggers, notification constraint and indexes'
    ),
    (
      4,
      '20261218130000_create_career_gallery_and_cms_notifications.sql',
      'Requires cms_media_assets and cms_admin_notifications',
      'Verify gallery tables, gallery foreign keys, trigger names and notification categories'
    ),
    (
      5,
      '20261218140000_complete_cms_workflows.sql',
      'Requires cms_contact_messages and cms_admin_notifications',
      'Verify submission_key, inbox constraint, notification category constraint and trigger names'
    )
) AS stages(stage_number, migration_name, dependencies, conflict_risk)
ORDER BY stage_number;

-- 31. Overall readiness indicators
SELECT
  'readiness_indicators' AS section,
  to_regclass('public.portfolio_feedback') IS NOT NULL AS feedback_table_exists,
  to_regclass('public.portfolio_feedback_rate_limits') IS NOT NULL AS rate_limit_table_exists,
  to_regclass('public.approved_portfolio_feedback') IS NOT NULL AS approved_view_exists,
  to_regclass('public.portfolio_feedback_public') IS NOT NULL AS public_feedback_view_exists,
  EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'submit_portfolio_feedback'
  ) AS submit_feedback_rpc_exists,
  EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'consume_feedback_rate_limit'
  ) AS rate_limit_rpc_exists,
  NOT EXISTS (
    SELECT 1
    FROM (
      VALUES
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
    ) AS expected(object_name)
    WHERE to_regclass('public.' || object_name) IS NOT NULL
  ) AS no_cms_objects_exist,
  to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS migration_ledger_exists;
