import assert from "node:assert/strict";
import { test } from "node:test";
import { demoChapter } from "./demo.ts";
import { questionSchema, taskSchema } from "./schema.ts";
import { findTaskProblem } from "./verify.ts";

test("the demo follows the same rules as a generated chapter", async () => {
  for (const question of demoChapter.questions) questionSchema.parse(question);
  assert.equal(await findTaskProblem(taskSchema.parse(demoChapter.tasks)), null);
});
