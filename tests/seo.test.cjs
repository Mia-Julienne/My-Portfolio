/* global require, process */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const {
  getSiteOrigin,
  getProductionSiteOrigin,
  createPageMetadata,
  publicIndexablePages,
} = require("@/lib/seo");
const { siteConfig } = require("@/lib/site");
const {
  createSiteStructuredData,
  createProfilePageStructuredData,
  createProjectsStructuredData,
} = require("@/lib/structured-data");
const { StructuredData } = require("@/components/structured-data");
const sitemap = require("@/app/sitemap").default;
const robots = require("@/app/robots").default;

describe("technical SEO metadata", () => {
  it("uses the new production origin consistently across SEO outputs", () => {
    const origin = "https://mias-services237.eu.cc";
    const previousUrl = process.env.NEXT_PUBLIC_SITE_URL;
    assert.equal(siteConfig.siteUrl, origin);

    process.env.NEXT_PUBLIC_SITE_URL = origin;
    try {
      for (const { key, path } of publicIndexablePages) {
        const metadata = createPageMetadata(key, origin);
        const canonical = `${origin}${path}`;

        assert.equal(metadata.alternates.canonical, canonical);
        assert.equal(metadata.openGraph.url, canonical);
        assert.equal(
          metadata.openGraph.images[0].url,
          `${origin}/api/seo-image`,
        );
        assert.equal(
          metadata.twitter.images[0].url,
          `${origin}/api/seo-image`,
        );
      }

      const entries = sitemap();
      assert.deepEqual(
        entries.map(({ url }) => url),
        publicIndexablePages.map(({ path }) => `${origin}${path}`),
      );
      assert.equal(robots().sitemap, `${origin}/sitemap.xml`);

      const siteData = createSiteStructuredData(origin);
      const profileData = createProfilePageStructuredData(origin);
      const projectsData = createProjectsStructuredData(origin);
      assert.equal(siteData["@graph"][0]["@id"], `${origin}/#person`);
      assert.equal(siteData["@graph"][0].url, `${origin}/`);
      assert.equal(siteData["@graph"][1]["@id"], `${origin}/#website`);
      assert.equal(siteData["@graph"][1].url, `${origin}/`);
      assert.equal(profileData.url, `${origin}/about`);
      assert.equal(projectsData.url, `${origin}/projects`);
    } finally {
      if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previousUrl;
    }
  });

  it("defines unique metadata for every public page", () => {
    const metadata = publicIndexablePages.map(({ key }) =>
      createPageMetadata(key, "https://portfolio.example.test"),
    );

    assert.equal(metadata.length, 5);
    assert.equal(new Set(metadata.map((page) => page.description)).size, 5);
    assert.equal(
      new Set(metadata.map((page) => JSON.stringify(page.title))).size,
      5,
    );

    for (const [index, page] of metadata.entries()) {
      const { path } = publicIndexablePages[index];
      assert.equal(page.alternates.canonical, `https://portfolio.example.test${path}`);
      assert.equal(page.robots.index, true);
      assert.equal(page.robots.follow, true);
      assert.equal(page.openGraph.locale, "en_US");
      assert.equal(page.twitter.card, "summary_large_image");
      assert.deepEqual(page.openGraph.images[0], {
        url: "https://portfolio.example.test/api/seo-image",
        width: 1200,
        height: 630,
        alt: "Mia's Services portfolio for Gwanmesia Emma Julienne Bidmia",
      });
      assert.equal(
        page.twitter.images[0].url,
        "https://portfolio.example.test/api/seo-image",
      );
    }
  });

  it("targets distinct, content-supported search intents for public pages", () => {
    const metadata = Object.fromEntries(
      publicIndexablePages.map(({ key }) => [
        key,
        createPageMetadata(key, "https://portfolio.example.test"),
      ]),
    );

    assert.match(
      metadata.home.description,
      /software engineer and full-stack developer/i,
    );
    assert.match(
      metadata.about.description,
      /education, development experience, full-stack skills/i,
    );
    assert.match(metadata.projects.description, /KORA exam software/i);
    assert.match(metadata.contact.description, /website or mobile app development/i);
    assert.match(metadata.feedback.description, /reviewed before approved feedback appears publicly/i);
    assert.ok(
      Object.values(metadata).every(
        ({ description }) =>
          description.length >= 80 && description.length <= 160,
      ),
      "each public page should have a concise, useful description",
    );
  });

  it("does not invent a canonical origin when none is configured", () => {
    const metadata = createPageMetadata("home", null);

    assert.equal(getSiteOrigin(null), null);
    assert.equal("alternates" in metadata, false);
    assert.equal("images" in metadata.openGraph, false);
    assert.equal("images" in metadata.twitter, false);
  });

  it("rejects malformed or non-HTTPS production origins", () => {
    assert.throws(() => getSiteOrigin("not a URL"), /absolute URL/);
    assert.throws(
      () => getSiteOrigin("http://portfolio.example.test"),
      /HTTPS origin/,
    );
    assert.throws(
      () => getSiteOrigin("https://portfolio.example.test/path"),
      /HTTPS origin/,
    );
    assert.equal(
      getSiteOrigin("http://localhost:3000"),
      siteConfig.siteUrl,
    );
  });

  it("uses the configured production origin instead of localhost for indexing", () => {
    assert.equal(
      getProductionSiteOrigin("http://localhost:3000"),
      siteConfig.siteUrl,
    );
    assert.equal(getSiteOrigin(""), siteConfig.siteUrl);
    const metadata = createPageMetadata("about", "http://localhost:3000");
    assert.equal(
      metadata.alternates.canonical,
      `${siteConfig.siteUrl}/about`,
    );
    assert.equal(metadata.openGraph.url, `${siteConfig.siteUrl}/about`);
  });

  it("generates only the five public routes in sitemap and robots output", () => {
    const previousUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://portfolio.example.test";

    try {
      const entries = sitemap();
      assert.deepEqual(
        entries.map((entry) => entry.url),
        publicIndexablePages.map(
          ({ path }) => `https://portfolio.example.test${path}`,
        ),
      );
      assert.equal(robots().sitemap, "https://portfolio.example.test/sitemap.xml");
      assert.deepEqual(robots().rules, {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin-preview",
          "/api/admin",
          "/api/contact",
          "/api/feedback",
        ],
      });
      assert.deepEqual(publicIndexablePages.map(({ path }) => path), [
        "/",
        "/about",
        "/projects",
        "/contact",
        "/feedback",
      ]);
      assert.equal(new Set(entries.map(({ url }) => url)).size, entries.length);
    } finally {
      if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previousUrl;
    }
  });

  it("never publishes localhost sitemap or robots URLs in local configuration", () => {
    const previousUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";

    try {
      const entries = sitemap();
      assert.ok(entries.every(({ url }) => url.startsWith(siteConfig.siteUrl)));
      assert.ok(entries.every(({ url }) => !url.includes("localhost")));
      assert.equal(
        robots().sitemap,
        `${siteConfig.siteUrl}/sitemap.xml`,
      );
    } finally {
      if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previousUrl;
    }
  });
});

describe("JSON-LD structured data", () => {
  it("provides person, website, profile page, and supported project data", () => {
    const origin = "https://portfolio.example.test";
    const siteData = createSiteStructuredData(origin);
    const profileData = createProfilePageStructuredData(origin);
    const projectsData = createProjectsStructuredData(origin);

    assert.equal(siteData["@context"], "https://schema.org");
    assert.deepEqual(
      siteData["@graph"].map((item) => item["@type"]),
      ["Person", "WebSite"],
    );
    assert.equal(siteData["@graph"][0].name, "Gwanmesia Emma Julienne Bidmia");
    assert.equal(profileData["@type"], "ProfilePage");
    assert.equal(profileData.url, `${origin}/about`);
    assert.equal(projectsData["@type"], "CollectionPage");
    assert.equal(projectsData.mainEntity["@type"], "ItemList");
    assert.equal(projectsData.mainEntity.itemListElement.length, 8);
    assert.equal(
      projectsData.mainEntity.itemListElement.find(
        (entry) => entry.item.name === "Dayra",
      ).item.url,
      undefined,
    );

    for (const value of [siteData, profileData, projectsData]) {
      assert.doesNotThrow(() => JSON.parse(JSON.stringify(value)));
    }
  });

  it("escapes script-closing characters in serialized JSON-LD", () => {
    const html = renderToStaticMarkup(
      React.createElement(StructuredData, {
        data: { description: "</script><script>alert(1)</script>" },
      }),
    );

    assert.match(html, /\\u003c\/script>/);
    assert.doesNotMatch(html, /<\/script><script>/);
    const json = html.match(/<script[^>]*>([\s\S]*)<\/script>/)[1];
    assert.equal(JSON.parse(json).description, "</script><script>alert(1)</script>");
  });
});
