/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  getCmsHomepageSource,
  getCmsTranslationSources,
  validateCmsHomepageSection,
  validateCmsTranslation,
} = require("@/lib/cms/studio-validation");
const {
  getCmsSeoSources,
  validateCmsSeoMetadata,
} = require("@/lib/cms/seo-validation");

describe("CMS homepage content validation", () => {
  it("accepts source-shaped translated sections with bounded publishing fields", () => {
    const source = getCmsHomepageSource();
    const result = validateCmsHomepageSection({
      section_key: "hero",
      publication_status: "draft",
      is_visible: true,
      sort_order: 10,
      translations: {
        en: source.en.home.hero,
        fr: source.fr.home.hero,
        de: source.de.home.hero,
        nl: source.nl.home.hero,
        es: source.es.home.hero,
      },
    });

    assert.equal(result.success, true);
  });

  it("rejects incomplete locales, empty required copy, and structural changes", () => {
    const source = getCmsHomepageSource();
    const translations = {
      en: source.en.home.hero,
      fr: source.fr.home.hero,
      de: source.de.home.hero,
      nl: source.nl.home.hero,
      es: source.es.home.hero,
    };
    assert.equal(validateCmsHomepageSection({
      section_key: "hero",
      publication_status: "draft",
      is_visible: true,
      sort_order: 0,
      translations: { en: translations.en },
    }).success, false);
    assert.equal(validateCmsHomepageSection({
      section_key: "hero",
      publication_status: "draft",
      is_visible: true,
      sort_order: 0,
      translations: {
        ...translations,
        en: { ...translations.en, intro: " " },
      },
    }).success, false);
    assert.equal(validateCmsHomepageSection({
      section_key: "hero",
      publication_status: "published",
      is_visible: true,
      sort_order: 0,
      translations: {
        ...translations,
        en: { ...translations.en, titlePhrases: [] },
      },
    }).success, false);
  });
});

describe("CMS translation validation", () => {
  it("accepts existing complete dictionaries and rejects empty required values", () => {
    const source = getCmsTranslationSources();
    assert.equal(validateCmsTranslation({ locale: "en", content: source.en }).success, true);
    assert.equal(validateCmsTranslation({
      locale: "en",
      content: {
        ...source.en,
        home: {
          ...source.en.home,
          hero: { ...source.en.home.hero, intro: "" },
        },
      },
    }).success, false);
  });

  it("rejects unknown fields and incomplete dictionary shapes", () => {
    const source = getCmsTranslationSources();
    assert.equal(validateCmsTranslation({
      locale: "fr",
      content: { ...source.fr, unexpected: "text" },
    }).success, false);
    assert.equal(validateCmsTranslation({ locale: "xx", content: source.en }).success, false);
  });
});

describe("CMS SEO metadata validation", () => {
  it("accepts existing metadata defaults and safe relative social images", () => {
    const defaults = getCmsSeoSources();
    const result = validateCmsSeoMetadata({
      ...defaults.home,
      canonical_url: "https://portfolio.example/about",
      open_graph_image: "/images/share.png",
    });
    assert.equal(result.success, true);
    assert.equal(result.data.twitter_title, defaults.home.open_graph_title);
    assert.equal(result.data.twitter_card, "summary_large_image");
    const legacy = { ...defaults.home };
    delete legacy.twitter_card;
    delete legacy.twitter_title;
    delete legacy.twitter_description;
    delete legacy.twitter_image;
    assert.equal(validateCmsSeoMetadata(legacy).success, true);
  });

  it("rejects unsafe URLs, excessive metadata, and unknown fields", () => {
    const defaults = getCmsSeoSources();
    assert.equal(validateCmsSeoMetadata({
      ...defaults.home,
      canonical_url: "javascript:alert(1)",
    }).success, false);
    assert.equal(validateCmsSeoMetadata({
      ...defaults.home,
      open_graph_image: "//untrusted.example/image.png",
    }).success, false);
    assert.equal(validateCmsSeoMetadata({
      ...defaults.home,
      twitter_image: "http://untrusted.example/image.png",
    }).success, false);
    assert.equal(validateCmsSeoMetadata({
      ...defaults.home,
      title: "x".repeat(161),
    }).success, false);
    assert.equal(validateCmsSeoMetadata({
      ...defaults.home,
      custom_json_ld: "{}",
    }).success, false);
  });
});
