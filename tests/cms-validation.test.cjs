/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  validateCmsAbout,
  validateCmsCareerGalleryItem,
  validateCmsJourney,
  validateCmsMediaDescription,
  validateCmsProject,
  parseCmsCareerVideoUrl,
  validateCmsService,
  validateCmsSetting,
  validateCmsSkill,
} = require("@/lib/cms/validation");
const {
  inspectCmsImage,
  MAX_CMS_IMAGE_BYTES,
  validateCmsAltText,
} = require("@/lib/cms/media-validation");

const projectInput = (patch = {}) => ({
  slug: "sample-site",
  project_type: "website",
  publication_status: "draft",
  is_featured: false,
  show_on_home: false,
  sort_order: 0,
  category: null,
  completion_date: null,
  live_url: null,
  repository_url: null,
  technologies: ["React"],
  media: [],
  translation: {
    locale: "en",
    name: "",
    platform: "",
    status_label: "",
    description: "",
    details: "",
    challenges: [],
    solutions: [],
    outcomes: [],
  },
  ...patch,
});

describe("CMS input validation", () => {
  it("allows draft projects without a public title but requires one before publishing", () => {
    assert.equal(validateCmsProject(projectInput()).success, true);
    const published = projectInput({
      publication_status: "published",
      translation: { ...projectInput().translation, name: "Verified project" },
    });
    assert.equal(validateCmsProject(published).success, true);
    assert.equal(validateCmsProject(projectInput({ publication_status: "published" })).success, false);
  });

  it("validates project links, dates, technologies, and non-duplicated media relationships", () => {
    assert.equal(
      validateCmsProject(projectInput({ live_url: "javascript:alert(1)" })).success,
      false,
    );
    assert.equal(
      validateCmsProject(projectInput({ completion_date: "2026-02-31" })).success,
      false,
    );
    const duplicateMedia = "00000000-0000-4000-8000-000000000001";
    assert.equal(
      validateCmsProject(projectInput({
        media: [
          { media_asset_id: duplicateMedia, media_role: "cover", sort_order: 0, alt_text: "Cover" },
          { media_asset_id: duplicateMedia, media_role: "screenshot", sort_order: 1, alt_text: "Screen" },
        ],
      })).success,
      false,
    );
    assert.equal(
      validateCmsProject(projectInput({
        media: [
          { media_asset_id: "00000000-0000-4000-8000-000000000001", media_role: "cover", sort_order: 0, alt_text: "Cover" },
          { media_asset_id: "00000000-0000-4000-8000-000000000002", media_role: "cover", sort_order: 1, alt_text: "Second cover" },
        ],
      })).success,
      false,
    );
  });

  it("rejects journey date ranges that run backwards and validates media references", () => {
    const base = {
      entry_type: "experience",
      organization: "Organization",
      start_date: "2025-01-01",
      end_date: "2024-01-01",
      external_url: null,
      media_asset_id: null,
      publication_status: "draft",
      sort_order: 0,
      translation: { locale: "en", title: "", description: "", date_label: "" },
    };
    assert.equal(validateCmsJourney(base).success, false);
    assert.equal(validateCmsJourney({ ...base, end_date: null, media_asset_id: "not-an-id" }).success, false);
  });

  it("validates services, skills, About content, and structured settings", () => {
    assert.equal(validateCmsService({
      slug: "web-design",
      media_asset_id: null,
      publication_status: "draft",
      sort_order: 0,
      translation: { locale: "fr", title: "", description: "", offerings: [] },
    }).success, true);
    assert.equal(validateCmsSkill({
      slug: "react",
      category: "frontend",
      icon_key: "unsupported-icon",
      proficiency_label: null,
      publication_status: "draft",
      sort_order: 0,
      translation: { locale: "en", name: "", description: "" },
    }).success, false);
    assert.equal(validateCmsAbout({
      locale: "en",
      publication_status: "published",
      content: { introduction: "", biography: "", career_objectives: "" },
    }).success, false);
    assert.equal(validateCmsSetting({
      setting_key: "social.github",
      value: { url: "https://github.com/example" },
      is_public: true,
      publication_status: "published",
    }).success, true);
    assert.equal(validateCmsSetting({
      setting_key: "invalid key",
      value: {},
      is_public: false,
      publication_status: "draft",
    }).success, false);
  });

  it("validates gallery metadata, image alt text, and allowlisted HTTPS video providers", () => {
    const base = {
      item_type: "image",
      category: "university-event",
      event_date: "2025-06-01",
      location: "Campus",
      media_asset_id: "00000000-0000-4000-8000-000000000001",
      is_featured: false,
      sort_order: 0,
      publication_status: "draft",
      translation: {
        locale: "en",
        title: "A real moment",
        caption: "A short caption",
        description: "",
        alt_text: "Students at a campus event",
      },
    };
    assert.equal(validateCmsCareerGalleryItem(base).success, true);
    assert.equal(
      validateCmsCareerGalleryItem({
        ...base,
        translation: { ...base.translation, alt_text: "" },
      }).success,
      false,
    );
    assert.deepEqual(
      parseCmsCareerVideoUrl("https://youtu.be/abcdefghijk"),
      { provider: "youtube", id: "abcdefghijk" },
    );
    assert.deepEqual(
      parseCmsCareerVideoUrl("https://vimeo.com/123456"),
      { provider: "vimeo", id: "123456" },
    );
    assert.equal(parseCmsCareerVideoUrl("http://youtube.com/watch?v=abcdefghijk"), null);
    assert.equal(parseCmsCareerVideoUrl("https://youtube.com.attacker.example/watch?v=abcdefghijk"), null);
    assert.equal(
      validateCmsCareerGalleryItem({
        ...base,
        item_type: "video",
        media_asset_id: null,
        video_url: "https://example.com/video",
      }).success,
      false,
    );
  });
});

describe("CMS media validation", () => {
  it("accepts a structurally valid JPEG with matching MIME type and bounds dimensions", () => {
    const jpeg = Uint8Array.from([
      0xff, 0xd8,
      0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x01, 0x00, 0x01,
      0x03, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
      0xff, 0xd9,
    ]);
    assert.deepEqual(inspectCmsImage(jpeg, "image/jpeg"), {
      mimeType: "image/jpeg",
      extension: "jpg",
      width: 1,
      height: 1,
    });
    assert.equal(inspectCmsImage(jpeg, "image/png"), null);
    assert.equal(inspectCmsImage(jpeg.slice(0, -2), "image/jpeg"), null);
  });

  it("rejects oversized or unrecognized files and requires meaningful alt text", () => {
    assert.equal(
      inspectCmsImage(new Uint8Array(MAX_CMS_IMAGE_BYTES + 1), "image/jpeg"),
      null,
    );
    assert.equal(inspectCmsImage(new Uint8Array(64).fill(65), "image/png"), null);
    assert.equal(validateCmsAltText("   "), null);
    assert.equal(validateCmsAltText("A project cover"), "A project cover");
    assert.equal(validateCmsMediaDescription({ locale: "en", alt_text: "" }).success, false);
  });
});
