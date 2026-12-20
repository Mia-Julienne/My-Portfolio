/* global require */

const assert = require("node:assert/strict");
const { beforeEach, describe, it } = require("node:test");
const testModules = globalThis.__portfolioTestModules;

const supabase = {
  createPublicClient: null,
  createServiceClient: null,
};
testModules.supabase = {
  createSupabasePublicClient: (...args) => supabase.createPublicClient(...args),
  createSupabaseServiceClient: (...args) => supabase.createServiceClient(...args),
};

const {
  getPublicFeedback,
  submitFeedback,
} = require("@/lib/feedback-repository");

const feedback = {
  name: "Visitor",
  email: null,
  message: "A thoughtful note about the portfolio.",
  rating: 4,
};

describe("feedback repository", () => {
  beforeEach(() => {
    supabase.createPublicClient = null;
    supabase.createServiceClient = null;
  });

  it("returns the saved public record from the atomic database submission", async () => {
    let rpcName;
    let rpcArgs;
    const rpc = async (name, args) => {
      rpcName = name;
      rpcArgs = args;
      return {
        data: {
          status: "submitted",
          approval_status: "pending",
          feedback: {
            id: "saved-id",
            author: "Visitor",
            quote: "A thoughtful note about the portfolio.",
            rating: 4,
            email: "private@example.test",
          },
        },
        error: null,
      };
    };
    supabase.createServiceClient = () => ({ rpc });

    const result = await submitFeedback(feedback, "a".repeat(64));

    assert.deepEqual(result, {
      status: "submitted",
      feedback: {
        id: "saved-id",
        author: "Visitor",
        quote: "A thoughtful note about the portfolio.",
        rating: 4,
      },
    });
    assert.equal("email" in result.feedback, false);
    assert.equal(rpcName, "submit_portfolio_feedback");
    assert.deepEqual(rpcArgs, {
      p_name: feedback.name,
      p_email: feedback.email,
      p_message: feedback.message,
      p_rating: feedback.rating,
      p_subject_hash: "a".repeat(64),
    });
  });

  it("returns database throttling and duplicate results", async () => {
    let result = { status: "throttled" };
    const rpc = async () => ({ data: result, error: null });
    supabase.createServiceClient = () => ({ rpc });

    assert.equal(await submitFeedback(feedback, "b".repeat(64)), "throttled");
    result = { status: "duplicate" };
    assert.equal(await submitFeedback(feedback, "b".repeat(64)), "duplicate");
  });

  it("reports database failures instead of claiming publication", async () => {
    const rpc = async () => ({
      data: null,
      error: { code: "XX000" },
    });
    supabase.createServiceClient = () => ({ rpc });

    assert.equal(await submitFeedback(feedback, "c".repeat(64)), "error");
  });

  it("rejects a successful-looking database response unless status is pending", async () => {
    const rpc = async () => ({
      data: {
        status: "submitted",
        approval_status: "approved",
        feedback: {
          id: "saved-id",
          author: "Visitor",
          quote: feedback.message,
          rating: feedback.rating,
        },
      },
      error: null,
    });
    supabase.createServiceClient = () => ({ rpc });

    assert.equal(await submitFeedback(feedback, "d".repeat(64)), "error");
  });

  it("treats a database permission denial as a failed write", async () => {
    const rpc = async () => ({
      data: null,
      error: { code: "42501" },
    });
    supabase.createServiceClient = () => ({ rpc });

    assert.equal(
      await submitFeedback(feedback, "e".repeat(64)),
      "permission-denied",
    );
  });

  it("reports missing feedback RPC migrations separately", async () => {
    const rpc = async () => ({
      data: null,
      error: { code: "PGRST202" },
    });
    supabase.createServiceClient = () => ({ rpc });

    assert.equal(
      await submitFeedback(feedback, "f".repeat(64)),
      "migration-required",
    );
  });

  it("reads public records through an email-free public view", async () => {
    const selected = [];
    const query = {
      select(columns) {
        selected.push(columns);
        return this;
      },
      order() {
        return this;
      },
      async limit() {
        return {
          data: [
            {
              id: "approved-id",
              name: "Visitor",
              message: "A thoughtful note.",
              rating: 4,
            },
          ],
          error: null,
        };
      },
    };
    let table;
    supabase.createPublicClient = () => ({
      from(value) {
        table = value;
        return query;
      },
    });

    const result = await getPublicFeedback();

    assert.equal(result.status, "available");
    assert.deepEqual(result.feedback, [
      {
        id: "approved-id",
        author: "Visitor",
        quote: "A thoughtful note.",
        rating: 4,
      },
    ]);
    assert.equal(table, "portfolio_feedback_public");
    assert.deepEqual(selected, ["id,name,message,rating"]);
  });
});
