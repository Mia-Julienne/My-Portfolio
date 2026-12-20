/* global require, process */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { NextRequest } = require("next/server");
const testModules = globalThis.__portfolioTestModules;
const { createAdminSession } = require("@/lib/admin-auth");

let recordStatus = "approved";
let queryFilters = [];
let deleteCalled = false;
let activityEntries = [];
const client = {
  from(table) {
    if (table === "cms_admin_activity") {
      return {
        insert(entry) {
          activityEntries.push(entry);
          return Promise.resolve({ error: null });
        },
      };
    }
    const query = {
      operation: "",
      update(value) {
        this.operation = "update";
        this.value = value;
        return this;
      },
      delete() {
        this.operation = "delete";
        deleteCalled = true;
        return this;
      },
      eq(column, value) {
        queryFilters.push({ column, value });
        return this;
      },
      select() {
        return this;
      },
      maybeSingle() {
        const requiresApproved = queryFilters.some(
          (filter) =>
            filter.column === "approval_status" &&
            filter.value === "approved",
        );
        if (requiresApproved && recordStatus !== "approved") {
          return Promise.resolve({ data: null, error: null });
        }
        if (this.operation === "delete") {
          recordStatus = "deleted";
          return Promise.resolve({
            data: { id: "11111111-1111-4111-8111-111111111111" },
            error: null,
          });
        }
        recordStatus = this.value.approval_status;
        return Promise.resolve({
          data: { id: "11111111-1111-4111-8111-111111111111", approval_status: recordStatus },
          error: null,
        });
      },
    };
    return query;
  },
};

testModules.supabase = {
  createSupabaseServiceClient: () => client,
};

const { DELETE, PATCH } = require("@/app/api/admin/feedback/[id]/route");
const feedbackId = "11111111-1111-4111-8111-111111111111";

function createRequest(session, csrfToken, method = "PATCH") {
  return new NextRequest(`http://localhost/api/admin/feedback/${feedbackId}`, {
    method,
    headers: {
      host: "localhost",
      origin: "http://localhost",
      cookie: `mia_admin_session=${session}; mia_admin_csrf=${csrfToken}`,
      "x-admin-csrf": csrfToken,
      "content-type": "application/json",
    },
    ...(method === "PATCH" ? { body: JSON.stringify({ action: "revoke" }) } : {}),
  });
}

describe("admin feedback revocation", () => {
  it("only returns approved feedback to pending review", async () => {
    const previousPassword = process.env.ADMIN_PASSWORD;
    const previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "feedback-moderation-password";
    process.env.ADMIN_SESSION_SECRET = "feedback-moderation-secret-value-at-least-32";
    try {
      const session = createAdminSession();
      queryFilters = [];
      recordStatus = "approved";
      const response = await PATCH(createRequest(session, "csrf-token"), {
        params: Promise.resolve({ id: feedbackId }),
      });

      describe("approved feedback deletion", () => {
        it("requires admin authorization and leaves pending feedback untouched", async () => {
          const previousPassword = process.env.ADMIN_PASSWORD;
          const previousSecret = process.env.ADMIN_SESSION_SECRET;
          process.env.ADMIN_PASSWORD = "feedback-moderation-password";
          process.env.ADMIN_SESSION_SECRET = "feedback-moderation-secret-value-at-least-32";
          try {
            queryFilters = [];
            deleteCalled = false;
            recordStatus = "pending";
            const unauthorized = await DELETE(createRequest("", "csrf-token", "DELETE"), {
              params: Promise.resolve({ id: feedbackId }),
            });
            assert.equal(unauthorized.status, 401);
            assert.equal(deleteCalled, false);

            const session = createAdminSession();
            const response = await DELETE(
              createRequest(session, "csrf-token", "DELETE"),
              { params: Promise.resolve({ id: feedbackId }) },
            );
            assert.equal(response.status, 404);
            assert.equal(deleteCalled, true);
            assert.equal(recordStatus, "pending");
            assert.deepEqual(queryFilters, [
              { column: "id", value: feedbackId },
              { column: "approval_status", value: "approved" },
            ]);
            assert.equal(activityEntries.length, 0);
          } finally {
            if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
            else process.env.ADMIN_PASSWORD = previousPassword;
            if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
            else process.env.ADMIN_SESSION_SECRET = previousSecret;
          }
        });

        it("deletes only the selected approved record, logs activity, and revalidates the homepage", async () => {
          const previousPassword = process.env.ADMIN_PASSWORD;
          const previousSecret = process.env.ADMIN_SESSION_SECRET;
          const previousRevalidatePath = testModules.revalidatePath;
          process.env.ADMIN_PASSWORD = "feedback-moderation-password";
          process.env.ADMIN_SESSION_SECRET = "feedback-moderation-secret-value-at-least-32";
          const revalidated = [];
          testModules.revalidatePath = (path) => revalidated.push(path);
          try {
            queryFilters = [];
            deleteCalled = false;
            activityEntries = [];
            recordStatus = "approved";
            const session = createAdminSession();
            const response = await DELETE(
              createRequest(session, "csrf-token", "DELETE"),
              { params: Promise.resolve({ id: feedbackId }) },
            );

            assert.equal(response.status, 200);
            assert.equal(recordStatus, "deleted");
            assert.deepEqual(queryFilters, [
              { column: "id", value: feedbackId },
              { column: "approval_status", value: "approved" },
            ]);
            assert.deepEqual(activityEntries, [
              {
                actor: "admin",
                action: "delete",
                entity_type: "feedback",
                entity_id: feedbackId,
                summary: "Deleted approved feedback",
              },
            ]);
            assert.deepEqual(revalidated, ["/"]);
          } finally {
            testModules.revalidatePath = previousRevalidatePath;
            if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
            else process.env.ADMIN_PASSWORD = previousPassword;
            if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
            else process.env.ADMIN_SESSION_SECRET = previousSecret;
          }
        });
      });

      assert.equal(response.status, 200);
      assert.equal(recordStatus, "pending");
      assert.deepEqual(queryFilters, [
        { column: "id", value: feedbackId },
        { column: "approval_status", value: "approved" },
      ]);
    } finally {
      if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = previousPassword;
      if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
      else process.env.ADMIN_SESSION_SECRET = previousSecret;
    }
  });

  it("does not revoke a rejected submission as if it were approved", async () => {
    const previousPassword = process.env.ADMIN_PASSWORD;
    const previousSecret = process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "feedback-moderation-password";
    process.env.ADMIN_SESSION_SECRET = "feedback-moderation-secret-value-at-least-32";
    try {
      const session = createAdminSession();
      queryFilters = [];
      recordStatus = "rejected";
      const response = await PATCH(createRequest(session, "csrf-token"), {
        params: Promise.resolve({ id: feedbackId }),
      });

      assert.equal(response.status, 404);
      assert.equal(recordStatus, "rejected");
    } finally {
      if (previousPassword === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = previousPassword;
      if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
      else process.env.ADMIN_SESSION_SECRET = previousSecret;
    }
  });
});
