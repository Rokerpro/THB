import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { buildScript, type TestResult } from "./harness.ts";

// Trusted code, so Node can run it here.
test("reports what the code printed, for each test on its own", async () => {
  const results: TestResult[] = await vm.runInNewContext(
    buildScript('const f = (x) => { console.log("got", x, [1, { a: 2 }], undefined); return x; };', [
      { code: "f(1);" },
      { code: "f(2); assert(false);" },
      { code: "" },
    ]),
  );
  assert.deepEqual(
    Array.from(results, (r) => [r.passed, r.output]), // An array from the other context is never equal.
    [
      [true, 'got 1 [1,{"a":2}] undefined\n'],
      [false, 'got 2 [1,{"a":2}] undefined\n'],
      [true, ""],
    ],
  );
});

test("cuts off endless output", async () => {
  const [{ output }]: TestResult[] = await vm.runInNewContext(
    buildScript("for (let i = 0; i < 1e5; i++) console.log(i);", [{ code: "" }]),
  );
  assert.equal(output?.length, 10_000);
});
