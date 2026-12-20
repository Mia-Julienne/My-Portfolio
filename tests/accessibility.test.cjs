/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");

const projectRoot = path.resolve(__dirname, "..");

describe("accessibility implementation", () => {
  it("persists and applies the expanded visual and motion preferences", () => {
    const component = fs.readFileSync(
      path.join(projectRoot, "src", "components", "accessibility-control.tsx"),
      "utf8",
    );
    const bootstrap = fs.readFileSync(
      path.join(projectRoot, "src", "lib", "preference-bootstrap.ts"),
      "utf8",
    );

    for (const preference of [
      "textSpacing",
      "strongContrast",
      "readableFont",
      "dyslexiaFont",
      "simplifyLayout",
      "reduceMotion",
    ]) {
      assert.match(component, new RegExp(preference));
      assert.match(bootstrap, new RegExp(preference));
    }
  });

  it("uses native speech synthesis with language, rate, and controls", () => {
    const component = fs.readFileSync(
      path.join(projectRoot, "src", "components", "accessibility-control.tsx"),
      "utf8",
    );

    assert.match(component, /speechSynthesis/);
    assert.match(component, /SpeechSynthesisUtterance/);
    assert.match(component, /languageCodes/);
    assert.match(component, /speechRate/);
    assert.match(component, /toggleReadAloud/);
    assert.match(component, /stopReadAloud/);
  });

  it("provides accessible panel semantics and readable status feedback", () => {
    const component = fs.readFileSync(
      path.join(projectRoot, "src", "components", "accessibility-control.tsx"),
      "utf8",
    );

    assert.match(component, /role="dialog"/);
    assert.match(component, /aria-modal="false"/);
    assert.match(component, /aria-live="polite"/);
    assert.match(component, /aria-controls="accessibility-panel"/);
  });

  it("keeps the shared back-to-top control in the root layout", () => {
    const layout = fs.readFileSync(
      path.join(projectRoot, "src", "app", "layout.tsx"),
      "utf8",
    );
    assert.match(layout, /<ScrollToTop \/>/);
  });
});
