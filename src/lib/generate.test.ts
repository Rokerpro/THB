import assert from "node:assert/strict";
import { test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { generateContent, isTooLong, splitTranscript } from "./generate.ts";
import type { Task } from "./schema.ts";

// A real SDK client whose network layer replays the given replies as a stream.
function fakeClient(replies: string[], requests: string[] = []) {
  return new Anthropic({
    apiKey: "test",
    fetch: async (_url, init) => {
      requests.push(String(init?.body));
      const events = [
        {
          type: "message_start",
          message: {
            id: "msg_1",
            type: "message",
            role: "assistant",
            model: "claude-opus-5-6",
            content: [],
            stop_reason: null,
            stop_sequence: null,
            usage: { input_tokens: 1, output_tokens: 1 },
          },
        },
        { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
        {
          type: "content_block_delta",
          index: 0,
          delta: { type: "text_delta", text: replies[requests.length - 1] },
        },
        { type: "content_block_stop", index: 0 },
        { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 1 } },
        { type: "message_stop" },
      ];
      return new Response(
        events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(""),
        { headers: { "content-type": "text/event-stream" } },
      );
    },
  });
}

const question = { prompt: "p", options: ["a", "b", "c", "d"], correct_index: 0, explanation: "e" };
const reply = (end: number, task: Task | null = null) =>
  JSON.stringify({
    title: "Claude's title",
    chapters: [
      {
        title: "t",
        summary: "s",
        start_seconds: 0,
        end_seconds: end,
        checkpoint_seconds: end,
        questions: [question, question, question],
        task,
      },
    ],
  });
const short = { title: "Video", durationSeconds: 60, segments: [{ start: 1, text: "hello" }] };

test("retries once on invalid output, then gives up", async () => {
  const requests: string[] = [];
  const content = await generateContent(short, fakeClient(["not json", reply(60)], requests));
  assert.equal(requests.length, 2);
  assert.equal(content.title, "Video");
  assert.equal(content.chapters.length, 1);

  // 61 is past the end of the video, so this checkpoint would never be reached.
  await assert.rejects(generateContent(short, fakeClient([reply(61), reply(61)])));
});

test("rewrites a broken task up to 2 times, then drops it", async () => {
  const good: Task = {
    language: "javascript",
    instructions: "Write one()",
    starter_code: "function one() {}",
    solution_code: "const one = () => 1;",
    tests: [{ description: "is 1", code: "assertEqual(one(), 1);" }],
    estimated_minutes: 1,
    hints: ["a", "b", "c"],
  };
  const broken = { ...good, solution_code: "const one = () => 2;" };
  const trivial = { ...good, starter_code: good.solution_code };
  const run = async (first: Task, ...rewrites: string[]) => {
    const requests: string[] = [];
    const content = await generateContent(short, fakeClient([reply(60, first), ...rewrites], requests));
    return { task: content.chapters[0].task, requests };
  };

  assert.deepEqual(await run(good).then((r) => r.task), good);
  const fixed = await run(broken, JSON.stringify(trivial), JSON.stringify(good));
  assert.deepEqual(fixed.task, good);
  assert.match(fixed.requests[1], /Expected 1 but got 2/);
  assert.match(fixed.requests[2], /starter_code already passes/);
  const dropped = await run(broken, JSON.stringify(broken), JSON.stringify(broken));
  assert.equal(dropped.task, null);
  assert.equal(dropped.requests.length, 3);
});

test("splits long transcripts into equal parts that cover the whole video", () => {
  const segments = Array.from({ length: 700 }, (_, i) => ({ start: i * 5, text: "x".repeat(100) }));
  const parts = splitTranscript({ title: "", durationSeconds: 3600, segments });
  assert.deepEqual(parts.flatMap((p) => p.segments), segments);
  assert.equal(parts.length, 3);
  assert.ok(parts.every((p) => Math.abs(p.segments.length - 233) <= 3));
  assert.equal(parts[0].from, 0);
  assert.equal(parts[1].from, parts[0].to);
  assert.equal(parts[2].to, 3600);
  assert.equal(splitTranscript(short).length, 1);

  assert.ok(!isTooLong({ title: "", durationSeconds: 3600, segments }));
  // Timestamps are sent too, so many tiny segments also count.
  const tiny = Array.from({ length: 50_000 }, () => ({ start: 1, text: "a" }));
  assert.ok(isTooLong({ title: "", durationSeconds: 60, segments: tiny }));
  const dense = { start: 0, text: "x".repeat(240_001) };
  assert.ok(isTooLong({ title: "", durationSeconds: 60, segments: [dense] }));
});
