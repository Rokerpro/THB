import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { buildPythonScript, buildScript, type Language, type TestResult } from "./harness.ts";
import type { Task } from "./schema.ts";

// A long video has many tasks to check, so the whole server shares a few threads.
const MAX_THREADS = 4;
let running = 0;
const waiting: (() => void)[] = [];

export async function runInSandbox(
  code: string,
  tests: { code: string }[],
  timeoutMs = 2000,
  language: Language = "javascript",
): Promise<TestResult[]> {
  if (running < MAX_THREADS) running++;
  else await new Promise<void>((start) => waiting.push(start));
  try {
    return await runInThread(code, tests, timeoutMs, language);
  } finally {
    // Hand the thread's place to the next in line, or free it.
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

// Uses a thread because QuickJS cannot interrupt its own built-ins: one call such as indexOf on a
// huge array would block the whole server. A thread can be killed at any point.
function runInThread(
  code: string,
  tests: { code: string }[],
  timeoutMs: number,
  language: Language,
): Promise<TestResult[]> {
  // Python prints its results to a file, made here so that it is removed even if the thread is killed.
  const dir = language === "python" ? fs.mkdtempSync(path.join(os.tmpdir(), "thb-")) : null;
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./sandbox-worker.ts", import.meta.url), {
      // Must be an object: Next adds its own keys to it in the build.
      workerData: dir
        ? { script: buildPythonScript(code, tests), outputFile: path.join(dir, "out") }
        : { script: buildScript(code, tests) },
      env: {},
    });
    let timer: NodeJS.Timeout | undefined;
    const finish = (results: TestResult[] | null) => {
      clearTimeout(timer);
      results ??= tests.map(() => ({ passed: false, error: "The code did not finish" }));
      // Wait until the thread is gone, so that MAX_THREADS holds.
      void worker.terminate().then(() => {
        if (dir) fs.rmSync(dir, { recursive: true, force: true });
        resolve(results);
      });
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
export async function findTaskProblem(task: Task, language: Language = "javascript"): Promise<string | null> {
  // Python takes a few seconds just to start.
  const timeoutMs = language === "python" ? 10_000 : 2000;
  const solution = await runInSandbox(task.solution_code, task.tests, timeoutMs, language);
  const broken = solution.findIndex((r) => !r.passed);
  if (broken !== -1) {
    return `solution_code fails the test "${task.tests[broken].description}": ${solution[broken].error?.slice(0, 500)}`;
  }
  const starter = await runInSandbox(task.starter_code, task.tests, timeoutMs, language);
  if (starter.every((r) => r.passed)) {
    return "starter_code already passes every test, so there is nothing to solve";
  }
  return null;
}
