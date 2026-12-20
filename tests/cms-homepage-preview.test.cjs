/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { messages } = require("@/i18n");
const {
  buildCmsHomepagePreviewTranslations,
} = require("@/lib/cms/homepage-preview");

describe("CMS homepage preview translations", () => {
  it("uses reviewed source copy for missing sections and validated saved copy for overrides", () => {
    const original = messages.en.home.hero;
    const savedEnglish = { ...original, intro: "Saved draft introduction" };
    const translations = Object.fromEntries(
      Object.keys(messages).map((locale) => [
        locale,
        messages[locale].home.hero,
      ]),
    );
    translations.en = savedEnglish;

    const preview = buildCmsHomepagePreviewTranslations([
      {
        section_key: "hero",
        publication_status: "draft",
        is_visible: true,
        sort_order: 0,
        translations,
      },
    ]);

    assert.equal(preview.en.hero.intro, "Saved draft introduction");
    assert.equal(preview.fr.hero.intro, messages.fr.home.hero.intro);
    assert.deepEqual(preview.en.aboutPreview, messages.en.home.aboutPreview);
    assert.equal(messages.en.home.hero.intro, original.intro);
  });

  it("fails closed when stored CMS copy no longer matches the source schema", () => {
    assert.throws(
      () =>
        buildCmsHomepagePreviewTranslations([
          {
            section_key: "hero",
            publication_status: "draft",
            is_visible: true,
            sort_order: 0,
            translations: {
              en: { unknown: "invalid" },
              fr: {},
              de: {},
              nl: {},
              es: {},
            },
          },
        ]),
      /failed content validation/,
    );
  });
});
