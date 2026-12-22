import assert from "node:assert/strict";
import { test } from "node:test";
import { type Chapter, contentSchema } from "./schema.ts";

const question = { prompt: "p", options: ["a", "b", "c", "d"], correct_index: 0, explanation: "e" };
const chapter: Chapter = {
  title: "t",
  summary: "s",
  start_seconds: 0,
  end_seconds: 60,
  checkpoint_seconds: 58,
  questions: [question, question, question],
  task: null,
};
const accepts = (...chapters: unknown[]) =>
  contentSchema.safeParse({ title: "t", chapters }).success;

test("accepts valid content and rejects broken content", () => {
  const next = { ...chapter, start_seconds: 60, end_seconds: 90, checkpoint_seconds: 90 };
  assert.ok(accepts(chapter, next));
  assert.ok(!accepts(), "no chapters");
  assert.ok(!accepts(next, chapter), "wrong order");
  assert.ok(!accepts({ ...chapter, checkpoint_seconds: 61 }), "checkpoint after the chapter");
  assert.ok(!accepts({ ...chapter, questions: [question] }), "too few questions");
  const threeOptions = { ...question, options: ["a", "b", "c"] };
  assert.ok(!accepts({ ...chapter, questions: [question, question, threeOptions] }), "3 options");
});
