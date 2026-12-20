/* global require, process */

const assert = require("node:assert/strict");
const { afterEach, beforeEach, describe, it } = require("node:test");
const {
  createAdminSession,
  verifyAdminSession,
  verifyAdminPassword,
  createCsrfToken,
  timingSafeEqualText,
  consumeAdminLoginAttemptFromHeaders,
  isValidOriginHeaders,
  authorizeAdminHeaders,
  shouldUseSecureCookies,
  resetAdminLoginAttemptsForTests,
} = require("@/lib/admin-auth");

describe("administrator authentication", () => {
  let previousPassword;
  let previousSecret;

  beforeEach(() => {
    previousPassword = process.env.ADMIN_PASSWORD;
    previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "test-administrator-password";
    process.env.ADMIN_SESSION_SECRET =
      "test-session-secret-longer-than-thirty-two-characters";
    resetAdminLoginAttemptsForTests();
  });

  afterEach(() => {
    resetAdminLoginAttemptsForTests();
    if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previousPassword;
    if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = previousSecret;
  });

  it("verifies the configured password with timing-safe comparison", () => {
    assert.equal(
      verifyAdminPassword("test-administrator-password"),
      true,
    );
    assert.equal(verifyAdminPassword("wrong-password"), false);
  });

  it("creates and verifies an expiring signed session", () => {
    const session = createAdminSession();
    assert.equal(typeof session, "string");
    assert.equal(verifyAdminSession(session), true);
    assert.equal(verifyAdminSession(`${session}x`), false);
  });

  it("creates timing-safe matching CSRF values", () => {
    const token = createCsrfToken();
    assert.equal(timingSafeEqualText(token, token), true);
    assert.equal(timingSafeEqualText(token, `${token}x`), false);
  });

  it("uses secure cookies only for HTTPS origins and not local HTTP hosts", () => {
    assert.equal(
      shouldUseSecureCookies(new Headers({
        origin: "https://portfolio.example",
        host: "portfolio.example",
      })),
      true,
    );
    assert.equal(
      shouldUseSecureCookies(new Headers({
        origin: "http://127.0.0.1:3007",
        host: "127.0.0.1:3007",
      })),
      false,
    );
  });

  it("checks same-origin submissions and rate-limits each client", () => {
    const sameOrigin = new Headers({
      origin: "https://portfolio.example",
      host: "portfolio.example",
      "x-forwarded-for": "203.0.113.10",
    });
    const crossOrigin = new Headers({
      origin: "https://attacker.example",
      host: "portfolio.example",
    });

    assert.equal(isValidOriginHeaders(sameOrigin), true);
    assert.equal(isValidOriginHeaders(crossOrigin), false);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      assert.equal(consumeAdminLoginAttemptFromHeaders(sameOrigin), true);
    }
    assert.equal(consumeAdminLoginAttemptFromHeaders(sameOrigin), false);
  });

  it("authorizes protected reads and CSRF-checked same-origin mutations", () => {
    const sessionToken = createAdminSession();
    const csrfToken = createCsrfToken();
    const headers = new Headers({
      origin: "https://portfolio.example",
      host: "portfolio.example",
      "x-admin-csrf": csrfToken,
    });

    assert.deepEqual(
      authorizeAdminHeaders({
        headers,
        sessionToken,
        csrfCookie: csrfToken,
        csrfHeader: csrfToken,
        mutation: true,
      }),
      { authorized: true },
    );
    assert.deepEqual(
      authorizeAdminHeaders({
        headers,
        mutation: false,
      }),
      { authorized: false, status: 401, error: "unauthorized" },
    );
    assert.deepEqual(
      authorizeAdminHeaders({
        headers,
        sessionToken,
        csrfCookie: csrfToken,
        csrfHeader: "wrong",
        mutation: true,
      }),
      { authorized: false, status: 403, error: "invalid_csrf" },
    );
    assert.deepEqual(
      authorizeAdminHeaders({
        headers: new Headers({
          origin: "https://attacker.example",
          host: "portfolio.example",
        }),
        sessionToken,
        csrfCookie: csrfToken,
        csrfHeader: csrfToken,
        mutation: true,
      }),
      { authorized: false, status: 403, error: "invalid_origin" },
    );
  });
});
