/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");

const apiDirectory = path.resolve(__dirname, "../src/app/api/admin/cms");
const contactApiDirectory = path.resolve(
  __dirname,
  "../src/app/api/admin/contact-messages",
);
const globalSearchApiDirectory = path.resolve(
  __dirname,
  "../src/app/api/admin/search",
);

function findRouteFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findRouteFiles(entryPath);
    return entry.name === "route.ts" ? [entryPath] : [];
  });
}

describe("CMS API authorization contract", () => {
  it("guards every read and requires CSRF protection for every mutation", () => {
    const routeFiles = [
      ...findRouteFiles(apiDirectory),
      ...findRouteFiles(contactApiDirectory),
      ...findRouteFiles(globalSearchApiDirectory),
    ];
    assert.ok(routeFiles.length > 0);

    for (const routeFile of routeFiles) {
      const source = fs.readFileSync(routeFile, "utf8");
      const handlers = [...source.matchAll(
        /export async function (GET|POST|PUT|PATCH|DELETE)\(request: NextRequest/g,
      )];
      assert.ok(handlers.length > 0, `${routeFile} should export a route handler`);

      handlers.forEach((handler, index) => {
        const nextHandler = handlers[index + 1];
        const body = source.slice(
          handler.index,
          nextHandler ? nextHandler.index : source.length,
        );
        const method = handler[1];
        assert.match(body, /requireCmsApiAdmin\(request(?:,\s*true)?\)/);
        if (method !== "GET") {
          assert.match(body, /requireCmsApiAdmin\(request,\s*true\)/);
        }
      });
    }
  });
});
