import { parentPort, workerData } from "node:worker_threads";
import { getQuickJS } from "quickjs-emscripten";

// Runs one script in QuickJS: a separate JavaScript engine without Node, files, network or env vars.
// Posts "ready", then the script's results, or null if it did not finish. verify.ts sets the time limit.
const quickjs = await getQuickJS();
parentPort!.postMessage("ready");

const runtime = quickjs.newRuntime();
runtime.setMemoryLimit(32 * 1024 * 1024);
runtime.setMaxStackSize(256 * 1024);
const vm = runtime.newContext();
const started = vm.evalCode((workerData as { script: string }).script);
let results: unknown = null;
if (!started.error) {
  runtime.executePendingJobs();
  const state = vm.getPromiseState(started.value);
  if (state.type === "fulfilled") results = vm.dump(state.value);
}
parentPort!.postMessage(results);
// The thread ends here, which frees the engine's memory.
