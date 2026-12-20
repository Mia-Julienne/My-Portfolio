/* global require, process */

const assert = require("node:assert/strict");
const { afterEach, beforeEach, describe, it } = require("node:test");
const testModules = globalThis.__portfolioTestModules;
let contactServiceClient = null;
testModules.supabase = {
  createSupabaseServiceClient: () => contactServiceClient,
};
const { POST } = require("@/app/api/contact/route");

const smtp = {
  deliveries: [],
  options: [],
  failures: [],
  closeCount: 0,
};
let savedContactMessage = null;
let nextMessageId = 1;
let requestKey = 1;
let rateLimitAllowed = true;

function resetContactStore() {
  savedContactMessage = null;
  nextMessageId = 1;
  rateLimitAllowed = true;
  contactServiceClient = {
        rpc: async () => ({ data: rateLimitAllowed, error: null }),
        from(table) {
          let operation = "read";
          let payload = null;
          let filter = null;
          const builder = {
            upsert(value) {
              operation = "upsert";
              payload = value;
              return this;
            },
            update(value) {
              operation = "update";
              payload = value;
              return this;
            },
            select() { return this; },
            eq(column, value) {
              filter = { column, value };
              return this;
            },
            maybeSingle() {
              if (table !== "cms_contact_messages") {
                return Promise.resolve({ data: null, error: { code: "42P01" } });
              }
              if (operation === "upsert") {
                if (savedContactMessage) return Promise.resolve({ data: null, error: null });
                savedContactMessage = {
                  ...payload,
                  id: `00000000-0000-4000-8000-${String(nextMessageId++).padStart(12, "0")}`,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                };
                return Promise.resolve({ data: savedContactMessage, error: null });
              }
              if (operation === "update") {
                Object.assign(savedContactMessage, payload);
                return Promise.resolve({ data: { id: savedContactMessage.id }, error: null });
              }
              const found = savedContactMessage?.[filter?.column] === filter?.value
                ? savedContactMessage
                : null;
              return Promise.resolve({ data: found, error: null });
            },
          };
          return builder;
        },
  };
}

testModules.smtpFactory = (options) => {
  smtp.options.push(options);
  return {
    async sendMail(mail) {
      smtp.deliveries.push(mail);
      const failure = smtp.failures.shift();
      if (failure) throw failure;
      return {};
    },
    close() {
      smtp.closeCount += 1;
    },
  };
};

const environmentKeys = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_SECURE",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "CONTACT_TO_EMAIL",
  "CONTACT_SEND_CONFIRMATION",
  "FEEDBACK_RATE_LIMIT_SECRET",
];
let previousEnvironment;

const validContact = {
  name: "Emma Visitor",
  email: "visitor@example.com",
  subject: "project-collaboration",
  message: "I would like to discuss a project in more detail.",
};

function contactRequest(body, address = "192.0.2.10", key) {
  requestKey += 1;
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": address,
      "idempotency-key": key ?? `00000000-0000-4000-8000-${String(requestKey).padStart(12, "0")}`,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/contact", () => {
  beforeEach(() => {
    previousEnvironment = Object.fromEntries(
      environmentKeys.map((key) => [key, process.env[key]]),
    );
    Object.assign(process.env, {
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_USER: "portfolio@example.com",
      SMTP_PASS: "unit-test-app-password",
      SMTP_FROM: "portfolio@example.com",
      CONTACT_TO_EMAIL: "owner@example.com",
      CONTACT_SEND_CONFIRMATION: "false",
      FEEDBACK_RATE_LIMIT_SECRET: "contact-test-rate-limit-secret",
    });
    smtp.deliveries = [];
    smtp.options = [];
    smtp.failures = [];
    smtp.closeCount = 0;
    requestKey = 1;
    resetContactStore();
  });

  afterEach(() => {
    for (const key of environmentKeys) {
      const value = previousEnvironment[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    contactServiceClient = null;
  });

  it("rejects an invalid email before creating an SMTP transport", async () => {
    const response = await POST(
      contactRequest({ ...validContact, email: "not-an-email" }),
    );

    assert.equal(response.status, 400);
    assert.equal((await response.json()).fields.email, "invalidEmail");
    assert.equal(smtp.options.length, 0);
  });

  it("rejects an empty message", async () => {
    const response = await POST(contactRequest({ ...validContact, message: "" }));

    assert.equal(response.status, 400);
    assert.equal((await response.json()).fields.message, "required");
  });

  it("enforces the server-side rate limit before persistence or email delivery", async () => {
    rateLimitAllowed = false;
    const response = await POST(contactRequest(validContact, "192.0.2.15"));

    assert.equal(response.status, 429);
    assert.equal((await response.json()).error, "rate_limited");
    assert.equal(savedContactMessage, null);
    assert.equal(smtp.deliveries.length, 0);
  });

  it("reports a missing rate-limit migration instead of a generic backend failure", async () => {
    contactServiceClient = {
      rpc: async () => ({
        data: null,
        error: { code: "PGRST202" },
      }),
    };

    const response = await POST(contactRequest(validContact, "192.0.2.16"));

    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "contact_migration_required");
    assert.equal(savedContactMessage, null);
  });

  it("reports denied contact persistence without attempting SMTP delivery", async (t) => {
    t.mock.method(console, "error", () => undefined);
    contactServiceClient = {
      rpc: async () => ({ data: true, error: null }),
      from: () => ({
        upsert() { return this; },
        select() { return this; },
        maybeSingle: async () => ({ data: null, error: { code: "42501" } }),
      }),
    };

    const response = await POST(contactRequest(validContact, "192.0.2.17"));

    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "contact_permission_denied");
    assert.equal(smtp.deliveries.length, 0);
  });

  it("sends an escaped email with the visitor as reply-to", async () => {
    const response = await POST(
      contactRequest(
        { ...validContact, name: "<script>Emma</script>" },
        "192.0.2.11",
      ),
    );

    assert.equal(response.status, 200, JSON.stringify(await response.clone().json()));
    assert.deepEqual(await response.json(), {
      ok: true,
      stored: true,
      confirmationRequested: false,
      confirmationSent: false,
    });
    assert.equal(smtp.options[0].host, "smtp.gmail.com");
    assert.equal(smtp.options[0].port, 587);
    assert.equal(smtp.deliveries[0].replyTo, validContact.email);
    assert.match(smtp.deliveries[0].text, /Submitted:/);
    assert.match(smtp.deliveries[0].text, /Project collaboration/);
    assert.match(smtp.deliveries[0].html, /&lt;script&gt;Emma&lt;\/script&gt;/);
    assert.doesNotMatch(smtp.deliveries[0].html, /<script>Emma<\/script>/);
  });

  it("normalizes Gmail app passwords and ignores a mismatched from display address", async () => {
    process.env.SMTP_PASS = "unit test app password";
    process.env.SMTP_FROM =
      "Mia's Services <wrong-address@example.test>";

    const response = await POST(
      contactRequest(validContact, "192.0.2.14"),
    );

    assert.equal(response.status, 200);
    assert.equal(smtp.options[0].auth.pass, "unittestapppassword");
    assert.equal(smtp.deliveries[0].from, "Mia's Services <portfolio@example.com>");
  });

  it("returns an error when SMTP delivery fails", async (t) => {
    t.mock.method(console, "error", () => undefined);
    smtp.failures.push(new Error("mock SMTP failure"));

    const response = await POST(
      contactRequest(validContact, "192.0.2.12"),
    );

    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "email_delivery_failed");
    assert.equal(smtp.closeCount, 1);
    assert.equal(savedContactMessage.inbox_status, "unread");
    assert.equal(savedContactMessage.delivery_status, "failed");
  });

  it("reports an optional confirmation failure without hiding the inquiry", async (t) => {
    t.mock.method(console, "error", () => undefined);
    process.env.CONTACT_SEND_CONFIRMATION = "true";
    smtp.failures.push(null, new Error("mock confirmation failure"));

    const response = await POST(
      contactRequest(validContact, "192.0.2.13"),
    );

    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), {
      ok: true,
      stored: true,
      confirmationRequested: true,
      confirmationSent: false,
    });
    assert.equal(smtp.deliveries.length, 2);
  });

  it("persists once and does not resend accepted mail when a request is retried", async () => {
    const key = "00000000-0000-4000-8000-000000000099";
    const first = await POST(contactRequest(validContact, "192.0.2.20", key));
    const retry = await POST(contactRequest(validContact, "192.0.2.21", key));

    assert.equal(first.status, 200);
    assert.equal(retry.status, 200);
    assert.equal(smtp.deliveries.length, 1);
    assert.equal(savedContactMessage.inbox_status, "unread");
    assert.equal(savedContactMessage.delivery_status, "accepted");
  });

  it("rejects a conflicting retry using the same idempotency key", async () => {
    const key = "00000000-0000-4000-8000-000000000098";
    await POST(contactRequest(validContact, "192.0.2.22", key));
    const response = await POST(
      contactRequest({ ...validContact, message: `${validContact.message} another message` }, "192.0.2.23", key),
    );

    assert.equal(response.status, 409);
    assert.equal((await response.json()).error, "idempotency_conflict");
    assert.equal(smtp.deliveries.length, 1);
  });

  it("never sends or reports success when contact persistence fails", async (t) => {
    t.mock.method(console, "error", () => undefined);
    contactServiceClient = {
      rpc: async () => ({ data: true, error: null }),
        from: () => ({
          upsert() { return this; },
          select() { return this; },
          maybeSingle: async () => ({ data: null, error: { code: "42501" } }),
        }),
    };

    const response = await POST(contactRequest(validContact, "192.0.2.24"));

    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "contact_permission_denied");
    assert.equal(smtp.deliveries.length, 0);
  });
});
