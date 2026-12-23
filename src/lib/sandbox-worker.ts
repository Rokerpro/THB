import { parentPort, workerData } from "node:worker_threads";
import { getQuickJS } from "quickjs-emscripten";
import type { Language } from "./harness.ts";
import { runPython } from "./python-wasm.ts";

// Runs one script outside Node: JavaScript in QuickJS, a separate engine without Node, files, network
// or env vars, and Python as described in python-wasm.ts.
// Posts "ready", then the script's results, or null if it did not finish. verify.ts sets the time limit.
const { script, language, devNull } = workerData as { script: string; language: Language; devNull: number };

if (language === "python") {
  parentPort!.postMessage(await runPython(script, devNull, () => parentPort!.postMessage("ready")));
} else {
  const quickjs = await getQuickJS();
  parentPort!.postMessage("ready");

  const runtime = quickjs.newRuntime();
  runtime.setMemoryLimit(32 * 1024 * 1024);
  runtime.setMaxStackSize(256 * 1024);
  const vm = runtime.newContext();
  const started = vm.evalCode(script);
  let results: unknown = null;
  if (!started.error) {
    runtime.executePendingJobs();
    const state = vm.getPromiseState(started.value);
    if (state.type === "fulfilled") results = vm.dump(state.value);
  }
  parentPort!.postMessage(results);
}
// The thread ends here, which frees the engine's memory.
