/* global require, process */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { NextRequest } = require("next/server");
const testModules = globalThis.__portfolioTestModules;
const { createAdminSession } = require("@/lib/admin-auth");

let queryCount = 0;
const client = {
  from() {
    queryCount += 1;
    const query = {
      select(_columns, options) {
        this.head = options?.head === true;
        return this;
      },
      order() {
        return this;
      },
      limit() {
        return this;
      },
      is() {
        return this;
      },
      update() {
        this.operation = "update";
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve({
          data: this.head ? null : [],
          count: this.head ? 0 : null,
          error: null,
        }).then(resolve, reject);
      },
    };
    return query;
  },
};

testModules.supabase = {
  createSupabaseServiceClient: () => client,
};

const { GET } = require("@/app/api/admin/notifications/route");
const { POST } = require("@/app/api/admin/notifications/read-all/route");

describe("admin notification routes", () => {
  it("denies unauthenticated notification reads without querying Supabase", async () => {
    queryCount = 0;
    const response = await GET(
      new NextRequest("http://localhost/api/admin/notifications"),
    );

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "unauthorized" });
    assert.equal(queryCount, 0);
  });

  it("requires a valid administrator session, origin, and CSRF token to mutate notifications", async () => {
    const previousPassword = process.env.ADMIN_PASSWORD;
    const previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "notification-test-password";
    process.env.ADMIN_SESSION_SECRET = "notification-test-secret-value-at-least-32";
    try {
      const session = createAdminSession();
      const invalidRequest = new NextRequest(
        "http://localhost/api/admin/notifications/read-all",
        {
          method: "POST",
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${session}; mia_admin_csrf=csrf-token`,
            origin: "http://attacker.example",
            "x-admin-csrf": "csrf-token",
          },
        },
      );
      const invalidResponse = await POST(invalidRequest);
      assert.equal(invalidResponse.status, 403);
      assert.deepEqual(await invalidResponse.json(), { error: "invalid_origin" });

      const csrfRequest = new NextRequest(
        "http://localhost/api/admin/notifications/read-all",
        {
          method: "POST",
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${session}; mia_admin_csrf=csrf-token`,
            origin: "http://localhost",
            "x-admin-csrf": "wrong-token",
          },
        },
      );
      const csrfResponse = await POST(csrfRequest);
      assert.equal(csrfResponse.status, 403);
      assert.deepEqual(await csrfResponse.json(), { error: "invalid_csrf" });

      const validRequest = new NextRequest(
        "http://localhost/api/admin/notifications/read-all",
        {
          method: "POST",
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${session}; mia_admin_csrf=csrf-token`,
            origin: "http://localhost",
            "x-admin-csrf": "csrf-token",
          },
        },
      );
      const validResponse = await POST(validRequest);
      assert.equal(validResponse.status, 200);
      assert.deepEqual(await validResponse.json(), { ok: true, updated: 0 });
    } finally {
      if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = previousPassword;
      if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
      else process.env.ADMIN_SESSION_SECRET = previousSecret;
    }
  });
});
