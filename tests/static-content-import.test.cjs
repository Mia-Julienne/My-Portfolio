/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const { messages, languages } = require("@/i18n");
const { buildStaticCmsImportRows } = require("@/lib/cms/static-content-import");
const { STATIC_CMS_JOURNEY_IDS } = require("@/lib/cms/static-import-ids");
const { buildSql } = require("../scripts/generate-static-cms-import.cjs");

describe("static portfolio CMS import", () => {
  it("maps existing localized content without creating placeholders", () => {
    const data = buildStaticCmsImportRows();
    const project = data.projects.find((item) => item.slug === "dainty-bloom");
    const frenchProject = project.translations.find(
      (translation) => translation.locale === "fr",
    );
    const profile = data.about.translations.find(
      (translation) => translation.locale === "en",
    );

    assert.equal(data.projects.length, 8);
    assert.equal(data.services.length, 6);
    assert.equal(data.skills.length, 46);
    assert.equal(data.journey.length, 8);
    assert.equal(project.publication_status, "published");
    assert.equal(project.live_url, "https://daintybloome.com");
    assert.equal(
      frenchProject.name,
      messages.fr.projects.items.daintyBloom.name,
    );
    assert.equal(
      profile.content.biography,
      messages.en.pages.about.profile.description,
    );
    assert.equal(profile.content.career_objectives, "");
  });

  it("keeps the BAC+3 (BTech) qualification in every CMS language", () => {
    const data = buildStaticCmsImportRows();
    const qualification = data.journey.find(
      (item) => item.id === STATIC_CMS_JOURNEY_IDS.btech,
    );

    for (const locale of languages) {
      const journeyTranslation = qualification.translations.find(
        (translation) => translation.locale === locale,
      );
      const profileTranslation = data.about.translations.find(
        (translation) => translation.locale === locale,
      );

      assert.match(journeyTranslation.title, /BAC\+3 \(BTech\)/);
      assert.match(journeyTranslation.description, /BAC\+3 \(BTech\)/);
      assert.match(profileTranslation.content.biography, /BAC\+3 \(BTech\)/);
    }

    assert.match(buildSql(), /BAC\+3 \(BTech\)/);
  });

  it("uses stable unique keys and leaves existing rows insert-only", () => {
    const first = buildStaticCmsImportRows();
    const second = buildStaticCmsImportRows();
    const projectSlugs = first.projects.map((item) => item.slug);
    const serviceSlugs = first.services.map((item) => item.slug);
    const skillSlugs = first.skills.map((item) => item.slug);
    const journeyIds = first.journey.map((item) => item.id);

    assert.equal(new Set(projectSlugs).size, projectSlugs.length);
    assert.equal(new Set(serviceSlugs).size, serviceSlugs.length);
    assert.equal(new Set(skillSlugs).size, skillSlugs.length);
    assert.equal(new Set(journeyIds).size, journeyIds.length);
    assert.deepEqual(
      first.projects.map((item) => item.id),
      second.projects.map((item) => item.id),
    );

    const sql = buildSql();
    assert.match(sql, /\bBEGIN;/);
    assert.match(sql, /COMMIT;\s*$/);
    assert.match(sql, /ARRAY\['Next\.js'/);
    assert.match(sql, /ARRAY\[\]::text\[\]/);
    assert.equal((sql.match(/ON CONFLICT DO NOTHING;/g) ?? []).length, 10);
    assert.doesNotMatch(sql, /\bDO UPDATE\b|\bDELETE FROM\b|\bTRUNCATE\b/i);
    assert.doesNotMatch(sql, /portfolio_feedback|storage\.buckets|cms_admin_notifications/i);
  });

  it("generates a reproducible SQL seed from the existing static sources", () => {
    const output = fs.readFileSync(
      path.resolve(__dirname, "..", "supabase", "seeds", "portfolio-static-content.sql"),
      "utf8",
    );
    assert.equal(output, buildSql());
  });
});
