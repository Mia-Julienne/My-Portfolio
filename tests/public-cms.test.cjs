/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const {
  getCmsTranslation,
  isPublishedCmsRecord,
  mergeUniqueStrings,
} = require("@/lib/public-cms-content");

describe("public CMS fallback adapters", () => {
  it("only considers published CMS records public", () => {
    assert.equal(isPublishedCmsRecord({ publication_status: "published" }), true);
    assert.equal(isPublishedCmsRecord({ publication_status: "draft" }), false);
    assert.equal(isPublishedCmsRecord({ publication_status: "archived" }), false);
  });

  it("uses the requested locale, then English, then the first available translation", () => {
    const translations = [
      { locale: "en", title: "English title" },
      { locale: "fr", title: "Titre français" },
    ];

    assert.equal(
      getCmsTranslation(translations, "fr", "locale").title,
      "Titre français",
    );
    assert.equal(
      getCmsTranslation(translations, "de", "locale").title,
      "English title",
    );
    assert.equal(
      getCmsTranslation([], "en", "locale"),
      null,
    );
  });

  it("filters mixed CMS status data before presentation", () => {
    const records = [
      { id: "1", publication_status: "draft" },
      { id: "2", publication_status: "published" },
      { id: "3", publication_status: "archived" },
    ];
    assert.deepEqual(
      records.filter(isPublishedCmsRecord).map((record) => record.id),
      ["2"],
    );
  });

  it("falls back when the selected CMS translation is empty", () => {
    assert.equal(
      getCmsTranslation(
        [
          { locale: "en", title: "English title" },
          { locale: "fr", title: "" },
        ],
        "fr",
        "locale",
      ).title,
      "English title",
    );
    assert.equal(
      getCmsTranslation(
        [{ locale: "de", title: "" }],
        "en",
        "locale",
      ),
      null,
    );
  });

  it("merges CMS skill names with static categories without duplicates", () => {
    assert.deepEqual(
      mergeUniqueStrings(
        ["React", "Custom Framework"],
        ["React", "Next.js"],
      ),
      ["React", "Custom Framework", "Next.js"],
    );
  });

  it("invalidates public CMS routes after mutations", () => {
    const root = path.join(__dirname, "..");
    const routes = [
      "src/app/api/admin/cms/projects/route.ts",
      "src/app/api/admin/cms/projects/[id]/route.ts",
      "src/app/api/admin/cms/services/route.ts",
      "src/app/api/admin/cms/services/[id]/route.ts",
      "src/app/api/admin/cms/skills/route.ts",
      "src/app/api/admin/cms/skills/[id]/route.ts",
      "src/app/api/admin/cms/journey/route.ts",
      "src/app/api/admin/cms/journey/[id]/route.ts",
      "src/app/api/admin/cms/gallery/route.ts",
      "src/app/api/admin/cms/gallery/[id]/route.ts",
    ];
    for (const relative of routes) {
      const source = fs.readFileSync(path.join(root, relative), "utf8");
      assert.match(
        source,
        /revalidatePublicCmsPaths/,
        `${relative} must invalidate public CMS paths`,
      );
    }
  });
});
