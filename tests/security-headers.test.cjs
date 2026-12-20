/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

const nextConfig = require("../next.config.ts").default;

describe("production security headers", () => {
  it("adds compatible CSP and browser hardening headers", async () => {
    const rules = await nextConfig.headers();
    const globalRule = rules.find((rule) => rule.source === "/(.*)");

    assert.ok(globalRule);
    const headers = Object.fromEntries(
      globalRule.headers.map((header) => [header.key, header.value]),
    );

    assert.match(headers["Content-Security-Policy"], /default-src 'self'/);
    assert.match(headers["Content-Security-Policy"], /script-src 'self' 'unsafe-inline'/);
    assert.match(headers["Content-Security-Policy"], /style-src 'self' 'unsafe-inline'/);
    assert.match(
      headers["Content-Security-Policy"],
      /frame-src 'self' https:\/\/www\.youtube-nocookie\.com https:\/\/player\.vimeo\.com/,
    );
    assert.match(headers["Content-Security-Policy"], /frame-ancestors 'none'/);
    assert.doesNotMatch(headers["Content-Security-Policy"], /unsafe-eval/);
    assert.equal(headers["Strict-Transport-Security"], "max-age=31536000");
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["X-Frame-Options"], "DENY");
    assert.equal(
      headers["Referrer-Policy"],
      "strict-origin-when-cross-origin",
    );
  });

  it("keeps API and document routes out of search indexes", async () => {
    const rules = await nextConfig.headers();
    const apiRule = rules.find((rule) => rule.source === "/api/:path*");
    const documentRule = rules.find(
      (rule) => rule.source === "/documents/:path*",
    );

    assert.equal(
      apiRule.headers.find((header) => header.key === "X-Robots-Tag").value,
      "noindex, nofollow",
    );
    assert.equal(
      documentRule.headers.find((header) => header.key === "X-Robots-Tag")
        .value,
      "noindex, nofollow",
    );
  });
});
