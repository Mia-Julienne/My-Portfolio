/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const { messages, languages } = require("@/i18n");

const serviceKeys = [
  "web",
  "mobile",
  "management",
  "uiux",
  "graphic",
  "video",
];

describe("homepage services", () => {
  it("provides the six service categories in every language", () => {
    for (const language of languages) {
      const items = messages[language].home.services.items;
      assert.deepEqual(Object.keys(items), serviceKeys);
      for (const key of serviceKeys) {
        assert.ok(items[key].title.trim());
        assert.ok(items[key].description.trim());
        assert.ok(items[key].imageAlt.trim());
        assert.ok(items[key].offerings.length > 0);
      }
    }
  });

  it("uses one original visual for each service", () => {
    const images = [
      "web-development.svg",
      "mobile-development.svg",
      "management-systems.svg",
      "uiux-development.svg",
      "graphic-design.svg",
      "video-editing.svg",
    ];

    for (const image of images) {
      const file = path.resolve(
        __dirname,
        "..",
        "public",
        "images",
        "services",
        image,
      );
      assert.ok(fs.existsSync(file), `${image} should exist`);
      assert.match(fs.readFileSync(file, "utf8"), /<svg/);
    }
  });

  it("removes the retired Google Flow and Digen AI listings", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "..", "src", "lib", "site.ts"),
      "utf8",
    );
    assert.doesNotMatch(source, /Google Flow|Digen AI/);
  });

  it("links the services heading to projects and keeps the contact CTA separate", () => {
    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "src",
        "components",
        "services-carousel.tsx",
      ),
      "utf8",
    );

    assert.match(source, /href="\/projects"/);
    assert.doesNotMatch(source, /services-section__cta|ctaTitle|ctaAction|href="\/contact"/);
  });
});
