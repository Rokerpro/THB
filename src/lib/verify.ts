import { getQuickJS, shouldInterruptAfterDeadline } from "quickjs-emscripten";
import { buildScript, type TestResult } from "./harness.ts";
import type { Task } from "./schema.ts";

// Runs code in QuickJS: a separate JavaScript engine without Node, files, network or env vars.
export async function runInSandbox(
  code: string,
  tests: { code: string }[],
  timeoutMs = 2000,
): Promise<TestResult[]> {
  const failAll = (error: string) => tests.map(() => ({ passed: false, error }));
  const runtime = (await getQuickJS()).newRuntime();
  runtime.setMemoryLimit(32 * 1024 * 1024);
  runtime.setMaxStackSize(256 * 1024);
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + timeoutMs));
  const vm = runtime.newContext();
  try {
    const started = vm.evalCode(buildScript(code, tests));
    if (started.error) {
      started.error.dispose();
      return failAll("The code did not finish");
    }
    using promise = started.value;
    const jobs = runtime.executePendingJobs();
    jobs.dispose();
    const state = vm.getPromiseState(promise);
    if (state.type === "fulfilled") {
      using value = state.value;
      return vm.dump(value);
    }
    if (state.type === "rejected") state.error.dispose();
    return failAll("The code did not finish");
  } finally {
    vm.dispose();
    runtime.dispose();
  }
}

// Returns what is wrong with the task, or null if it can be shown to users.
export async function findTaskProblem(task: Task): Promise<string | null> {
  const solution = await runInSandbox(task.solution_code, task.tests);
  const broken = solution.findIndex((r) => !r.passed);
  if (broken !== -1) {
    return `solution_code fails the test "${task.tests[broken].description}": ${solution[broken].error}`;
  }
  const starter = await runInSandbox(task.starter_code, task.tests);
  if (starter.every((r) => r.passed)) {
    return "starter_code already passes every test, so there is nothing to solve";
  }
  return null;
}
