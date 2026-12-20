/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const sharp = require("sharp");

const projectRoot = path.resolve(__dirname, "..");
const originalLogo = path.join(
  projectRoot,
  "images",
  "Mia’s Services Tech Logo.png",
);
const publicLogo = path.join(
  projectRoot,
  "public",
  "brand",
  "mias-services-tech-logo.png",
);
const iconLogo = path.join(
  projectRoot,
  "public",
  "brand",
  "mias-services-icon.png",
);

describe("original logo assets", () => {
  it("publishes an exact copy of the original complete logo", () => {
    assert.deepEqual(
      fs.readFileSync(publicLogo),
      fs.readFileSync(originalLogo),
    );
  });

  it("provides a transparent, tightly trimmed icon-only crop", async () => {
    const metadata = await sharp(iconLogo).metadata();

    assert.equal(metadata.width, 1036);
    assert.equal(metadata.height, 800);
    assert.equal(metadata.hasAlpha, true);
  });

  it("uses the original logo in the footer and the icon crop in navigation", () => {
    const header = fs.readFileSync(
      path.join(projectRoot, "src", "components", "site-header.tsx"),
      "utf8",
    );
    const footer = fs.readFileSync(
      path.join(projectRoot, "src", "components", "site-footer.tsx"),
      "utf8",
    );

    assert.match(header, /src="\/brand\/mias-services-icon\.png"/);
    assert.match(footer, /src="\/brand\/mias-services-tech-logo\.png"/);
    assert.match(header, /aria-label=\{`\$\{siteConfig\.brand\.name\} — \$\{t\.nav\.home\}`\}/);
    assert.match(footer, /aria-label=\{`\$\{siteConfig\.brand\.name\} — \$\{t\.nav\.home\}`\}/);
  });
});
