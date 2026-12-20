/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { readBoundedBody, readJsonBody } = require("@/lib/request-body");

function streamedRequest(chunks) {
  const body = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
      controller.close();
    },
  });
  return new Request("http://localhost/api/test", {
    method: "POST",
    body,
    duplex: "half",
  });
}

describe("bounded request body reader", () => {
  it("accepts a body exactly at the byte limit", async () => {
    const result = await readBoundedBody(streamedRequest(["abc", "de"]), 5);
    assert.equal(result.success, true);
    assert.equal(new TextDecoder().decode(result.bytes), "abcde");
  });

  it("rejects streamed bodies above the limit without relying on Content-Length", async () => {
    const result = await readBoundedBody(streamedRequest(["abc", "def"]), 5);
    assert.deepEqual(result, { success: false, reason: "too-large" });
  });

  it("keeps JSON parsing bounded and reports malformed JSON", async () => {
    const result = await readJsonBody(streamedRequest(["not-json"]), 20);
    assert.deepEqual(result, { success: false, reason: "invalid-json" });
  });
});
