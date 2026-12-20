/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const {
  getNotificationRetryDelay,
  shouldAutomaticallyRetryNotificationError,
} = require("@/lib/admin-notification-retry");

describe("admin notification recovery backoff", () => {
  it("uses jittered exponential delays capped at five minutes", () => {
    assert.equal(getNotificationRetryDelay(0, () => 0), 24_000);
    assert.equal(getNotificationRetryDelay(0, () => 1), 36_000);
    assert.equal(getNotificationRetryDelay(99, () => 0.5), 300_000);
  });

  it("automatically retries recoverable data-source failures only", () => {
    assert.equal(
      shouldAutomaticallyRetryNotificationError("cms_relation_unavailable"),
      true,
    );
    assert.equal(
      shouldAutomaticallyRetryNotificationError("cms_network_unavailable"),
      true,
    );
    assert.equal(
      shouldAutomaticallyRetryNotificationError("cms_permission_denied"),
      false,
    );
    assert.equal(
      shouldAutomaticallyRetryNotificationError("unauthorized"),
      false,
    );
  });
});
