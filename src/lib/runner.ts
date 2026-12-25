import { buildPythonScript, buildScript, type Language, type TestResult } from "./harness.ts";

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
const LOAD_MS = 60_000;

// The iframe has its own opaque origin (no cookies or storage of this site), and the CSP blocks
// the network. The worker inherits both.
const page = (sources: string, script: string) => `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:${sources}; worker-src blob:">
<script>
${script}
</script>`;

const JAVASCRIPT = page(
  "",
  `onmessage = (event) => {
  const worker = new Worker(URL.createObjectURL(new Blob([event.data])));
  worker.onmessage = (result) => parent.postMessage(result.data, "*");
};`,
);

// Python (Pyodide) may load its own files from the one CDN folder, and nothing else.
const PYTHON_WORKER = `importScripts("${PYODIDE}pyodide.js");
const loading = loadPyodide({ indexURL: "${PYODIDE}" });
loading.then(() => postMessage("ready"), () => postMessage("failed"));
onmessage = async (event) => {
  const python = await loading;
  postMessage(JSON.parse(python.runPython(event.data, { globals: python.toPy({}) })));
};`;

const PYTHON = page(
  ` ${PYODIDE}; connect-src ${PYODIDE}`,
  `const worker = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(PYTHON_WORKER)}])));
worker.onmessage = (result) => parent.postMessage(result.data, "*");
worker.onerror = () => parent.postMessage("failed", "*");
onmessage = (event) => worker.postMessage(event.data);`,
);

function createFrame(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.hidden = true;
  frame.srcdoc = html;
  document.body.append(frame);
  return frame;
}

// The frame's next message, or null if none arrives in time.
function reply(frame: HTMLIFrameElement, timeoutMs: number): Promise<unknown> {
  return new Promise((resolve) => {
    const finish = (data: unknown) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      resolve(data);
    };
    const onMessage = ({ source, data }: MessageEvent) => {
      if (source === frame.contentWindow) finish(data);
    };
    const timer = setTimeout(finish, timeoutMs, null);
    window.addEventListener("message", onMessage);
  });
}

// Python takes seconds to load, so one frame stays for the next run.
let python: { frame: HTMLIFrameElement; ready: Promise<boolean> } | null = null;

function closePython() {
  python?.frame.remove(); // Also ends the worker.
  python = null;
}

// Starts loading Python, so that the first run does not have to wait for all of it.
export function loadPython() {
  if (!python) {
    const frame = createFrame(PYTHON);
    python = { frame, ready: reply(frame, LOAD_MS).then((data) => data === "ready") };
  }
  return python;
}

// The code can post anything, so read only the expected fields.
const read = (data: unknown, tests: unknown[]): TestResult[] =>
  tests.map((_, i) => {
    const result = (data as Partial<TestResult>[])[i];
    const passed = result?.passed === true;
    const output = typeof result?.output === "string" ? result.output : "";
    return passed ? { passed, output } : { passed, output, error: typeof result?.error === "string" ? result.error : "Failed" };
  });

const failAll = (tests: unknown[], error: string): TestResult[] => tests.map(() => ({ passed: false, error }));
const TIMED_OUT = "Timed out. Is there an endless loop?";

// Browser only. Runs the user's code against the tests; one result per test, in the same order.
export async function runTests(
  code: string,
  tests: { code: string }[],
  language: Language = "javascript",
  timeoutMs = 5000,
): Promise<TestResult[]> {
  if (language === "python") {
    const { frame, ready } = loadPython();
    if (!(await ready)) {
      closePython();
      return failAll(tests, "Could not load Python. Check your connection and run again.");
    }
    const answer = reply(frame, timeoutMs);
    frame.contentWindow?.postMessage(buildPythonScript(code, tests) + "__result", "*");
    const data = await answer;
    if (Array.isArray(data)) return read(data, tests);
    closePython(); // Stuck or broken: the next run starts clean.
    return failAll(tests, data === null ? TIMED_OUT : "Python stopped. Run again.");
  }

  const frame = createFrame(JAVASCRIPT);
  const answer = reply(frame, timeoutMs);
  frame.onload = () => frame.contentWindow?.postMessage(`${buildScript(code, tests)}.then(postMessage);`, "*");
  const data = await answer;
  frame.remove(); // Also ends the worker.
  return data === null ? failAll(tests, TIMED_OUT) : read(data, tests);
}
