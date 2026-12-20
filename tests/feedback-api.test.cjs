/* global require, process */

const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const { afterEach, beforeEach, describe, it } = require("node:test");
const testModules = globalThis.__portfolioTestModules;

const repository = {
  calls: [],
  result: {
    status: "submitted",
    feedback: {
      id: "saved-feedback-id",
      author: "Visitor",
      quote: "A thoughtful note about this portfolio.",
      rating: 5,
    },
  },
};
repository.submitFeedback = async (...args) => {
  repository.calls.push(args);
  return repository.result;
};

testModules.feedbackRepository = repository;
const { POST } = require("@/app/api/feedback/route");

const validFeedback = {
  name: "Visitor",
  email: "",
  message: "A thoughtful note about this portfolio.",
  rating: 5,
  website: "",
};

function feedbackRequest(body, headers = {}) {
  return new Request("http://localhost/api/feedback", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "192.0.2.30",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/feedback", () => {
  let previousSecret;

  beforeEach(() => {
    previousSecret = process.env.FEEDBACK_RATE_LIMIT_SECRET;
    process.env.FEEDBACK_RATE_LIMIT_SECRET = "test-only-rate-limit-secret";
    repository.calls = [];
    repository.result = {
      status: "submitted",
      feedback: {
        id: "saved-feedback-id",
        author: "Visitor",
        quote: "A thoughtful note about this portfolio.",
        rating: 5,
      },
    };
    testModules.revalidatedPaths = [];
    testModules.revalidatePath = (path) => {
      testModules.revalidatedPaths.push(path);
    };
  });

  afterEach(() => {
    if (previousSecret === undefined) delete process.env.FEEDBACK_RATE_LIMIT_SECRET;
    else process.env.FEEDBACK_RATE_LIMIT_SECRET = previousSecret;
  });

  it("submits valid feedback", async () => {
    repository.result.feedback.email = "private@example.test";
    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), {
      ok: true,
      feedback: {
        id: "saved-feedback-id",
        author: "Visitor",
        quote: "A thoughtful note about this portfolio.",
        rating: 5,
      },
    });
    assert.equal(repository.calls[0][0].name, "Visitor");
    assert.equal(repository.calls[0][0].rating, 5);
    assert.equal(repository.calls[0][0].email, null);
    assert.match(repository.calls[0][1], /^[0-9a-f]{64}$/);
    assert.deepEqual(testModules.revalidatedPaths, ["/"]);
  });

  it("handles concurrent direct submissions without bypassing server validation", async () => {
    const responses = await Promise.all([
      POST(feedbackRequest(validFeedback)),
      POST(feedbackRequest(validFeedback)),
    ]);

    assert.deepEqual(
      responses.map((response) => response.status),
      [201, 201],
    );
    assert.equal(repository.calls.length, 2);
    assert.deepEqual(testModules.revalidatedPaths, ["/", "/"]);
  });

  it("prefers the platform-provided forwarded address for throttling", async () => {
    const response = await POST(
      feedbackRequest(validFeedback, {
        "x-vercel-forwarded-for": "203.0.113.10",
        "x-forwarded-for": "192.0.2.99",
      }),
    );

    assert.equal(response.status, 201);
    assert.equal(
      repository.calls[0][1],
      createHmac("sha256", "test-only-rate-limit-secret")
        .update("203.0.113.10")
        .digest("hex"),
    );
  });

  it("rejects invalid direct API data before repository access", async () => {
    const response = await POST(
      feedbackRequest({
        ...validFeedback,
        email: "not-an-email",
        rating: 9,
      }),
    );

    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "invalid_submission");
    assert.equal(repository.calls.length, 0);
  });

  it("allows anonymous feedback without an email address or rating", async () => {
    const response = await POST(
      feedbackRequest({ ...validFeedback, email: "", rating: null }),
    );

    assert.equal(response.status, 201);
    assert.equal(repository.calls[0][0].email, null);
    assert.equal(repository.calls[0][0].rating, null);
  });

  it("rejects attempts to provide an approval status", async () => {
    const response = await POST(
      feedbackRequest({ ...validFeedback, approval_status: "approved" }),
    );

    assert.equal(response.status, 400);
    assert.equal(repository.calls.length, 0);
  });

  it("rejects honeypot submissions", async () => {
    const response = await POST(
      feedbackRequest({ ...validFeedback, website: "spam.example" }),
    );

    assert.equal(response.status, 400);
    assert.equal(repository.calls.length, 0);
  });

  it("returns 429 when the server-side rate limit is reached", async () => {
    repository.result = "throttled";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 429);
    assert.equal((await response.json()).error, "rate_limited");
  });

  it("returns a conflict for a duplicate and does not invalidate the homepage", async () => {
    repository.result = "duplicate";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 409);
    assert.equal((await response.json()).error, "duplicate_submission");
    assert.deepEqual(testModules.revalidatedPaths, []);
  });

  it("returns a real error when the database write fails", async () => {
    repository.result = "error";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "feedback_submission_failed");
    assert.deepEqual(testModules.revalidatedPaths, []);
  });

  it("returns an honest failure when database permissions deny the write", async () => {
    repository.result = "error";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "feedback_submission_failed");
    assert.deepEqual(testModules.revalidatedPaths, []);
  });

  it("returns a migration-required response for a missing feedback RPC", async () => {
    repository.result = "migration-required";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "feedback_migration_required");
    assert.deepEqual(testModules.revalidatedPaths, []);
  });

  it("returns a permission-denied response for database authorization failures", async () => {
    repository.result = "permission-denied";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "feedback_permission_denied");
    assert.deepEqual(testModules.revalidatedPaths, []);
  });

  it("reports missing Supabase configuration without claiming publication", async () => {
    repository.result = "unconfigured";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "feedback_not_configured");
    assert.deepEqual(testModules.revalidatedPaths, []);
  });

  it("rejects oversized requests", async () => {
    const response = await POST(
      feedbackRequest({ ...validFeedback, message: "x".repeat(9000) }),
    );

    assert.equal(response.status, 413);
    assert.equal(repository.calls.length, 0);
  });

  it("requires a configured rate-limit secret", async () => {
    process.env.FEEDBACK_RATE_LIMIT_SECRET = "";

    const response = await POST(feedbackRequest(validFeedback));

    assert.equal(response.status, 503);
    assert.equal(repository.calls.length, 0);
  });
});
