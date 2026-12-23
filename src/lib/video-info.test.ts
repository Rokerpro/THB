import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchVideoInfo } from "./video-info.ts";

test("reads title and channel, and answers null for anything else", async (t) => {
  const answer = (body: unknown, status = 200) =>
    t.mock.method(globalThis, "fetch", async () => Response.json(body, { status }));

  answer({ title: "A course", author_name: "A channel" });
  assert.deepEqual(await fetchVideoInfo("TioxU0wdMQg"), { title: "A course", channel: "A channel" });
  answer({ title: "A course" });
  assert.equal(await fetchVideoInfo("TioxU0wdMQg"), null);
  answer({}, 404);
  assert.equal(await fetchVideoInfo("TioxU0wdMQg"), null);
});
