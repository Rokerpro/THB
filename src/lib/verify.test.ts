import assert from "node:assert/strict";
import { test } from "node:test";
import type { Task } from "./schema.ts";
import { findTaskProblem, runInSandbox } from "./verify.ts";

const passes = async (code: string, testCode: string) =>
  (await runInSandbox(code, [{ code: testCode }], 500))[0].passed;

const task: Task = {
  instructions: "Write add(a, b)",
  starter_code: "function add(a, b) {}",
  solution_code: "const add = (a, b) => a + b;",
  tests: [{ description: "adds", code: "assertEqual(add(1, 2), 3);" }],
  estimated_minutes: 2,
  hints: ["a", "b", "c"],
};

test("accepts a good task and explains a bad one", async () => {
  assert.equal(await findTaskProblem(task), null);
  assert.match(
    (await findTaskProblem({ ...task, solution_code: "const add = () => 4;" }))!,
    /"adds": Error: Expected 3 but got 4/,
  );
  assert.match((await findTaskProblem({ ...task, starter_code: task.solution_code }))!, /starter_code/);
});

test("runs async code and gives every test a fresh copy", async () => {
  assert.ok(await passes("const f = async () => 1;", "assertEqual(await f(), 1);"));
  const results = await runInSandbox("let n = 0;", [
    { code: "n++; assertEqual(n, 1);" },
    { code: "n++; assertEqual(n, 1);" },
  ]);
  assert.deepEqual(results, [{ passed: true }, { passed: true }]);
});

test("compares values deeply", async () => {
  assert.ok(await passes("", "assertEqual([{ a: 1, b: [2] }], [{ b: [2], a: 1 }]);"));
  assert.ok(!(await passes("", "assertEqual([1, 2], [1, 3]);")));
  assert.ok(!(await passes("", "assertEqual(new Map([[1, 2]]), new Map());")));
  assert.ok(!(await passes("", "assertEqual({ a: undefined }, { b: undefined });")));
});

test("contains code that hangs, floods memory, quits early or looks for Node", async () => {
  const bad: [code: string, testCode: string][] = [
    ["while (true) {}", ""],
    ["await null; while (true) {}", ""],
    ["Array.prototype.includes.call({ length: 9e15 }, 1);", ""], // QuickJS cannot interrupt this.
    ["await new Promise(() => {});", ""],
    ["const a = []; while (true) a.push('x'.repeat(1e6) + a.length);", ""],
    ["const f = () => f(); f();", ""],
    ["return;", "assert(false);"],
    ["syntax error", ""],
  ];
  const results = await Promise.all(bad.map((args) => passes(...args)));
  assert.deepEqual(results, bad.map(() => false));

  assert.ok(
    await passes("", `
      for (const name of ["process", "require", "fetch", "Buffer"]) assert(!(name in globalThis), name);
      const outer = assert.constructor("return this")();
      assert(outer === globalThis && !outer.process);`),
  );
});
