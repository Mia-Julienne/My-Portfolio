/* global require, process */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { NextRequest } = require("next/server");
const testModules = globalThis.__portfolioTestModules;
const { createAdminSession } = require("@/lib/admin-auth");

let queryCount = 0;
let queryErrorCode = null;

function createNotificationClient() {
  return {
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
        then(resolve, reject) {
          return Promise.resolve({
            data: this.head ? null : [],
            count: this.head ? 0 : null,
            error: queryErrorCode ? { code: queryErrorCode } : null,
          }).then(resolve, reject);
        },
      };
      return query;
    },
  };
}

let clientCreationCount = 0;
testModules.supabase = {
  createSupabaseServiceClient: () => {
    clientCreationCount += 1;
    return createNotificationClient();
  },
};

const { GET } = require("@/app/api/admin/notifications/stream/route");

describe("admin notification event stream", () => {
  it("rejects unauthenticated stream requests before creating a database client", async () => {
    clientCreationCount = 0;
    const response = await GET(
      new NextRequest("http://localhost/api/admin/notifications/stream"),
    );

    assert.equal(response.status, 401);
    assert.equal(clientCreationCount, 0);
  });

  it("sends the authorized initial snapshot and unread count", async () => {
    const previousPassword = process.env.ADMIN_PASSWORD;
    const previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "notification-stream-password";
    process.env.ADMIN_SESSION_SECRET = "notification-stream-secret-value-at-least-32";
    const abortController = new AbortController();
    try {
      const session = createAdminSession();
      const request = new NextRequest(
        "http://localhost/api/admin/notifications/stream",
        {
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${session}; mia_admin_csrf=csrf-token`,
          },
          signal: abortController.signal,
        },
      );
      const response = await GET(request);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type"), /text\/event-stream/);
      const reader = response.body.getReader();
      const chunks = [];
      while (!chunks.join("").includes("event: count")) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(new TextDecoder().decode(value));
      }
      const events = chunks.join("");
      assert.match(events, /event: status\ndata: \{"connected":true\}/);
      assert.match(events, /event: snapshot\ndata: \{"notifications":\[\],"unreadCount":0\}/);
      assert.match(events, /event: count\ndata: \{"unreadCount":0\}/);
      abortController.abort();
      await reader.cancel();

      const reconnectController = new AbortController();
      const reconnectSession = createAdminSession();
      const reconnectRequest = new NextRequest(
        "http://localhost/api/admin/notifications/stream",
        {
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${reconnectSession}; mia_admin_csrf=csrf-token`,
          },
          signal: reconnectController.signal,
        },
      );
      const reconnectResponse = await GET(reconnectRequest);
      const reconnectReader = reconnectResponse.body.getReader();
      const reconnectChunks = [];
      while (!reconnectChunks.join("").includes("event: snapshot")) {
        const { done, value } = await reconnectReader.read();
        if (done) break;
        reconnectChunks.push(new TextDecoder().decode(value));
      }
      assert.match(
        reconnectChunks.join(""),
        /event: snapshot\ndata: \{"notifications":\[\],"unreadCount":0\}/,
      );
      reconnectController.abort();
      await reconnectReader.cancel();
    } finally {
      abortController.abort();
      if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = previousPassword;
      if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
      else process.env.ADMIN_SESSION_SECRET = previousSecret;
    }
  });

  it("sends one classified stream failure without starting a polling stream when the table is unavailable", async () => {
    const previousPassword = process.env.ADMIN_PASSWORD;
    const previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "notification-stream-password";
    process.env.ADMIN_SESSION_SECRET = "notification-stream-secret-value-at-least-32";
    queryErrorCode = "PGRST205";
    queryCount = 0;
    try {
      const session = createAdminSession();
      const request = new NextRequest(
        "http://localhost/api/admin/notifications/stream",
        {
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${session}; mia_admin_csrf=csrf-token`,
          },
        },
      );
      const response = await GET(request);

      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type"), /text\/event-stream/);
      assert.match(
        await response.text(),
        /event: failure\ndata: \{"error":"cms_relation_unavailable"\}/,
      );

      queryErrorCode = "42501";
      const permissionSession = createAdminSession();
      const permissionRequest = new NextRequest(
        "http://localhost/api/admin/notifications/stream",
        {
          headers: {
            host: "localhost",
            cookie: `mia_admin_session=${permissionSession}; mia_admin_csrf=csrf-token`,
          },
        },
      );
      const permissionResponse = await GET(permissionRequest);
      assert.equal(permissionResponse.status, 200);
      assert.match(
        await permissionResponse.text(),
        /event: failure\ndata: \{"error":"cms_permission_denied"\}/,
      );
      assert.equal(queryCount, 4);
    } finally {
      queryErrorCode = null;
      if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = previousPassword;
      if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
      else process.env.ADMIN_SESSION_SECRET = previousSecret;
    }
  });
});
