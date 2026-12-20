/* global require, __dirname */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const { listAdminNotifications, markAdminNotificationRead, markAllAdminNotificationsRead, deleteAdminNotification } =
  require("@/lib/cms/notifications");

function createClient({ notifications = [], unreadCount = 0 } = {}) {
  const calls = [];
  const client = {
    from(table) {
      const call = { table, filters: [] };
      calls.push(call);
      const builder = {
        select(columns, options) {
          call.columns = columns;
          call.options = options;
          return this;
        },
        order(column, options) {
          (call.orders ??= []).push({ column, options });
          return this;
        },
        limit(value) {
          call.limit = value;
          return this;
        },
        is(column, value) {
          call.filters.push({ operator: "is", column, value });
          return this;
        },
        eq(column, value) {
          call.filters.push({ operator: "eq", column, value });
          return this;
        },
        update(value) {
          call.operation = "update";
          call.value = value;
          return this;
        },
        delete() {
          call.operation = "delete";
          return this;
        },
        maybeSingle() {
          if (call.operation === "delete") {
            return Promise.resolve({
              data: { id: "notification-1" },
              error: null,
            });
          }
          if (call.operation === "update") {
            return Promise.resolve({
              data: {
                id: "notification-1",
                read_at: call.value.read_at,
              },
              error: null,
            });
          }
          return Promise.resolve({
            data: {
              id: "notification-1",
              read_at: null,
            },
            error: null,
          });
        },
        then(resolve, reject) {
          const result = call.options?.head
            ? { data: null, count: unreadCount, error: null }
            : call.operation === "update"
              ? { data: [{ id: "notification-1" }, { id: "notification-2" }], error: null }
              : { data: notifications, error: null };
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return builder;
    },
  };
  return { client, calls };
}

describe("admin notification repository", () => {
  it("lists notifications with a bounded limit and an exact unread count", async () => {
    const notification = {
      id: "notification-1",
      event_category: "feedback",
      title: "New feedback received",
      description: "A visitor submitted feedback for review.",
      href: "/admin/feedback?status=pending",
      entity_type: "feedback",
      entity_id: "feedback-1",
      created_at: "2026-01-01T00:00:00.000Z",
      read_at: null,
    };
    const { client, calls } = createClient({
      notifications: [notification],
      unreadCount: 1,
    });

    const result = await listAdminNotifications(client, 1000);

    assert.deepEqual(result, {
      notifications: [notification],
      unreadCount: 1,
    });
    assert.equal(calls[0].limit, 50);
    assert.equal(calls[1].options.head, true);
    assert.equal(calls[1].filters[0].column, "read_at");
    assert.doesNotMatch(calls[0].columns, /event_key/);
  });

  it("does not turn a missing unread count into zero", async () => {
    const { client } = createClient({ unreadCount: null });

    await assert.rejects(
      listAdminNotifications(client),
      (error) => error.code === "cms_count_unavailable",
    );
  });

  it("marks one notification read only when it is still unread", async () => {
    const { client, calls } = createClient();
    await markAdminNotificationRead(client, "notification-1");

    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0].filters, [
      { operator: "eq", column: "id", value: "notification-1" },
    ]);
    assert.deepEqual(calls[1].value, { read_at: calls[1].value.read_at });
    assert.ok(Number.isFinite(Date.parse(calls[1].value.read_at)));
    assert.deepEqual(calls[1].filters, [
      { operator: "eq", column: "id", value: "notification-1" },
      { operator: "is", column: "read_at", value: null },
    ]);
  });

  it("marks all unread notifications read and returns the changed count", async () => {
    const { client, calls } = createClient();
    assert.equal(await markAllAdminNotificationsRead(client), 2);
    assert.deepEqual(calls[0].filters, [
      { operator: "is", column: "read_at", value: null },
    ]);
  });

  it("deletes only the requested notification", async () => {
    const { client, calls } = createClient();
    assert.equal(await deleteAdminNotification(client, "notification-1"), true);
    assert.deepEqual(calls[0].filters, [
      { operator: "eq", column: "id", value: "notification-1" },
    ]);
  });
});

describe("admin notification migration contract", () => {
  it("keeps notifications private and creates idempotent feedback notices", () => {
    const migration = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "supabase",
        "migrations",
        "20261218120000_create_admin_notifications.sql",
      ),
      "utf8",
    );

    assert.match(migration, /enable row level security/i);
    assert.match(
      migration,
      /revoke all on public\.cms_admin_notifications from public, anon, authenticated/i,
    );
    assert.match(
      migration,
      /grant select, insert, update, delete\s+on public\.cms_admin_notifications to service_role/i,
    );
    assert.match(migration, /new\.approval_status is distinct from 'pending'/i);
    assert.match(migration, /on conflict \(event_key\) do nothing/i);
    assert.match(migration, /after insert on public\.portfolio_feedback/i);
    assert.match(migration, /where feedback\.approval_status = 'pending'/i);
    assert.match(
      migration,
      /add column if not exists status_change_version bigint/i,
    );
    assert.doesNotMatch(
      migration,
      /\bupdate\s+public\.portfolio_feedback\b/i,
    );
    assert.match(
      migration,
      /new\.status_change_version := coalesce\(old\.status_change_version, 0\) \+ 1/i,
    );
    assert.match(
      migration,
      /portfolio_feedback_status_change_version_check[\s\S]*status_change_version >= 0/i,
    );
  });
});
