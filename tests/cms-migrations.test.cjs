/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");

const migrationsDirectory = path.resolve(__dirname, "../supabase/migrations");
const migrationFiles = fs
  .readdirSync(migrationsDirectory)
  .filter((file) => file.endsWith(".sql"))
  .sort();
const cmsMigrationName = "20261218100000_create_portfolio_cms.sql";
const projectTechnologiesMigrationName =
  "20261218110000_add_project_technologies.sql";
const cmsWorkflowsMigrationName =
  "20261218140000_complete_cms_workflows.sql";

describe("CMS database migration", () => {
  it("adds the CMS schema after existing feedback migrations", () => {
    assert.ok(migrationFiles.indexOf(cmsMigrationName) > migrationFiles.indexOf("20261218020000_fix_feedback_public_view.sql"));
    assert.ok(migrationFiles.indexOf(projectTechnologiesMigrationName) > migrationFiles.indexOf(cmsMigrationName));
  });

  it("adds a technology list without changing existing project records", () => {
    const migration = fs.readFileSync(
      path.join(migrationsDirectory, projectTechnologiesMigrationName),
      "utf8",
    );
    assert.match(migration, /alter table public\.cms_projects[\s\S]*add column if not exists technologies text\[\] not null default '\{\}'/i);
    assert.match(migration, /array_position\(technologies, ''\) is null/i);
    assert.match(migration, /drop constraint if exists cms_projects_technologies_nonblank/i);
    assert.match(migration, /notify pgrst, 'reload schema'/i);
  });

  it("keeps all CMS tables RLS-protected and public reads publication-scoped", () => {
    const migration = fs.readFileSync(
      path.join(migrationsDirectory, cmsMigrationName),
      "utf8",
    );
    const tables = [
      "cms_projects",
      "cms_project_translations",
      "cms_media_assets",
      "cms_media_asset_translations",
      "cms_project_media",
      "cms_project_media_translations",
      "cms_journey_entries",
      "cms_journey_entry_translations",
      "cms_services",
      "cms_service_translations",
      "cms_skills",
      "cms_skill_translations",
      "cms_page_sections",
      "cms_page_section_translations",
      "cms_site_settings",
      "cms_site_setting_translations",
      "cms_contact_messages",
      "cms_admin_activity",
      "cms_content_versions",
    ];

    for (const table of tables) {
      assert.match(
        migration,
        new RegExp(`alter table public\\.${table} enable row level security`, "i"),
        `${table} should have RLS enabled`,
      );
    }

    assert.match(
      migration,
      /revoke all on table[\s\S]*from public, anon, authenticated/i,
    );
    assert.match(
      migration,
      /create policy "Public can read published CMS projects"[\s\S]*publication_status = 'published'/i,
    );
    assert.doesNotMatch(
      migration,
      /grant (?:insert|update|delete|all)\b[^;]*\bto\s+(?:anon|authenticated)\b/i,
    );
    assert.doesNotMatch(
      migration,
      /portfolio_feedback[\s\S]*?(?:alter|drop|delete|update)\s/i,
    );
    assert.match(migration, /notify pgrst, 'reload schema'/i);
  });

  it("supports the existing locales and draft-safe public page content", () => {
    const migration = fs.readFileSync(
      path.join(migrationsDirectory, cmsMigrationName),
      "utf8",
    );

    assert.match(migration, /locale in \('en', 'fr', 'de', 'nl', 'es'\)/);
    assert.match(migration, /publication_status in \('draft', 'published', 'archived'\)/);
    assert.match(
      migration,
      /Public can read visible published page sections[\s\S]*is_visible/,
    );
    assert.match(
      migration,
      /Public can read published public site settings[\s\S]*is_public/,
    );
  });

  it("adds private contact idempotency and routes SEO and translation notifications", () => {
    assert.ok(
      migrationFiles.indexOf(cmsWorkflowsMigrationName) >
        migrationFiles.indexOf("20261218130000_create_career_gallery_and_cms_notifications.sql"),
    );
    const migration = fs.readFileSync(
      path.join(migrationsDirectory, cmsWorkflowsMigrationName),
      "utf8",
    );

    assert.match(migration, /add column if not exists submission_key uuid/i);
    assert.match(migration, /create unique index if not exists cms_contact_messages_submission_key_idx/i);
    assert.match(migration, /'unread', 'read', 'replied', 'archived', 'spam'/i);
    assert.match(migration, /notify_cms_contact_message_status/i);
    assert.match(migration, /event_category in \([\s\S]*?'translations'[\s\S]*?'seo'/i);
    assert.match(migration, /event_href := '\/admin\/seo'/i);
    assert.match(migration, /event_href := '\/admin\/translations'/i);
    assert.match(migration, /new\.setting_key like 'seo\.%'/i);
    assert.match(migration, /new\.setting_key like 'ui\.translations\.%'/i);
    assert.match(migration, /on conflict \(event_key\) do nothing/i);
    assert.doesNotMatch(
      migration,
      /grant (?:insert|update|delete|all)\b[^;]*\bto\s+(?:anon|authenticated)\b/i,
    );
  });

  it("creates private career gallery tables with the expected relationships", () => {
    const migration = fs.readFileSync(
      path.join(
        migrationsDirectory,
        "20261218130000_create_career_gallery_and_cms_notifications.sql",
      ),
      "utf8",
    );

    assert.match(
      migration,
      /create table if not exists public\.cms_career_gallery_items[\s\S]*publication_status text not null default 'draft'/i,
    );
    assert.match(
      migration,
      /create table if not exists public\.cms_career_gallery_translations[\s\S]*gallery_item_id[\s\S]*references public\.cms_career_gallery_items/i,
    );
    assert.match(
      migration,
      /revoke all on table[\s\S]*cms_career_gallery_items,[\s\S]*cms_career_gallery_translations[\s\S]*from public, anon, authenticated/i,
    );
    assert.match(
      migration,
      /grant all on table[\s\S]*cms_career_gallery_items,[\s\S]*cms_career_gallery_translations[\s\S]*to service_role/i,
    );
  });
});
