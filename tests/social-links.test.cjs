/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { SocialLinks } = require("@/components/social-links");
const { siteConfig } = require("@/lib/site");

describe("social and contact links", () => {
  it("uses the centralized verified profile and contact URLs", () => {
    const links = Object.fromEntries(
      siteConfig.socialLinks.map((link) => [link.platform, link.href]),
    );

    assert.equal(
      links.linkedin,
      "https://linkedin.com/in/gwanmesia-emma-julienne-bidmia-844542330",
    );
    assert.equal(links.github, "https://github.com/Mia-Julienne");
    assert.equal(links.email, "mailto:julienneemma21@gmail.com");
    assert.equal(links.phone, "tel:+237681792594");
  });

  it("renders four accessible icon links with safe external behavior", () => {
    const markup = renderToStaticMarkup(
      React.createElement(SocialLinks, {
        links: siteConfig.socialLinks,
        ariaLabel: "Connect",
      }),
    );

    assert.equal((markup.match(/<a /g) ?? []).length, 4);
    assert.match(markup, /href="https:\/\/github\.com\/Mia-Julienne"/);
    assert.match(markup, /href="mailto:julienneemma21@gmail\.com"/);
    assert.match(markup, /href="tel:\+237681792594"/);
    assert.match(markup, /target="_blank" rel="noopener noreferrer"/);
    assert.doesNotMatch(markup, /href="mailto:[^"]*" target="_blank"/);
  });

  it("renders the five homepage contact icons from the shared configuration", () => {
    const home = fs.readFileSync(
      path.resolve(__dirname, "..", "src", "app", "home-page.tsx"),
      "utf8",
    );

    assert.match(home, /<SocialLinks links=\{siteConfig\.socialLinks\} \/>/);
    assert.match(home, /faWhatsapp/);
    assert.equal(siteConfig.socialLinks.length, 4);
  });
});
