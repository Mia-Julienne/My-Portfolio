/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} = require("@/lib/cms/notifications");

function createNotificationClient() {
  let record = {
    id: "00000000-0000-4000-8000-000000000501",
    read_at: null,
  };
  let updateCount = 0;

  const client = {
    from(table) {
      if (table !== "cms_admin_notifications") {
        throw new Error(`Unexpected table: ${table}`);
      }
      let operation = "read";
      const builder = {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        is() {
          return this;
        },
        update(payload) {
          operation = "update";
          if (payload.read_at) record = { ...record, read_at: payload.read_at };
          updateCount += 1;
          return this;
        },
        maybeSingle() {
          if (operation === "update") {
            return Promise.resolve({ data: { ...record }, error: null });
          }
          return Promise.resolve({ data: { ...record }, error: null });
        },
        then(resolve, reject) {
          const data = operation === "update" ? [{ id: record.id }] : [];
          return Promise.resolve({ data, count: 0, error: null }).then(
            resolve,
            reject,
          );
        },
      };
      return builder;
    },
  };

  return {
    client,
    get updateCount() {
      return updateCount;
    },
  };
}

describe("admin notification repository", () => {
  it("returns an existing notification without another update when it is already read", async () => {
    const state = createNotificationClient();
    const id = "00000000-0000-4000-8000-000000000501";

    const first = await markAdminNotificationRead(state.client, id);
    assert.equal(first.read_at !== null, true);
    assert.equal(state.updateCount, 1);

    const second = await markAdminNotificationRead(state.client, id);
    assert.equal(second.read_at !== null, true);
    assert.equal(state.updateCount, 1);
  });

  it("marks all unread notifications and returns a changed count", async () => {
    const state = createNotificationClient();

    const updated = await markAllAdminNotificationsRead(state.client);
    assert.equal(updated, 1);
  });
});
