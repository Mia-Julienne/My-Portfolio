/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { FeedbackSection } = require("@/components/feedback-section");
const { messages } = require("@/i18n");

function renderFeedback(feedback, status = "available") {
  return renderToStaticMarkup(
    React.createElement(FeedbackSection, { feedback, status }),
  );
}

describe("public feedback presentation", () => {
  it("renders a compact card for one approved review and omits absent ratings", () => {
    const markup = renderFeedback([
      {
        id: "approved-1",
        author: "A real reviewer",
        quote: "A single approved review with its original wording.",
        rating: null,
      },
    ]);

    assert.match(markup, /feedback-showcase/);
    assert.match(markup, /class="feedback-card"/);
    assert.equal(
      (markup.match(/A single approved review with its original wording\./g) ?? []).length,
      1,
    );
    assert.match(markup, /A real reviewer/);
    assert.match(markup, /class="feedback-avatar" aria-hidden="true">AR<\/span>/);
    assert.doesNotMatch(markup, /feedback-card__rating/);
  });

  it("renders every approved review as a compact card", () => {
    const markup = renderFeedback([
      {
        id: "approved-1",
        author: "First reviewer",
        quote: "The featured review remains unchanged.",
        rating: 5,
      },
      {
        id: "approved-2",
        author: "Second reviewer",
        quote: "The supporting review remains unchanged.",
        rating: 3,
      },
    ]);

    assert.equal((markup.match(/class="feedback-card"/g) ?? []).length, 2);
    assert.match(markup, /The featured review remains unchanged\./);
    assert.match(markup, /The supporting review remains unchanged\./);
    assert.match(markup, /class="feedback-avatar" aria-hidden="true">FR<\/span>/);
    assert.match(markup, /class="feedback-avatar" aria-hidden="true">SR<\/span>/);
    assert.match(markup, /aria-label="Rating: 5 out of 5 stars"/);
    assert.match(markup, /aria-label="Rating: 3 out of 5 stars"/);
  });

  it("shows a localized loading state without presenting placeholder reviews", () => {
    const markup = renderFeedback([], "loading");
    assert.match(markup, /role="status" aria-busy="true"/);
    assert.ok(markup.includes(messages.en.home.feedback.loading));
    assert.doesNotMatch(markup, /feedback-card"/);
  });

  it("shows a genuine empty state only when the approved source is available", () => {
    const emptyMarkup = renderFeedback([]);
    assert.ok(emptyMarkup.includes(messages.en.home.feedback.empty));
    assert.doesNotMatch(emptyMarkup, /feedback-featured|feedback-card"/);

    for (const status of ["error", "unconfigured"]) {
      const unavailableMarkup = renderFeedback([], status);
      assert.ok(unavailableMarkup.includes(messages.en.home.feedback.loadError));
      assert.equal(
        unavailableMarkup.includes(messages.en.home.feedback.empty),
        false,
      );
    }
  });
});
