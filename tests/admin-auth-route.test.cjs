/* global require, process */

const assert = require("node:assert/strict");
const { afterEach, beforeEach, describe, it } = require("node:test");
const { NextRequest } = require("next/server");
const { GET, POST } = require("@/app/api/admin/auth/route");

describe("administrator session endpoint", () => {
  let previousPassword;
  let previousSecret;

  beforeEach(() => {
    previousPassword = process.env.ADMIN_PASSWORD;
    previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "test-administrator-password";
    process.env.ADMIN_SESSION_SECRET =
      "test-session-secret-longer-than-thirty-two-characters";
  });

  afterEach(() => {
    if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previousPassword;
    if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = previousSecret;
  });

  it("reuses the CSRF cookie during concurrent authenticated session checks", async () => {
    const { createAdminSession } = require("@/lib/admin-auth");
    const session = createAdminSession();
    const firstResponse = await GET(new NextRequest("https://portfolio.example/api/admin/auth", {
      headers: { cookie: `mia_admin_session=${session}` },
    }));
    const firstBody = await firstResponse.json();
    const csrfCookie = firstResponse.cookies.get("mia_admin_csrf")?.value;

    assert.equal(firstBody.authenticated, true);
    assert.equal(typeof csrfCookie, "string");
    assert.equal(firstBody.csrfToken, csrfCookie);

    const secondResponse = await GET(new NextRequest("https://portfolio.example/api/admin/auth", {
      headers: {
        cookie: `mia_admin_session=${session}; mia_admin_csrf=${csrfCookie}`,
      },
    }));
    const secondBody = await secondResponse.json();

    assert.equal(secondBody.csrfToken, csrfCookie);
    assert.equal(secondResponse.cookies.get("mia_admin_csrf")?.value, csrfCookie);
  });

  it("returns 403 for invalid CSRF instead of reporting a password failure", async () => {
    const bootstrap = await GET(new NextRequest("http://127.0.0.1:3007/api/admin/auth", {
      headers: { host: "127.0.0.1:3007" },
    }));
    const csrfCookie = bootstrap.cookies.get("mia_admin_csrf")?.value;
    assert.equal(typeof csrfCookie, "string");

    const response = await POST(new NextRequest("http://127.0.0.1:3007/api/admin/auth", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://127.0.0.1:3007",
        host: "127.0.0.1:3007",
        cookie: `mia_admin_csrf=${csrfCookie}`,
        "x-admin-csrf": "wrong-token",
      },
      body: JSON.stringify({
        password: "test-administrator-password",
        csrfToken: "wrong-token",
      }),
    }));

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "invalid_csrf" });
  });
});
