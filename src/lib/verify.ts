import { Worker } from "node:worker_threads";
import { buildScript, type TestResult } from "./harness.ts";
import type { Task } from "./schema.ts";

// Uses a thread because QuickJS cannot interrupt its own built-ins: one call such as indexOf on a
// huge array would block the whole server. A thread can be killed at any point.
export function runInSandbox(
  code: string,
  tests: { code: string }[],
  timeoutMs = 2000,
): Promise<TestResult[]> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./sandbox-worker.ts", import.meta.url), {
      // Must be an object: Next adds its own keys to it in the build.
      workerData: { script: buildScript(code, tests) },
      env: {},
    });
    let timer: NodeJS.Timeout | undefined;
    const finish = (results: TestResult[] | null) => {
      clearTimeout(timer);
      void worker.terminate();
      resolve(results ?? tests.map(() => ({ passed: false, error: "The code did not finish" })));
    };
    worker.on("message", (message: "ready" | TestResult[] | null) => {
      if (message === "ready") timer = setTimeout(finish, timeoutMs, null);
      else finish(message);
    });
    worker.on("error", (error) => {
      console.error("Sandbox crashed", error);
      finish(null);
    });
  });
}

// Returns what is wrong with the task, or null if it can be shown to users.
export async function findTaskProblem(task: Task): Promise<string | null> {
  const solution = await runInSandbox(task.solution_code, task.tests);
  const broken = solution.findIndex((r) => !r.passed);
  if (broken !== -1) {
    return `solution_code fails the test "${task.tests[broken].description}": ${solution[broken].error?.slice(0, 500)}`;
  }
  const starter = await runInSandbox(task.starter_code, task.tests);
  if (starter.every((r) => r.passed)) {
    return "starter_code already passes every test, so there is nothing to solve";
  }
  return null;
}
