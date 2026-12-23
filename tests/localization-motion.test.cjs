/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const { messages, languages } = require("@/i18n");
const { shouldReduceMotion } = require("@/lib/motion");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { SectionHeading } = require("@/components/section-heading");
const { AcademicHighlights } = require("@/components/academic-highlights");
const { AnnouncementTicker } = require("@/components/announcement-ticker");

function assertSameTranslationShape(reference, translated, location) {
  if (Array.isArray(reference)) {
    assert.ok(Array.isArray(translated), `${location} must be an array`);
    assert.equal(translated.length, reference.length, `${location} item count`);
    reference.forEach((value, index) =>
      assertSameTranslationShape(value, translated[index], `${location}[${index}]`),
    );
    return;
  }
  if (reference && typeof reference === "object") {
    assert.ok(translated && typeof translated === "object", `${location} must be an object`);
    assert.deepEqual(
      Object.keys(translated).sort(),
      Object.keys(reference).sort(),
      `${location} keys`,
    );
    for (const key of Object.keys(reference)) {
      assertSameTranslationShape(reference[key], translated[key], `${location}.${key}`);
    }
    return;
  }
  assert.equal(typeof translated, typeof reference, `${location} value type`);
  if (typeof translated === "string") {
    assert.ok(translated.trim().length > 0, `${location} must not be empty`);
  }
}

describe("interface translations", () => {
  it("provides complete, non-empty translations in all five languages", () => {
    const reference = messages.en;
    for (const language of languages) {
      assertSameTranslationShape(reference, messages[language], language);
    }
  });

  it("preserves natural spaces in animated page headings in every language", () => {
    for (const language of languages) {
      const pages = messages[language].pages;
      const titles = [
        pages.about.title,
        pages.projects.title,
        pages.contact.title,
        pages.feedback.title,
      ];

      for (const title of titles) {
        const markup = renderToStaticMarkup(
          React.createElement(SectionHeading, { title, motion: "words" }),
        );
        const visual = markup.match(
          /class="section-heading__word-reveal" aria-hidden="true">([\s\S]*?)<\/span><\/h2>/,
        );

        assert.ok(visual, `${language} animated heading should render`);
        const visibleText = visual[1]
          .replace(/<[^>]*>/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&#x27;|&apos;/g, "'")
          .replace(/&quot;/g, '"');
        assert.equal(visibleText, title, `${language}: ${title}`);
      }
    }
  });

  it("renders the final academic values before animation starts", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AcademicHighlights),
    );

    assert.match(markup, /BAC\+3 \(BTech\)/);
    assert.match(
      markup,
      /class="academic-highlight__qualification" aria-hidden="true"> \(BTech\)<\/span>/,
    );
    assert.match(markup, /2026/);
    assert.doesNotMatch(markup, /2023–2026/);
  });

  it("renders a single accessible ticker sequence with a hidden duplicate", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AnnouncementTicker),
    );
    const duplicate = markup.match(
      /<ul class="announcement-ticker__group announcement-ticker__group--duplicate" aria-hidden="true">([\s\S]*?)<\/ul>/,
    );

    assert.ok(duplicate);
    assert.equal((duplicate[1].match(/<li/g) ?? []).length, 12);
    assert.equal((markup.match(/<li/g) ?? []).length, 24);
  });
});

describe("reduced motion preference", () => {
  it("reduces motion when either preference requests it", () => {
    for (const [system, accessibility, expected] of [
      [false, false, false],
      [true, false, true],
      [false, true, true],
      [true, true, true],
    ]) {
      assert.equal(shouldReduceMotion(system, accessibility), expected);
    }
  });

  it("disables the new animations in both system and accessibility CSS rules", () => {
    const styles = fs.readFileSync(
      path.join(__dirname, "..", "src", "app", "globals.css"),
      "utf8",
    );
    assert.match(styles, /html\[data-reduce-motion="true"\][\s\S]*?\.portrait-orbit/);
    assert.match(styles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.portrait-orbit/);
    assert.match(styles, /html\[data-reduce-motion="true"\][\s\S]*?\.typewriter__visual/);
    assert.match(styles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.typewriter__visual/);
  });

  it("uses the reduced-motion preference for skills carousel navigation", () => {
    const carousel = fs.readFileSync(
      path.join(__dirname, "..", "src", "components", "skills-carousel.tsx"),
      "utf8",
    );
    assert.match(carousel, /shouldReduceMotion\(/);
    assert.match(
      carousel,
      /behavior:\s*prefersReducedMotion\(\)\s*\?\s*"auto"\s*:\s*"smooth"/,
    );
  });
});
