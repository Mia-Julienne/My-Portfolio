/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  classifySupabaseError,
  isMissingSupabaseRelation,
  isMissingSupabaseSchemaObject,
} = require("@/lib/supabase-errors");
const { CmsRepositoryError } = require("@/lib/cms/repository");
const { cmsErrorResponse } = require("@/lib/cms/api-response");
const {
  AdminApiError,
  adminErrorMessage,
} = require("@/app/admin/cms-client");

describe("Supabase error classification", () => {
  it("distinguishes missing tables, schema-cache misses, columns, and functions", () => {
    assert.equal(classifySupabaseError({ code: "42P01" }), "missing_relation");
    assert.equal(classifySupabaseError({ code: "PGRST205" }), "relation_unavailable");
    assert.equal(classifySupabaseError({ code: "PGRST204" }), "column_missing");
    assert.equal(classifySupabaseError({ code: "PGRST202" }), "function_unavailable");
    assert.equal(isMissingSupabaseRelation({ code: "PGRST204" }), false);
    assert.equal(isMissingSupabaseSchemaObject({ code: "PGRST204" }), true);
  });

  it("keeps permission, authorization, network, and timeout errors distinct", () => {
    assert.equal(classifySupabaseError({ code: "42501" }), "permission_denied");
    assert.equal(classifySupabaseError({ code: "PGRST301" }), "authentication_failed");
    assert.equal(classifySupabaseError(new TypeError("fetch failed")), "network_unavailable");
    assert.equal(classifySupabaseError({ name: "AbortError" }), "request_timeout");
  });
});

describe("CMS API failure responses", () => {
  it("returns actionable, non-sensitive codes for data-source failures", async () => {
    const cases = [
      ["42P01", "cms_table_missing", 503],
      ["PGRST205", "cms_relation_unavailable", 503],
      ["PGRST204", "cms_column_unavailable", 503],
      ["PGRST202", "cms_function_unavailable", 503],
      ["42501", "cms_permission_denied", 403],
    ];

    for (const [databaseCode, expectedCode, expectedStatus] of cases) {
      const response = cmsErrorResponse(
        new CmsRepositoryError("database detail must not be returned", databaseCode),
      );
      assert.equal(response.status, expectedStatus);
      assert.deepEqual(await response.json(), { error: expectedCode });
    }

    const networkResponse = cmsErrorResponse(new TypeError("fetch failed"));
    assert.equal(networkResponse.status, 503);
    assert.deepEqual(await networkResponse.json(), {
      error: "cms_network_unavailable",
    });
  });
});

describe("admin CMS error messages", () => {
  it("explains distinct unavailable states instead of calling every failure a migration", () => {
    assert.match(
      adminErrorMessage(new AdminApiError("cms_relation_unavailable", 503)),
      /schema cache/i,
    );
    assert.match(
      adminErrorMessage(new AdminApiError("cms_permission_denied", 403)),
      /denied access/i,
    );
    assert.match(
      adminErrorMessage(new AdminApiError("cms_network_unavailable", 503)),
      /reach Supabase/i,
    );
    assert.match(
      adminErrorMessage(new AdminApiError("unauthorized", 401)),
      /session.*sign in/i,
    );
  });
});
