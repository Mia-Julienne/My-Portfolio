/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  validateContactPayload,
  validateFeedbackPayload,
} = require("@/lib/form-validation");

describe("contact validation", () => {
  it("rejects malformed email addresses", () => {
    const result = validateContactPayload({
      name: "Visitor",
      email: "visitor@@example.com",
      subject: "general-inquiry",
      message: "A message that is long enough to submit.",
    });

    assert.deepEqual(result.errors.email, "invalidEmail");
  });

  it("rejects an empty message", () => {
    const result = validateContactPayload({
      name: "Visitor",
      email: "visitor@example.com",
      subject: "general-inquiry",
      message: "",
    });

    assert.deepEqual(result.errors.message, "required");
  });

  it("normalizes line endings and removes control characters", () => {
    const result = validateContactPayload({
      name: "Visitor",
      email: "visitor@example.com",
      subject: "general-inquiry",
      message: "A valid message with enough detail.\r\nNext line\u0000",
    });

    assert.equal(result.success, true);
    assert.equal(result.data.message, "A valid message with enough detail.\nNext line");
  });
});

describe("feedback validation", () => {
  it("rejects invalid emails and ratings", () => {
    const result = validateFeedbackPayload({
      name: "Visitor",
      email: "invalid",
      message: "A thoughtful portfolio note.",
      rating: 6,
    });

    assert.equal(result.errors.email, "invalidEmail");
    assert.equal(result.errors.rating, "invalidRating");
  });

  it("rejects any attempt to submit an approval status", () => {
    const result = validateFeedbackPayload({
      name: "Visitor",
      email: "",
      message: "A thoughtful portfolio note.",
      rating: 5,
      approval_status: "approved",
    });

    assert.equal(result.errors.form, "unknownField");
  });

  it("rejects a filled honeypot", () => {
    const result = validateFeedbackPayload({
      name: "Visitor",
      email: "",
      message: "A thoughtful portfolio note.",
      website: "spam.example",
    });

    assert.equal(result.errors.form, "honeypot");
  });
});
