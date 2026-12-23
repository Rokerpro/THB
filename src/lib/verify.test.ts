import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import type { Task } from "./schema.ts";
import { findTaskProblem, readResults, runInSandbox } from "./verify.ts";

const passes = async (code: string, testCode: string) =>
  (await runInSandbox(code, [{ code: testCode }], 500))[0].passed;

const task: Task = {
  language: "javascript",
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

const python = async (code: string, ...tests: string[]) =>
  runInSandbox(code, tests.map((code) => ({ code })), 15_000, "python");

test("checks Python tasks, with a fresh copy of the code for every test", async () => {
  const good: Task = {
    ...task,
    language: "python",
    starter_code: "def add(a, b):\n    pass",
    solution_code: "def add(a, b):\n    print('noise')\n    return a + b",
    tests: [{ description: "adds", code: "assert_equal(add(1, 2), 3)" }],
  };
  assert.equal(await findTaskProblem(good), null);
  assert.match(
    (await findTaskProblem({ ...good, solution_code: "def add(a, b): return 4" }))!,
    /Expected 3 but got 4/,
  );
  assert.deepEqual(await python("seen = []", "seen.append(1); assert seen == [1]", "assert seen == []"), [
    { passed: true },
    { passed: true },
  ]);
});

test("contains Python that looks outside, floods memory or hangs", async () => {
  const [outside] = await python(
    "import os, sys",
    `
assert "js" not in sys.modules
for path in ["/etc/passwd", "/../../etc/passwd"]:
    assert not os.path.exists(path), path
assert list(os.environ) == ["PYTHONHOME"]
for action in [lambda: __import__("js"), lambda: open("/lib/python3.14/new.py", "w"),
               lambda: os.symlink("/etc/passwd", "/lib/python3.14/link"), lambda: os.system("ls"),
               lambda: bytearray(10**9)]:
    try:
        action()
    except BaseException:
        continue
    raise AssertionError("allowed")
`,
  );
  assert.deepEqual(outside, { passed: true });
  assert.ok(!(await runInSandbox("while True: pass", [{ code: "" }], 3000, "python"))[0].passed);
});

test("Python cannot outlast the timeout, fill the disk or change its library", async () => {
  const started = Date.now();
  assert.ok(!(await runInSandbox("import time\ntime.sleep(600)", [{ code: "" }], 3000, "python"))[0].passed);
  assert.ok(Date.now() - started < 30_000);

  const [result] = await python(
    "import os, sys, select",
    `
chunk = "x" * 1_000_000
for _ in range(50):
    sys.__stdout__.write(chunk)
assert sys.stdin.read() == ""
target = "/lib/python3.14/os.py"
for action in [lambda: open(target, "a"), lambda: open(target, "r+"), lambda: os.remove(target),
               lambda: os.rename(target, target + "x"), lambda: os.mkdir("/lib/new"),
               lambda: os.truncate(target, 0), lambda: os.utime(target),
               lambda: select.select([], [], [], 600),
               lambda: [os.open(target, os.O_RDONLY) for _ in range(5000)]]:
    try:
        action()
    except BaseException:
        continue
    raise AssertionError("allowed")
`,
  );
  assert.deepEqual(result, { passed: true });
});

test("Python cannot touch the server's own streams or forge the shape of a result", async () => {
  const before = [0, 1, 2].map((fd) => fs.fstatSync(fd).ino);
  const [result] = await python(
    "import os",
    `
for fd in (0, 1, 2):
    os.close(fd)
for fd in (1, 2):
    try:
        os.read(fd, 1)
    except OSError:
        continue
    raise AssertionError("read the server's stream")
assert os.read(0, 1) == b""
held = []
try:
    for _ in range(500):
        held.append(os.open("/lib/python3.14/os.py", os.O_RDONLY))
except OSError:
    pass
assert len(held) < 100
`,
  );
  assert.deepEqual(result, { passed: true });
  assert.deepEqual([0, 1, 2].map((fd) => fs.fstatSync(fd).ino), before);

  for (const forged of [null, {}, [], [{ passed: true }, { passed: true }]]) {
    assert.equal(readResults(forged, [1])[0].passed, false);
  }
  assert.equal(readResults([{ passed: "yes" }], [1])[0].passed, false);
  assert.equal(readResults([{ error: { toString: 1, valueOf: 1 } }], [1])[0].error, "Failed");
});
