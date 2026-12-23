import assert from "node:assert/strict";
import { test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { findKeyProblem } from "./api-key.ts";

test("tells a wrong key, a blocked account and a busy API apart", async () => {
  const check = (status: number, type: string, details?: object) =>
    findKeyProblem(
      new Anthropic({
        apiKey: "test",
        fetch: async () =>
          Response.json(
            status === 200 ? { type: "message", content: [] } : { type: "error", error: { type, message: "", details } },
            { status, headers: { "x-should-retry": "false" } },
          ),
      }),
    );
  assert.equal(await check(200, ""), null);
  assert.equal(await check(401, "authentication_error"), "invalid-key");
  assert.equal(await check(400, "invalid_request_error"), "key-refused");
  assert.equal(await check(402, "billing_error"), "key-refused");
  assert.equal(await check(429, "rate_limit_error", { error_code: "enforced_spend_limit_reached" }), "key-refused");
  assert.equal(await check(429, "rate_limit_error"), "claude-busy");
  assert.equal(await check(529, "overloaded_error"), "claude-busy");
});
