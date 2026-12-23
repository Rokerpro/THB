export type Language = "javascript" | "python";

export type TestResult = { passed: boolean; error?: string };

// Builds the script that runs code against its tests. The browser runner and the server check
// share it, so a task that passes on the server behaves the same for the user.
// It evaluates to a promise of one TestResult per test. Every test gets a fresh copy of the code.
export function buildScript(code: string, tests: { code: string }[]): string {
  return `(async () => {
  const AsyncFunction = (async () => {}).constructor;
  const __done = {};
  const isPlain = (v) => Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype;
  const same = (a, b) =>
    a === b || Object.is(a, b) ||
    (!!a && !!b && typeof a === "object" && typeof b === "object" &&
      isPlain(a) && isPlain(b) && Array.isArray(a) === Array.isArray(b) &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((k) => Object.hasOwn(b, k) && same(a[k], b[k])));
  const show = (v) => {
    try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
  };
  const assert = (condition, message = "Assertion failed") => {
    if (!condition) throw new Error(message);
  };
  const assertEqual = (actual, expected) =>
    assert(same(actual, expected), "Expected " + show(expected) + " but got " + show(actual));
  globalThis.console ??= { log() {}, info() {}, warn() {}, error() {}, debug() {} };

  const results = [];
  for (const test of ${JSON.stringify(tests.map((t) => t.code))}) {
    try {
      const run = new AsyncFunction("assert", "assertEqual", "__done",
        ${JSON.stringify(code)} + "\\n;" + test + "\\n;return __done;");
      if ((await run(assert, assertEqual, __done)) !== __done) {
        throw new Error("The code returned before the test finished");
      }
      results.push({ passed: true });
    } catch (error) {
      results.push({ passed: false, error: String(error) });
    }
  }
  return results;
})()`;
}

// The same for Python. It leaves the results as JSON in __result: the runner decides how to read it.
// shortcut: no await in Python tests, add an event loop when async tutorials matter.
export function buildPythonScript(code: string, tests: { code: string }[]): string {
  // A JSON string or list of strings is also a valid Python literal.
  return `import contextlib as __contextlib, io as __io, json as __json

def __harness(code, tests):
    def assert_equal(actual, expected):
        if not actual == expected:
            raise AssertionError(f"Expected {expected!r} but got {actual!r}")

    results = []
    for test in tests:
        scope = {"__name__": "__main__", "assert_equal": assert_equal}
        try:
            with __contextlib.redirect_stdout(__io.StringIO()):
                exec(compile(code, "task.py", "exec"), scope)
                exec(compile(test, "test", "exec"), scope)
            results.append({"passed": True})
        except BaseException as error:
            results.append({"passed": False, "error": f"{type(error).__name__}: {error}"[:2000]})
    return __json.dumps(results)

__result = __harness(${JSON.stringify(code)}, ${JSON.stringify(tests.map((t) => t.code))})
`;
}
