/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  consumeCmsContactRateLimit,
  deleteCmsContactMessage,
  getCmsContactMessage,
  listCmsContactMessages,
  updateCmsContactMessageStatus,
} = require("@/lib/cms/contact-repository");

const message = {
  id: "00000000-0000-4000-8000-000000000001",
  sender_name: "Visitor",
  sender_email: "visitor@example.com",
  inquiry_type: "general-inquiry",
  message: "A private message to the portfolio owner.",
  inbox_status: "unread",
  delivery_status: "accepted",
  delivery_error_code: null,
  delivered_at: "2026-12-18T12:00:00.000Z",
  created_at: "2026-12-18T11:00:00.000Z",
  updated_at: "2026-12-18T12:00:00.000Z",
};

function createClient({ rows = [message], single = message, changed = null } = {}) {
  const calls = [];
  return {
    calls,
    client: {
      rpc: async (name, args) => {
        calls.push({ type: "rpc", name, args });
        return { data: true, error: null };
      },
      from(table) {
        const call = { table, filters: [], orders: [] };
        calls.push(call);
        const builder = {
          select(columns, options) {
            call.columns = columns;
            call.options = options;
            return this;
          },
          order(column, options) {
            call.orders.push({ column, options });
            return this;
          },
          limit(value) {
            call.limit = value;
            return this;
          },
          eq(column, value) {
            call.filters.push({ operator: "eq", column, value });
            return this;
          },
          neq(column, value) {
            call.filters.push({ operator: "neq", column, value });
            return this;
          },
          or(value) {
            call.or = value;
            return this;
          },
          range(from, to) {
            call.range = [from, to];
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
            return Promise.resolve({
              data: call.operation === "update" ? changed : single,
              error: null,
            });
          },
          then(resolve, reject) {
            return Promise.resolve({ data: rows, count: rows.length, error: null })
              .then(resolve, reject);
          },
        };
        return builder;
      },
    },
  };
}

describe("CMS contact inbox repository", () => {
  it("uses bounded pagination, status filtering, safe search, and deterministic sorting", async () => {
    const { client, calls } = createClient();
    const result = await listCmsContactMessages(client, {
      status: "spam",
      search: "visitor,one%')",
      page: 3,
      pageSize: 5,
      order: "oldest",
    });

    assert.deepEqual(result, {
      messages: [message],
      total: 1,
      page: 3,
      pageSize: 5,
    });
    assert.deepEqual(calls[0].range, [10, 14]);
    assert.deepEqual(calls[0].filters, [
      { operator: "eq", column: "inbox_status", value: "spam" },
    ]);
    assert.deepEqual(calls[0].orders.map((order) => order.options.ascending), [true, true]);
    assert.equal(
      calls[0].or,
      "sender_name.ilike.%visitorone%,sender_email.ilike.%visitorone%,message.ilike.%visitorone%",
    );
  });

  it("loads an individual record by its identifier and updates status conditionally", async () => {
    const changed = { id: message.id, inbox_status: "archived" };
    const { client, calls } = createClient({ changed });

    assert.equal((await getCmsContactMessage(client, message.id)).sender_email, message.sender_email);
    assert.deepEqual(calls[0].filters, [
      { operator: "eq", column: "id", value: message.id },
    ]);
    assert.deepEqual(await updateCmsContactMessageStatus(client, message.id, "archived"), changed);
    assert.deepEqual(calls[1].filters, [
      { operator: "eq", column: "id", value: message.id },
      { operator: "neq", column: "inbox_status", value: "archived" },
    ]);
    assert.equal(calls[1].value.inbox_status, "archived");
  });

  it("limits deletion to one requested record and delegates rate limits to the database RPC", async () => {
    const { client, calls } = createClient();
    assert.equal(await deleteCmsContactMessage(client, message.id), true);
    assert.deepEqual(calls[0].filters, [
      { operator: "eq", column: "id", value: message.id },
    ]);
    assert.equal(await consumeCmsContactRateLimit(client, "a".repeat(64)), true);
    assert.deepEqual(calls[1], {
      type: "rpc",
      name: "consume_feedback_rate_limit",
      args: {
        p_subject_hash: "a".repeat(64),
        p_max_requests: 4,
        p_window_seconds: 900,
      },
    });
  });
});
